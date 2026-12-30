/// <reference path="../../env.d.ts" />

import type { PostData } from '../frontmatter.ts'
import type { ContentEntry, ContentPage } from '../pages.ts'
import { getCollection } from 'astro:content'
import config from 'virtual:jaamd/site'
import { pageAuthors } from '../authors.ts'
import { builtLocales, localisedPath, splitLocale } from '../locales.ts'
import { assertDistinct, pagesIn } from '../pages.ts'
import { htmlText, pageDescription, pageReadingMinutes, renderedTitle } from '../rendered.ts'
import { oncePerBuild } from '../runtime.ts'
import { editUrl, fileHref, pageHref } from '../urls.ts'
import { beforeMore, withoutTitle } from './model/html.ts'
import { comparePosts, postSlug } from './model/posts.ts'
import { BLOG, blogUrls } from './runtime.ts'

export type PostEntry = ContentEntry<PostData>

/** A post of the blog. */
export interface BlogPost extends ContentPage {
    /** The frontmatter's, else the text before `<!-- more -->`, else the first paragraph. */
    description: string | null
    date: Date
    updated: Date | null
    tags: string[]
    /** Older, then newer: the reading order of the index. */
    older: BlogPost | null
    newer: BlogPost | null
    entry: PostEntry
}

/** A Markdown file of the blog. */
interface BlogFile {
    entry: PostEntry
    locale: string
    /** Null for the `index.md` that introduces the index. */
    slug: string | null
}

async function readFiles(): Promise<BlogFile[]> {
    const entries = (await getCollection('blogPosts' as never)) as unknown as PostEntry[]

    return entries.flatMap((entry) => {
        const placed = splitLocale(entry.id, BLOG)
        return placed ? { entry, locale: placed.locale, slug: postSlug(placed.path) } : []
    })
}

function describe(entry: PostEntry, title: string): string | null {
    if (entry.data.description) {
        return entry.data.description
    }

    const summary = beforeMore(entry.rendered?.html ?? '')
    if (summary !== null) {
        // The title, when the body opens with it, is no part of the summary.
        return htmlText(withoutTitle(summary)) || null
    }
    return pageDescription(entry.rendered, title)
}

/** `slug` below the blog's address, in `locale`. */
function pathOf(slug: string, locale: string): string {
    return localisedPath(slug, locale, BLOG.defaultLocale)
}

function toPost(entry: PostEntry, locale: string, slug: string): BlogPost {
    const { data, rendered } = entry
    if (!data.date) {
        throw new Error(`jaamd: ${entry.filePath} has no date. Write one in its frontmatter, as date: 2026-11-22.`)
    }

    // An h1 can be an image alone, with no text to take a title from.
    const title = data.title ?? (renderedTitle(rendered) || slug)
    const urls = blogUrls(locale)
    const aliases = data.aliases.map((alias) => {
        // Copied from a browser, it can be encoded: `/caff%C3%A8/`.
        return pathOf(decodeURI(alias).replace(/^\/+|\/+$/g, ''), locale)
    })

    return {
        slug,
        path: pathOf(slug, locale),
        aliases,
        locale,
        translationKey: data.translationKey ?? slug,
        title,
        // Read from the whole text, so on demand: a page shows a few of them.
        get description() {
            return describe(entry, title)
        },
        authors: pageAuthors(data, config.authors, BLOG.author),
        date: data.date,
        updated: data.lastUpdated ?? null,
        tags: data.tags,
        get readingTime() {
            return pageReadingMinutes(rendered)
        },
        href: pageHref(slug, urls),
        markdownHref: BLOG.llms ? fileHref(`${slug}.md`, urls) : null,
        editHref: BLOG.editBase && editUrl(BLOG.editBase, entry.id),
        older: null,
        newer: null,
        entry,
    }
}

/** Each language's posts, newest first, each linked to its neighbours in its
 *  language: the order of that language's index. */
async function readPosts(): Promise<BlogPost[]> {
    const files = await readFiles()
    const all = files.flatMap(({ entry, locale, slug }) => {
        return slug === null ? [] : toPost(entry, locale, slug)
    })
    assertDistinct(all)

    return builtLocales(BLOG).flatMap((locale) => {
        const posts = pagesIn(all, locale).toSorted(comparePosts)
        for (const [at, post] of posts.entries()) {
            post.newer = posts[at - 1] ?? null
            post.older = posts[at + 1] ?? null
        }
        return posts
    })
}

/** Every post of every language, each language's newest first. */
export const getAllPosts = oncePerBuild(readPosts)

/** The posts of `locale`, newest first, each linked to its neighbours. */
export async function getPosts(locale: string = BLOG.defaultLocale): Promise<BlogPost[]> {
    return pagesIn(await getAllPosts(), locale)
}

/** What `index.md` says of the index of a language. */
export interface BlogIntro {
    /** None in a language without the file. */
    entry: PostEntry | undefined
    title: string | null
    /** The frontmatter's, else the first paragraph. */
    description: string | null
}

/** The `index.md` of `locale`, which introduces its index. */
export async function getIntro(locale: string): Promise<BlogIntro> {
    const files = await readFiles()
    const entry = files.find((file) => {
        return file.slug === null && file.locale === locale
    })?.entry

    const title = entry?.data.title ?? renderedTitle(entry?.rendered)
    const description = entry?.data.description ?? pageDescription(entry?.rendered, title ?? '')
    return { entry, title, description }
}
