/// <reference path="./env.d.ts" />

import type { BlogPost } from './posts.ts'
import type { FullPage } from '@jaamd/site/llms.ts'
import type { MarkdownExportContext } from '@jaamd/site/markdown-export.ts'
import rss from '@astrojs/rss'
import { entryImageUrls, entryRenderer, type EntryRenderer } from '@jaamd/site/entry-html.ts'
import { escapeHtml } from '@jaamd/site/helpers.ts'
import {
    absoluteHref,
    llmsDocument,
    llmsFullDocument,
    llmsLine,
    otherLanguagesBlock,
    textResponse,
} from '@jaamd/site/llms.ts'
import { localeSegment } from '@jaamd/site/locales.ts'
import { exportMarkdown, sourceKey } from '@jaamd/site/markdown-export.ts'
import { languageOf, oncePerBuild } from '@jaamd/site/runtime.ts'
import config from 'virtual:jaab/config'
import { absoluteUrls, feedContent } from './model/html.ts'
import { getAllPosts, getPosts } from './posts.ts'
import { blogUrls } from './runtime.ts'
import { blogFileHref, indexPageHref } from './urls.ts'

/** Where every post's Markdown is, in every language: a link may cross into another. */
const markdownContext = oncePerBuild(async (site: URL | undefined): Promise<MarkdownExportContext> => {
    const markdownUrls = new Map<string, string>()
    for (const post of await getAllPosts()) {
        if (post.entry.filePath) {
            markdownUrls.set(sourceKey(post.entry.filePath), absoluteHref(post.markdownHref, site))
        }
    }
    return { markdownUrls, origin: site ? site.origin : null }
})

/** A post as Markdown that reads on its own. */
export async function postMarkdown(post: BlogPost, site: URL | undefined): Promise<string> {
    return exportMarkdown(
        {
            title: post.title,
            description: post.entry.data.description,
            body: post.entry.body ?? '',
            filePath: post.entry.filePath,
            images: await entryImageUrls(post.entry),
        },
        await markdownContext(site),
    )
}

/** One line per post of `locale`, newest first. */
async function postLines(site: URL | undefined, locale?: string): Promise<string[]> {
    const posts = await getPosts(locale)
    if (posts.length === 0) {
        return []
    }
    const lines = posts.map((post) => {
        return llmsLine(post.title, absoluteHref(post.markdownHref, site), post.description)
    })
    return [lines.join('\n')]
}

/** The default language's file points at the others', headed at `level`. */
function otherLanguages(site: URL | undefined, level: number): string[] {
    const others = config.locales.filter((locale) => {
        return localeSegment(locale.code, config.defaultLocale) !== ''
    })

    return otherLanguagesBlock(others, level, (code) => {
        return absoluteHref(blogFileHref('llms.txt', blogUrls(code)), site)
    })
}

/** The blog's part of the site's `llms.txt`: the default language's posts,
 *  newest first, then the other languages' files. */
export async function llmsSection(site: URL | undefined, level = 2): Promise<string[]> {
    return [...(await postLines(site)), ...otherLanguages(site, level)]
}

/** Every post of `locale` as Markdown, newest first. */
export async function llmsFullPages(site: URL | undefined, locale?: string): Promise<FullPage[]> {
    const posts = await getPosts(locale)
    return Promise.all(
        posts.map(async (post) => {
            return { markdown: await postMarkdown(post, site), source: absoluteHref(post.markdownHref, site) }
        }),
    )
}

/** The `llms.txt` of `locale`, prefixed; without one, the default language's,
 *  which points at the others. */
export async function llmsResponse(site: URL | undefined, locale?: string): Promise<Response> {
    const blocks = locale === undefined ? await llmsSection(site) : await postLines(site, locale)
    return textResponse(llmsDocument(config.title, config.description, blocks))
}

export async function llmsFullResponse(site: URL | undefined, locale?: string): Promise<Response> {
    return textResponse(llmsFullDocument(await llmsFullPages(site, locale)))
}

let warnedFallback = false

/** A post's HTML for the feed, as `feedContent` trims it. Rendered, so its
 *  local images resolve; should Astro fail to, the collection's HTML without
 *  those images keeps the feed building. */
async function feedHtml(post: BlogPost, renderEntry: EntryRenderer): Promise<string> {
    const rendered = await renderEntry(post.entry)
    if (rendered !== null) {
        return feedContent(rendered)
    }

    if (!warnedFallback) {
        warnedFallback = true
        console.warn('jaab: rss.xml could not render the posts, so their local images are left out of it.')
    }
    const html = post.entry.rendered?.html ?? ''
    return feedContent(html.replace(/<img\b[^>]*__ASTRO_IMAGE_[^>]*>/g, ''))
}

const DUBLIN_CORE = 'http://purl.org/dc/elements/1.1/'
const ATOM = 'http://www.w3.org/2005/Atom'

/** A post's authors as the feed names them: RSS's own `<author>` is an email
 *  address, so each is a Dublin Core `<dc:creator>`, as feeds commonly write it.
 *  Only `&` and `<` are escaped: @astrojs/rss parses this back as XML, which
 *  leaves the `&#39;` of escapeHtml undecoded, to be escaped a second time. */
function creators(post: BlogPost): string {
    return post.authors
        .map((author) => {
            const name = author.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
            return `<dc:creator>${name}</dc:creator>`
        })
        .join('')
}

/** The `rss.xml` of `locale`: its newest posts in full. Only routed when `site` is set. */
export async function rssResponse(site: URL, locale: string = config.defaultLocale): Promise<Response> {
    const urls = blogUrls(locale)
    // Its own address, which feed validators ask for.
    const self = new URL(blogFileHref('rss.xml', urls), site).href
    // The channel's link: what readers open for the blog itself.
    const index = new URL(indexPageHref(1, urls), site).href
    const limit = config.blog.feed?.limit ?? 0
    const posts = (await getPosts(locale)).slice(0, limit)
    const renderEntry = await entryRenderer()
    const items = await Promise.all(
        posts.map(async (post) => {
            const content = await feedHtml(post, renderEntry)
            return {
                title: post.title,
                link: new URL(post.href, site).href,
                pubDate: post.date,
                ...(post.description ? { description: post.description } : {}),
                content: absoluteUrls(content, site.origin),
                categories: post.tags,
                ...(post.authors.length > 0 ? { customData: creators(post) } : {}),
            }
        }),
    )

    return rss({
        title: config.title,
        description: config.description ?? config.title,
        site: index,
        items,
        customData:
            `<language>${languageOf(locale)}</language>` +
            `<atom:link href="${escapeHtml(self)}" rel="self" type="application/rss+xml"/>`,
        xmlns: { dc: DUBLIN_CORE, atom: ATOM },
        trailingSlash: config.blog.trailingSlash,
    })
}
