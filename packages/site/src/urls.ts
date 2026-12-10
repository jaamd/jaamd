import { localisedPath } from './locales.ts'

/** Empty at the site root, otherwise one leading slash and no trailing slash. */
export function normaliseBasePath(value: string): string {
    const trimmed = value.replace(/^\/+/, '').replace(/\/+$/, '')
    return trimmed ? `/${trimmed}` : ''
}

/** Apply Astro's deployment base to an application-local, root-relative href. */
export function withDeploymentBase(href: string, deploymentBase: string): string {
    if (!href.startsWith('/') || href.startsWith('//')) {
        return href
    }

    const prefix = normaliseBasePath(deploymentBase)
    if (!prefix) {
        return href
    }
    return href === '/' ? `${prefix}/` : `${prefix}${href}`
}

/** How the urls below a mount (the docs', the blog's) are written. */
export interface MountUrlOptions {
    /** Astro's deployment base. */
    deploymentBase?: string | undefined
    /** Language of the page, when the site is localised. */
    locale?: string | undefined
    /** The one language that owns the unprefixed urls. */
    defaultLocale?: string | undefined
    /** Page urls end with a slash, as Astro builds them. */
    trailingSlash?: boolean | undefined
}

/** Public href for a page below `mount`, a routeBase. An empty slug is the mount itself. */
export function mountPageHref(mount: string, slug: string, urls: MountUrlOptions): string {
    const base = normaliseBasePath(mount)
    const path = localisedPath(slug, urls.locale, urls.defaultLocale)
    const slash = urls.trailingSlash ? '/' : ''

    // An empty path is the mount itself, or the site root.
    const href = path ? `${base}/${path}${slash}` : base ? `${base}${slash}` : '/'
    return withDeploymentBase(href, urls.deploymentBase ?? '')
}

/** Public href for a file below `mount`, a routeBase, such as `rss.xml`. */
export function mountFileHref(mount: string, file: string, urls: MountUrlOptions): string {
    const path = localisedPath(file, urls.locale, urls.defaultLocale)
    return withDeploymentBase(`${normaliseBasePath(mount)}/${path}`, urls.deploymentBase ?? '')
}

/** Whether Astro builds page urls with a trailing slash: always with
 *  `trailingSlash: 'always'`, and with `'ignore'` when every page is a directory. */
export function pageUrlsEndWithSlash(astro: { trailingSlash: string; build: { format: string } }): boolean {
    if (astro.trailingSlash === 'always') {
        return true
    }
    return astro.trailingSlash === 'ignore' && astro.build.format === 'directory'
}
