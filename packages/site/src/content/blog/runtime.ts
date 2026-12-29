/// <reference path="../../env.d.ts" />

import type { BlogResolvedConfig } from './config.ts'
import type { BlogUrlOptions } from './urls.ts'
import config from 'virtual:jaamd/site'
import { prefixedLocales } from '../locales.ts'
import { blogImageHref } from './urls.ts'

function requireBlog(): BlogResolvedConfig {
    if (!config.blog) {
        throw new Error('jaamd: @jaamd/site/blog needs the blog. Add blog: {} to site() in astro.config.')
    }
    return config.blog
}

/** The blog as configured: only a site that has one loads this module. */
export const BLOG: BlogResolvedConfig = requireBlog()

/** The codes of the blog's languages, read once: none for a blog in one. */
export const BLOG_LOCALES: string[] = BLOG.locales.map((locale) => {
    return locale.code
})

/** Whether the blog is written in more than one language, each in its own
 *  directory below `dir`. */
export const BLOG_LOCALISED: boolean = BLOG.locales.length > 0

/** Every language the blog is built in: its own, or the site's one. */
export function blogLocales(): string[] {
    return BLOG_LOCALISED ? BLOG_LOCALES : [BLOG.defaultLocale]
}

/** The blog's languages whose urls carry a prefix. */
export function prefixedBlogLocales(): string[] {
    return prefixedLocales(BLOG.locales, BLOG.defaultLocale)
}

/** The fields every href builder takes, in one place, for a page in `locale`. */
export function blogUrls(locale: string = BLOG.defaultLocale): BlogUrlOptions {
    return {
        base: BLOG.base,
        deploymentBase: import.meta.env.BASE_URL,
        locale,
        defaultLocale: BLOG.defaultLocale,
        trailingSlash: BLOG.trailingSlash,
    }
}

/** The card of a page of `locale`, a post's slug or `index`; none when the
 *  site draws no cards. */
export function blogCardHref(slug: string, locale: string = BLOG.defaultLocale): string | undefined {
    if (!config.ogImageRenderer) {
        return undefined
    }
    return blogImageHref(slug, blogUrls(locale))
}
