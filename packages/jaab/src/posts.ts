/// <reference path="./env.d.ts" />

import type { IntroEntry, PostEntry } from './types.ts'
import type { Author } from '@jaamd/site/authors.ts'
import type { LocaleAlternate } from '@jaamd/site/locales.ts'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pageAuthors } from '@jaamd/site/authors.ts'
import { readFrontmatter } from '@jaamd/site/frontmatter.ts'
import { editUrl } from '@jaamd/site/infer.ts'
import { localisedPath, splitLocale } from '@jaamd/site/locales.ts'
import { htmlText, pageDescription, pageReadingMinutes, renderedTitle } from '@jaamd/site/rendered.ts'
import { oncePerBuild } from '@jaamd/site/runtime.ts'
import { getCollection } from 'astro:content'
import config from 'virtual:jaab/config'
import { withoutTitle } from './model/html.ts'
import { comparePosts, isBuiltPath, isoDay, pageCount, translationKeyOf, writtenDay } from './model/posts.ts'
import { BLOG_LOCALES, BLOG_LOCALISED, blogLocales, blogUrls } from './runtime.ts'
import { blogFileHref, blogPageHref, indexPageHref } from './urls.ts'

/** A post, with what its pages, the feed and the llms files need. */
export interface BlogPost {
    /** Within its language: `en/hello.md` and `it/hello.md` are both `hello`. */
    slug: string
    /** Below the blog's base, with its language's prefix: `it/hello`. */
    path: string
    /** The code of its language; the site's `lang` for a blog in one. */
    locale: string
    /** What pairs it with its translations: frontmatter `translationKey`, then `slug`. */
    translationKey: string
    title: string
    /** The frontmatter's, else the text before `<!-- more -->`, else the first paragraph. */
    description: string | null
    /** The instant, for the order and the metadata. */
    date: Date
    /** The day as the frontmatter writes it, as `2026-11-22`, for the pages. */
    day: string
    updated: Date | null
    updatedDay: string | null
    tags: string[]
    keywords: string[]
    /** Resolved from `authors`; the site's author when the post names none. */
    authors: Author[]
    readingTime: number
    href: string
    markdownHref: string
    editHref: string | null
    /** Older, then newer: the reading order of the index. */
    older: BlogPost | null
    newer: BlogPost | null
    entry: PostEntry
}

const MORE = '<!-- more -->'

function describe(entry: PostEntry, title: string): string | null {
    if (entry.data.description) {
        return entry.data.description
    }

    const html = entry.rendered?.html ?? ''
    const more = html.indexOf(MORE)
    if (more !== -1) {
        // The title, when the body opens with it, is no part of the summary.
        return htmlText(withoutTitle(html.slice(0, more))) || null
    }
    return pageDescription(entry.rendered, title)
}

/** Where a post's file is edited: its path below `blogDir`. */
function editHrefOf(entry: PostEntry): string | null {
    if (!config.blog.editBase || !entry.filePath) {
        return null
    }
    const { dir } = config.blog
    const path = entry.filePath.startsWith(`${dir}/`) ? entry.filePath.slice(dir.length + 1) : entry.filePath
    return editUrl(config.blog.editBase, path)
}

/** The post's dates as its file writes them: Astro hands over instants, and a
 *  time near midnight would show its author's day in UTC. */
function writtenDays(entry: PostEntry): { day: string; updatedDay: string | null } {
    const raw = entry.filePath ? readFrontmatter(readFileSync(join(config.blog.root, entry.filePath), 'utf8')) : {}
    const updated = entry.data.lastUpdated

    return {
        day: writtenDay(raw.date) ?? isoDay(entry.data.date),
        updatedDay: updated ? (writtenDay(raw.lastUpdated) ?? isoDay(updated)) : null,
    }
}

