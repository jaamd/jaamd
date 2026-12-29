import type { Locale } from '../locales.ts'
import type { ProjectFacts } from '../paths.ts'
import { resolve } from 'node:path'
import { z } from 'astro/zod'
import { resolveEditBase } from '../infer.ts'
import { localesOption, resolveLocaleTree } from '../locale-tree.ts'
import { defaultLocaleOf, describeLocale } from '../locales.ts'
import { normaliseBasePath } from '../urls.ts'

/** The options of the blog: where the posts are, where they are served and how. */
export const blogConfigSchema = z.object({
    dir: z.string().default('./blog'),
    routeBase: z.string().default('/'),
    /** The ready-made pages; false leaves the pages to the project, which writes them with `@jaamd/site/blog`. */
    pages: z.boolean().default(true),
    /** Posts on each page of the index. */
    perPage: z.number().int().positive().default(10),
    /** `rss.xml`, with the newest posts in full: true for the last 20, false for none. */
    feed: z.union([z.boolean(), z.strictObject({ limit: z.number().int().positive() })]).default(true),
    /** The minutes to read a post, in the ready-made pages. */
    readingTime: z.boolean().default(true),
    /** The key in the site's `authors` of whoever writes a post that names no one. */
    author: z.string().optional(),
    /** true infers the link from the repository, a string sets its base, false removes it. */
    editLink: z.union([z.boolean(), z.string()]).default(true),
    /** `llms.txt`, `llms-full.txt` and the Markdown of each post; false leaves them out. */
    llms: z.boolean().default(true),
    /** Only when detection guesses wrong: pin the languages, or false to switch them off. */
    locales: localesOption,
})

export type BlogConfig = z.output<typeof blogConfigSchema>

export interface BlogResolvedConfig {
    /** Where the blog is mounted, without a trailing slash. Empty at the root. */
    base: string
    /** Whether the ready-made pages serve it. */
    pages: boolean
    /** The languages of the blog alone: the site's also hold the docs'. Empty for a blog in one. */
    locales: Locale[]
    /** The one served without a prefix. */
    defaultLocale: string
    /** The project's root, which the posts' `filePath` is relative to. */
    root: string
    /** Relative to the project, without `./` or a trailing slash: as the
     *  messages and the edit links name it. */
    dir: string
    perPage: number
    /** Null without a feed. */
    feed: { limit: number } | null
    readingTime: boolean
    /** The key in the site's `authors` of a post's author when it names none. */
    author: string | null
    editBase: string | null
    llms: boolean
    /** Page urls end with a slash, as Astro builds them. */
    trailingSlash: boolean
}

/** Posts in the feed when `feed` is true: readers keep the ones they have seen. */
const FEED_LIMIT = 20

/** A feed needs absolute URLs, so a site without `site` has none. */
function resolveFeed(feed: BlogConfig['feed'], hasSite: boolean): { limit: number } | null {
    if (feed === false || !hasSite) {
        return null
    }
    return feed === true ? { limit: FEED_LIMIT } : feed
}

/** `dir` without `./` or a trailing slash. */
function trimDir(dir: string): string {
    return dir.replace(/^\.\//, '').replace(/\/+$/, '')
}

/** The blog, with what the project tells: its repository, and the languages
 *  its directories are written in. */
export function resolveBlogConfig(config: BlogConfig, lang: string, project: ProjectFacts): BlogResolvedConfig {
    const { root, repo, trailingSlash, hasSite } = project
    const dir = trimDir(config.dir)

    const locales = resolveLocaleTree(resolve(root, dir), config.locales, lang, {
        content: 'blog',
        dir,
        remedy: 'Move every post, and the index.md of the blog, under a language directory, or set blog.locales: false.',
    })

    return {
        base: normaliseBasePath(config.routeBase),
        pages: config.pages,
        locales: locales.map(describeLocale),
        defaultLocale: defaultLocaleOf(locales, lang),
        root,
        dir,
        perPage: config.perPage,
        feed: resolveFeed(config.feed, hasSite),
        readingTime: config.readingTime,
        author: config.author ?? null,
        editBase: resolveEditBase(config.editLink, repo, config.dir),
        llms: config.llms,
        trailingSlash,
    }
}
