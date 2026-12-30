/// <reference path="../../env.d.ts" />

import type { BlogResolvedConfig } from './config.ts'
import config from 'virtual:jaamd/site'
import { partUrls, type PartUrls } from '../urls.ts'

function requireBlog(): BlogResolvedConfig {
    if (!config.blog) {
        throw new Error('jaamd: @jaamd/site/blog needs the blog. Add blog: {} to site() in astro.config.')
    }
    return config.blog
}

/** The blog as configured: only a site that has one loads this module. */
export const BLOG: BlogResolvedConfig = requireBlog()

/** How the urls of the blog in `locale` are written; the default language's when unset. */
export function blogUrls(locale?: string): PartUrls {
    return partUrls(BLOG, import.meta.env.BASE_URL, locale)
}
