/** What the posts' files say, before any collection exists: slugs, dates,
 *  order, pages and the errors a post can make. Pure, so it is tested alone. */

import { localeSegment } from '@jaamd/site/locales.ts'
import { slug as githubSlug } from 'github-slugger'
import { localisedPath } from '../urls.ts'

/** An optional date before the name, as in `2026-11-22-introducing-jaab.md`. */
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}-(.+)$/

/** A day, or a day and a time with its offset: a time without one would be
 *  read in the build machine's zone. */
const POST_DATE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2}))?$/

/** Paths of the blog's own routes, below its base, that no post may take. */
const RESERVED_PATHS = ['page', 'rss.xml', 'llms.txt', 'llms-full.txt']

/** A post's slug from its path below `blogDir`: the file name, or the
 *  directory of an `index.md`, without a date prefix. Null for the blog's own
 *  `index.md`, which introduces the index. */
export function postSlug(path: string): string | null {
    const parts = path.replace(/\.md$/, '').split('/')
    if (parts.at(-1) === 'index') {
        parts.pop()
    }
    const name = parts.pop()
    if (name === undefined) {
        return null
    }

    const undated = DATE_PREFIX.exec(name)?.[1] ?? name
    return [...parts, undated]
        .map((part) => {
            return githubSlug(part)
        })
        .join('/')
}

/** A path below `blogDir` split at its language directory, when its first
 *  segment is one of `locales`: `it/hello.md` gives `it` and `hello.md`. */
export function splitPostLocale(path: string, locales: string[]): { locale: string | undefined; path: string } {
    const slash = path.indexOf('/')
    if (slash === -1) {
        return { locale: undefined, path }
    }

    // On disk as written, `pt-BR`; a code in lower case, as `locales` hold them.
    const first = path.slice(0, slash).toLowerCase()
    if (!locales.includes(first)) {
        return { locale: undefined, path }
    }
    return { locale: first, path: path.slice(slash + 1) }
}

/** Whether a path below `blogDir` is built. A localised blog builds its
 *  listed languages only: a directory left out of a pinned `locales`, such as
 *  a translation under way, stays unpublished. */
export function isBuiltPath(path: string, locales: string[]): boolean {
    if (locales.length === 0) {
        return true
    }
    return splitPostLocale(path, locales).locale !== undefined
}

/** The day of a date, as `2026-11-22`, in UTC. */
export function isoDay(date: Date): string {
    return date.toISOString().slice(0, 10)
}

/** The day a frontmatter date is written on, as `2026-11-22`: a time near
 *  midnight keeps its author's day. Null when the value is no date, or names
 *  a day the calendar lacks, as `2026-02-30`, which `Date` would roll over. */
export function writtenDay(value: unknown): string | null {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : isoDay(value)
    }
    if (typeof value !== 'string' || !POST_DATE.test(value.trim())) {
        return null
    }

    const day = value.trim().slice(0, 10)
    const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
    const calendar = new Date(Date.UTC(year, month - 1, date))
    return isoDay(calendar) === day ? day : null
}

/** A frontmatter date, as YAML or Astro hands it over; null when it is none. */
export function parsePostDate(value: unknown): Date | null {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value
    }
    if (writtenDay(value) === null) {
        return null
    }

    const date = new Date((value as string).trim())
    return Number.isNaN(date.getTime()) ? null : date
}

/** A day, as `writtenDay` gives it, in `language`. */
export function formatPostDay(day: string, language: string): string {
    // Midnight in UTC, read in UTC: the day itself, whatever the build machine's zone.
    return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day))
}

/** What orders a post: the day it shows, its instant, its slug. */
interface PostOrder {
    day: string
    date: Date
    slug: string
}

/** Newest first by the day each post shows, as `writtenDay` gives it, so the
 *  index never lists a day above a later one; on the same day by time, then
 *  by slug. */
export function comparePosts(a: PostOrder, b: PostOrder): number {
    if (a.day !== b.day) {
        return b.day.localeCompare(a.day)
    }
    const difference = b.date.getTime() - a.date.getTime()
    if (difference !== 0) {
        return difference
    }
    return a.slug.localeCompare(b.slug)
}

/** The number of index pages for `count` posts: one even with none. */
export function pageCount(count: number, perPage: number): number {
    return Math.max(1, Math.ceil(count / perPage))
}

/** The posts of index page `page`, counted from 1. */
export function pagePosts<Post>(posts: Post[], page: number, perPage: number): Post[] {
    const start = (page - 1) * perPage
    return posts.slice(start, start + perPage)
}

/** A post as read from disk, for the checks the build runs before Astro does. */
export interface PostFile {
    /** Relative to the project, for the messages. */
    file: string
    /** The code of its language directory, when the blog is localised. */
    locale?: string | undefined
    /** Within its language: `it/hello.md` and `en/hello.md` are both `hello`. */
    slug: string
    data: Record<string, unknown>
}