function toPost(entry: PostEntry): BlogPost {
    const title = entry.data.title ?? renderedTitle(entry.rendered) ?? entry.id
    const { locale = config.defaultLocale, path: slug } = splitLocale(entry.id, BLOG_LOCALES)
    const urls = blogUrls(locale)

    return {
        slug,
        path: localisedPath(slug, locale, config.defaultLocale),
        locale,
        translationKey: translationKeyOf(entry.data.translationKey, slug),
        title,
        description: describe(entry, title),
        date: entry.data.date,
        updated: entry.data.lastUpdated ?? null,
        ...writtenDays(entry),
        tags: entry.data.tags,
        keywords: entry.data.keywords,
        authors: pageAuthors(entry.data, config.authors, config.blog.author),
        readingTime: pageReadingMinutes(entry.rendered),
        href: blogPageHref(slug, urls),
        markdownHref: blogFileHref(`${slug}.md`, urls),
        editHref: editHrefOf(entry),
        older: null,
        newer: null,
        entry,
    }
}

/** Each language's posts, newest first, each linked to its neighbours in its
 *  language: the order of that language's index. */
async function readPosts(): Promise<BlogPost[]> {
    const entries = (await getCollection('blogPosts' as never)) as unknown as PostEntry[]
    const posts = entries
        .filter((entry) => {
            return isBuiltPath(entry.id, BLOG_LOCALES)
        })
        .map(toPost)

    return blogLocales().flatMap((locale) => {
        const own = posts
            .filter((post) => {
                return post.locale === locale
            })
            .toSorted(comparePosts)

        for (const [at, post] of own.entries()) {
            post.newer = own[at - 1] ?? null
            post.older = own[at + 1] ?? null
        }
        return own
    })
}

/** Every post of every language, each language's newest first. */
export const getAllPosts = oncePerBuild(readPosts)

/** The posts of `locale`, newest first, each linked to its neighbours.
 *  `locale` as the directory or the code writes it: `pt-BR` or `pt-br`. */
export async function getPosts(locale: string = config.defaultLocale): Promise<BlogPost[]> {
    const code = locale.toLowerCase()
    const posts = await getAllPosts()
    return posts.filter((post) => {
        return post.locale.toLowerCase() === code
    })
}

/** The numbers of the later index pages of `locale`, from 2: the first is
 *  the index itself. */
export async function laterIndexPages(locale: string = config.defaultLocale): Promise<number[]> {
    const posts = await getPosts(locale)
    const pages = pageCount(posts.length, config.blog.perPage)

    const later: number[] = []
    for (let page = 2; page <= pages; page++) {
        later.push(page)
    }

    return later
}

/** The `index.md` of `locale`, shown above its list; none when it has no such file. */
export async function getIntro(locale: string = config.defaultLocale): Promise<IntroEntry | undefined> {
    const code = locale.toLowerCase()
    const intros = (await getCollection('blogIndex' as never)) as unknown as IntroEntry[]
    if (!BLOG_LOCALISED) {
        return intros[0]
    }

    return intros.find((intro) => {
        return intro.id === code
    })
}

function translationId(locale: string, translationKey: string): string {
    return `${locale}/${translationKey}`
}

/** Every post by its language and translation key, so each post page finds
 *  its translations without a pass over every post per language. */
const getTranslations = oncePerBuild(async (): Promise<Map<string, BlogPost>> => {
    const translations = new Map<string, BlogPost>()
    for (const post of await getAllPosts()) {
        translations.set(translationId(post.locale, post.translationKey), post)
    }
    return translations
})

/** Where a page of the blog is in each of its languages: a post's
 *  translation, else that language's index; for an index, the others'.
 *  Empty for a blog without language directories, which has no switcher. */
export async function getAlternates(post: BlogPost | null): Promise<LocaleAlternate[]> {
    // Every language has its index, so an index always has its counterpart.
    if (post === null) {
        return config.locales.map((locale) => {
            return {
                locale,
                translated: true,
                href: indexPageHref(1, blogUrls(locale.code)),
            }
        })
    }

    const translations = await getTranslations()
    return config.locales.map((locale) => {
        const match = translations.get(translationId(locale.code, post.translationKey))
        return {
            locale,
            translated: match !== undefined,
            href: match ? match.href : indexPageHref(1, blogUrls(locale.code)),
        }
    })
}
