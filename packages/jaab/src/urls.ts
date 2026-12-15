import { mountFileHref, mountPageHref, type MountUrlOptions } from '@jaamd/site/urls.ts'

export interface BlogUrlOptions extends MountUrlOptions {
    /** routeBase, normalised here: empty at the application root. */
    base: string
}

/** Public href for a page of the blog: a post's slug, `page/2`, or empty for
 *  the index, in the language `urls` names. */
export function blogPageHref(slug: string, urls: BlogUrlOptions): string {
    return mountPageHref(urls.base, slug, urls)
}

/** Public href for a file below the blog's mount, such as `rss.xml`, in the
 *  language `urls` names. */
export function blogFileHref(file: string, urls: BlogUrlOptions): string {
    return mountFileHref(urls.base, file, urls)
}

/** Index page `page`, counted from 1: the first is the index itself. */
export function indexPageHref(page: number, urls: BlogUrlOptions): string {
    return blogPageHref(page === 1 ? '' : `page/${page}`, urls)
}

/** A page's social card, next to its Markdown: a post's slug, or `index`.
 *  Below the deployment base, as an `ogImage` is written: the metadata adds the base. */
export function blogImageHref(slug: string, urls: BlogUrlOptions): string {
    return blogFileHref(`${slug}.png`, { ...urls, deploymentBase: undefined })
}