/** The languages of a localised blog, as the checks on its posts need them. */
export interface PostLocales {
    /** The language whose posts keep the unprefixed addresses. */
    defaultLocale: string
    /** The codes of the others, each the first segment of its posts' addresses. */
    prefixed: string[]
}

/** What pairs a post with its translations: `translationKey`, else its slug. */
export function translationKeyOf(post: PostFile): string {
    const key = post.data.translationKey
    return typeof key === 'string' && key !== '' ? key : post.slug
}

/** The old addresses of a post, as slugs below the blog's base. */
export function aliasSlugs(data: Record<string, unknown>): string[] {
    if (!Array.isArray(data.aliases)) {
        return []
    }
    return data.aliases
        .filter((alias) => {
            return typeof alias === 'string'
        })
        .map((alias) => {
            return alias.replace(/^\/+|\/+$/g, '')
        })
}

const startsAt = (path: string, prefixes: string[]): boolean => {
    return prefixes.some((prefix) => {
        return path === prefix || path.startsWith(`${prefix}/`)
    })
}

/** A slug, within its language, that a route of the blog takes: its own
 *  files, and, without a prefix, the other languages' pages. */
const isReserved = (slug: string, post: PostFile, locales: PostLocales | undefined): boolean => {
    if (startsAt(slug, RESERVED_PATHS)) {
        return true
    }
    const unprefixed = localeSegment(post.locale, locales?.defaultLocale) === ''
    return unprefixed && startsAt(slug, locales?.prefixed ?? [])
}

/** What is wrong with the posts, one line each with its remedy. `base` is
 *  the blog's, empty at the root, so each address reads as the site serves
 *  it; `locales`, those of a localised blog. */
export function postErrors(posts: PostFile[], base = '', locales?: PostLocales): string[] {
    const errors: string[] = []
    const owners = new Map<string, string>()
    const address = (post: PostFile, slug: string): string => {
        return localisedPath(slug, post.locale, locales?.defaultLocale)
    }
    const at = (path: string): string => {
        return `${base}/${path}`
    }

    for (const post of posts) {
        const { file, data } = post
        const own = address(post, post.slug)

        if (data.date === undefined || data.date === null) {
            errors.push(`${file} has no date. Add one to its frontmatter, as date: 2026-11-22.`)
        } else if (!parsePostDate(data.date)) {
            errors.push(
                `${file} has the date "${String(data.date)}", which is not one. ` +
                    'Write a day, as 2026-11-22, or a time with its offset, as 2026-11-22T09:30:00+01:00.',
            )
        }

        if (post.slug === '') {
            errors.push(
                `${file} would be served as the blog's index: its name has no letter or digit. Rename the file.`,
            )
        } else if (isReserved(post.slug, post, locales)) {
            errors.push(`${file} would be served at ${at(own)}, a route of the blog's own. Rename the file.`)
        }
        const owner = owners.get(own)
        if (owner) {
            errors.push(`${owner} and ${file} are both served at ${at(own)}. Rename one of them.`)
        } else {
            owners.set(own, file)
        }
    }

    // After every slug is known, so an alias may name a post that comes later.
    // An alias is below its post's language, as its address is.
    for (const post of posts) {
        for (const alias of aliasSlugs(post.data)) {
            const path = address(post, alias)
            const owner = owners.get(path)
            if (alias === '') {
                errors.push(`${post.file} has the alias ${at(path)}, the blog's index. Remove it.`)
            } else if (isReserved(alias, post, locales)) {
                errors.push(`${post.file} has the alias ${at(path)}, a route of the blog's own. Remove it.`)
            } else if (owner && owner !== post.file) {
                errors.push(`${post.file} has the alias ${at(path)}, which is where ${owner} is served. Remove it.`)
            } else if (owner === post.file) {
                errors.push(`${post.file} has its own address, ${at(path)}, as an alias. Remove it.`)
            } else {
                owners.set(path, post.file)
            }
        }
    }

    return [...errors, ...pairingErrors(posts)]
}

/** Two posts of one language with the same pairing key: the switcher could
 *  link only one of them. A blog with no languages pairs nothing. */
function pairingErrors(posts: PostFile[]): string[] {
    const errors: string[] = []
    const owners = new Map<string, string>()

    for (const post of posts) {
        if (post.locale === undefined) {
            continue
        }

        const key = translationKeyOf(post)
        const owner = owners.get(`${post.locale}/${key}`)
        if (owner) {
            errors.push(
                `${owner} and ${post.file} both pair with their translations as "${key}". ` +
                    'Give one of them a translationKey of its own.',
            )
        } else {
            owners.set(`${post.locale}/${key}`, post.file)
        }
    }

    return errors
}
