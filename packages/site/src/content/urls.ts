import type { PartConfig } from './part-config.ts'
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

/** How the urls of the docs, or of the blog, are written in one language. */
export interface PartUrls extends Pick<PartConfig, 'base' | 'defaultLocale' | 'trailingSlash'> {
    /** Astro's deployment base. */
    deploymentBase: string
    locale: string
}

/** The urls of a part in `locale`, the default language when unset. */
export function partUrls(
    { base, defaultLocale, trailingSlash }: Pick<PartConfig, 'base' | 'defaultLocale' | 'trailingSlash'>,
    deploymentBase: string,
    locale: string = defaultLocale,
): PartUrls {
    return { base, defaultLocale, trailingSlash, deploymentBase, locale }
}

/** The href of a page: its slug, or empty for the opening page. */
export function pageHref(slug: string, urls: PartUrls): string {
    const path = localisedPath(slug, urls.locale, urls.defaultLocale)
    const address = path ? `${urls.base}/${path}` : urls.base
    const slash = urls.trailingSlash ? '/' : ''

    // The site's root is a slash, whatever Astro's pages end with.
    const href = address ? `${address}${slash}` : '/'
    return withDeploymentBase(href, urls.deploymentBase)
}

/** The href of a file, such as `rss.xml`. */
export function fileHref(file: string, urls: PartUrls): string {
    const path = localisedPath(file, urls.locale, urls.defaultLocale)
    return withDeploymentBase(`${urls.base}/${path}`, urls.deploymentBase)
}

/** Where a file is edited: `:path` in `base` stands for it, or it follows after a slash. */
export function editUrl(base: string, filePath: string): string {
    return base.includes(':path') ? base.replace(':path', filePath) : base.replace(/\/?$/, '/') + filePath
}

/** Whether Astro builds page urls with a trailing slash: always with
 *  `trailingSlash: 'always'`, and with `'ignore'` when every page is a directory. */
export function pageUrlsEndWithSlash(astro: { trailingSlash: string; build: { format: string } }): boolean {
    if (astro.trailingSlash === 'always') {
        return true
    }
    return astro.trailingSlash === 'ignore' && astro.build.format === 'directory'
}
