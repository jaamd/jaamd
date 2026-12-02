import { localeSegment } from '@jaamd/site/locales.ts'
import { normaliseBasePath, withDeploymentBase } from '@jaamd/site/urls.ts'

export interface BlogUrlOptions {
    /** routeBase, normalised here: empty at the application root. */
    base: string
    /** Astro's deployment base. */
    deploymentBase?: string | undefined
    /** Language of the page, when the blog is localised. */
    locale?: string | undefined
    /** The one language that owns the unprefixed urls. */
    defaultLocale?: string | undefined
    /** Page urls end with a slash, as Astro builds them. */
    trailingSlash?: boolean | undefined
}

/** `path` below the blog's base in `locale`: its prefix, then `path`. The
 *  default language has none. */
export function localisedPath(path: string, locale: string | undefined, defaultLocale: string | undefined): string {
    return [localeSegment(locale, defaultLocale), path].filter(Boolean).join('/')
}

/** Public href for a page of the blog: a post's slug, `page/2`, or empty for
 *  the index, in the language `urls` names. */
export function blogPageHref(slug: string, urls: BlogUrlOptions): string {
    const mount = normaliseBasePath(urls.base)
    const path = localisedPath(slug, urls.locale, urls.defaultLocale)
    const slash = urls.trailingSlash ? '/' : ''

    // An empty path is the mount itself, or the site root.
    const href = path ? `${mount}/${path}${slash}` : mount ? `${mount}${slash}` : '/'
    return withDeploymentBase(href, urls.deploymentBase ?? '')
}

/** Public href for a file below the blog's mount, such as `rss.xml`, in the
 *  language `urls` names. */
export function blogFileHref(file: string, urls: BlogUrlOptions): string {
    const mount = normaliseBasePath(urls.base)
    const path = localisedPath(file, urls.locale, urls.defaultLocale)
    return withDeploymentBase(`${mount}/${path}`, urls.deploymentBase ?? '')
}

/** Index page `page`, counted from 1: the first is the index itself. */
export function indexPageHref(page: number, urls: BlogUrlOptions): string {
    return blogPageHref(page === 1 ? '' : `page/${page}`, urls)
}
