import type { Author } from './authors.ts'
import type { HreflangLink } from './locales.ts'
import { withDeploymentBase } from './urls.ts'

/** A feed of the site, linked from every page. */
export interface SiteFeed {
    title: string
    /** Below the deployment base, such as `/blog/rss.xml`. */
    path: string
    /** BCP-47 tag of its posts' language. */
    language: string
}

/** A step to a page: a section leads to its first page, a chapter to none. */
export interface Breadcrumb {
    label: string
    href: string | null
}

/** The props of `Meta.astro`: what it writes in a page's `<head>`. */
export interface PageMeta {
    /** The page's whole title, as its `<title>` has it. */
    title: string
    description: string
    keywords?: string[] | undefined
    /** Each a `<meta name="author">`, and a `<link rel="author">` when it has a url. */
    authors?: Author[] | undefined
    /** In place of the site's `ogImage`; `false` for none. */
    image?: string | false | undefined
    /** What the image shows, for those who cannot see it; the title otherwise. */
    imageAlt?: string | undefined
    /** Known for a generated card; an image of the page's or the site's own has none. */
    imageSize?: { width: number; height: number } | undefined
    modified?: Date | undefined
    /** BCP-47 tag of this page's locale. */
    language?: string | undefined
    /** Every locale that has this page, for hreflang and og:locale:alternate. */
    alternates?: HreflangLink[] | undefined
    /** Where a reader with no matching language should land. */
    xDefault?: string | undefined
    /** The page as Markdown, announced to agents. */
    markdown?: string | undefined
    /** A dated piece, such as a post: the page is an Open Graph article. */
    article?: { published: Date; tags: string[] } | undefined
    /** For a page that is one of schema.org's types: its JSON-LD, with the title
     *  it has without the site's and the way to it from the site's home. */
    structuredData?: { type: string; headline: string; breadcrumbs: Breadcrumb[] } | undefined
    /** Kept out of search results, as a 404. */
    noindex?: boolean | undefined
}

/** The feed a page in `language` links: the one in its language, else the one
 *  in `defaultLanguage`, else the first. None on a site without a feed.
 *  Tags match whatever their case. */
export function feedFor(feeds: SiteFeed[], language: string, defaultLanguage: string): SiteFeed | undefined {
    const feedIn = (tag: string): SiteFeed | undefined => {
        const wanted = tag.toLowerCase()
        return feeds.find((feed) => {
            return feed.language.toLowerCase() === wanted
        })
    }

    return feedIn(language) ?? feedIn(defaultLanguage) ?? feeds[0]
}

/** A page's image, absolute: the page's own, else the site's. Open Graph and
 *  structured data reject relative paths, so a path without `site` gives none,
 *  and `false` none at all. */
export function pageImageUrl(chosen: string | false, deploymentBase: string, site: URL | undefined): string | null {
    if (chosen === false) {
        return null
    }
    if (/^https?:\/\//.test(chosen)) {
        return chosen
    }
    if (!site) {
        return null
    }
    return new URL(withDeploymentBase(chosen, deploymentBase), site).href
}

const IMAGE_TYPES: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
}

/** The media type of an image, by the extension of its url; null when it has none known. */
export function imageType(url: string): string | null {
    const path = new URL(url, 'https://example.invalid').pathname
    const extension = path.split('.').pop()?.toLowerCase() ?? ''
    return IMAGE_TYPES[extension] ?? null
}
