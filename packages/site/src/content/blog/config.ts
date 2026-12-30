import type { SiteFeed } from '../meta.ts'
import type { Project } from '../project.ts'
import { z } from 'astro/zod'
import { resolveEditBase } from '../infer.ts'
import { resolveLocaleTree } from '../locale-tree.ts'
import { builtLocales, localeTag } from '../locales.ts'
import { partOptions, resolvePart, type PartConfig } from '../part-config.ts'
import { fileHref, partUrls } from '../urls.ts'

/** The options of the blog: where the posts are, where they are served and how. */
export const blogConfigSchema = z.strictObject({
    ...partOptions,
    dir: z.string().default('./blog'),
    /** Posts on each page of the index. */
    perPage: z.number().int().positive().default(10),
    /** `rss.xml`, with the newest posts in full: true for the last 20, false for none. */
    feed: z.union([z.boolean(), z.strictObject({ limit: z.number().int().positive() })]).default(true),
    /** The minutes to read a post, above its title. */
    readingTime: z.boolean().default(true),
})

export type BlogConfig = z.output<typeof blogConfigSchema>

/** Where the blog is and where it is served. */
export interface BlogResolvedConfig extends PartConfig {
    /** As configured, relative to the project. */
    dir: string
    perPage: number
    /** Null without a feed. */
    feed: { limit: number } | null
    /** Edit url of the posts, `:path` standing for the file; null without one. */
    editBase: string | null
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

/** The blog, with what the project tells: its repository, and the languages
 *  its directories are written in. */
export function resolveBlogConfig(config: BlogConfig, lang: string, project: Project): BlogResolvedConfig {
    const locales = resolveLocaleTree({
        root: project.root,
        dir: config.dir,
        pinned: config.locales,
        lang,
        content: 'blog',
        remedy: 'Move every post, and the index.md of the blog, under a language directory, or set blog.locales: false.',
    })

    return {
        ...resolvePart(config, locales, lang, project),
        dir: config.dir,
        perPage: config.perPage,
        feed: resolveFeed(config.feed, project.hasSite),
        editBase: resolveEditBase(config.editLink, project.repo, config.dir),
    }
}

/** The feeds of the blog, one per language: none without a feed. */
export function blogFeeds(blog: BlogResolvedConfig, title: string): SiteFeed[] {
    if (!blog.feed) {
        return []
    }

    return builtLocales(blog).map((locale) => {
        return {
            title,
            path: fileHref('rss.xml', partUrls(blog, '', locale)),
            language: localeTag(locale),
        }
    })
}
