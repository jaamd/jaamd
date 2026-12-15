import { mountFileHref, mountPageHref, type MountUrlOptions } from '@jaamd/site/urls.ts'

export interface DocsUrlOptions extends MountUrlOptions {
    /** routeBase, normalised here: empty at the application root. */
    docsBase: string
}

/** Public href for a documentation page. Empty slug means the opening page. */
export function docsPageHref(slug: string, urls: DocsUrlOptions): string {
    return mountPageHref(urls.docsBase, slug, urls)
}

/** Public href for a file below the docs mount, such as `search-index.json`. */
export function docsFileHref(file: string, urls: DocsUrlOptions): string {
    return mountFileHref(urls.docsBase, file, urls)
}

/** Raw Markdown keeps the page's named slug, including for the opener. */
export function docsMarkdownHref(slug: string, urls: DocsUrlOptions): string {
    return docsFileHref(`${slug}.md`, urls)
}

/** A page's social card, next to its Markdown. Below the deployment base, as
 *  an `ogImage` is written: the metadata adds the base. */
export function docsImageHref(slug: string, urls: DocsUrlOptions): string {
    return docsFileHref(`${slug}.png`, { ...urls, deploymentBase: undefined })
}
