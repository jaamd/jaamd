/// <reference path="./env.d.ts" />

import type { BlogUrlOptions } from './urls.ts'
import { prefixedLocales } from '@jaamd/site/locales.ts'
import config from 'virtual:jaab/config'
import { blogImageHref } from './urls.ts'

/** The codes of the blog's languages, read once: none for a blog in one. */
export const BLOG_LOCALES: string[] = config.locales.map((locale) => {
    return locale.code
})

/** Whether the blog is written in more than one language, each in its own
 *  directory below `blogDir`. */
export const BLOG_LOCALISED: boolean = config.locales.length > 0

/** Every language the blog is built in: its own, or the site's one. */
export function blogLocales(): string[] {
    return BLOG_LOCALISED ? BLOG_LOCALES : [config.defaultLocale]
}

/** The blog's languages whose urls carry a prefix. */
export function prefixedBlogLocales(): string[] {
    return prefixedLocales(config.locales, config.defaultLocale)
}

/** The fields every href builder takes, in one place, for a page in `locale`. */
export function blogUrls(locale: string = config.defaultLocale): BlogUrlOptions {
    return {
        base: config.blog.base,
        deploymentBase: import.meta.env.BASE_URL,
        locale,
        defaultLocale: config.defaultLocale,
        trailingSlash: config.blog.trailingSlash,
    }
}

/** The card of a page of `locale`, a post's slug or `index`; none when the
 *  site draws no cards. */
export function blogCardHref(slug: string, locale: string = config.defaultLocale): string | undefined {
    if (!config.ogImageRenderer) {
        return undefined
    }
    return blogImageHref(slug, blogUrls(locale))
}
