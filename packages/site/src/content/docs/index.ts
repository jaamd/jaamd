/// <reference path="../../env.d.ts" />

import type { LocaleAlternate } from '../locales.ts'
import type { PageMeta } from '../meta.ts'
import type { PageHeading } from '../rendered.ts'
import type { DocsEntry, DocsPage } from './model/pages.ts'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { render } from 'astro:content'
import config from 'virtual:jaamd/site'
import { pageAlternates, pagesIn } from '../pages.ts'
import { pageHeadings, renderedTitle } from '../rendered.ts'
import { documentTitle, languageMeta, oncePerBuild, pageImage, siteDescription } from '../runtime.ts'
import { pageHref } from '../urls.ts'
import { buildNavigation, type DocsNavGroup } from './navigation.ts'
import { getAllPages, getPages } from './pages.ts'
import { DOCS, SECTIONS, docsUrls } from './runtime.ts'

/** The documentation as data, for pages of the project's own: the ready-made
 *  pages are written with the same functions. */

export type { Author } from '../authors.ts'
export type { LocaleAlternate } from '../locales.ts'
export type { Breadcrumb, PageMeta } from '../meta.ts'
export type { PageHeading } from '../rendered.ts'
export type { DocsPage } from './model/pages.ts'
export type { DocsNavEntry, DocsNavGroup, DocsNavItem } from './navigation.ts'

/** The documentation in one language. */
export interface Docs {
    /** In reading order: the first is the opening page. */
    pages: DocsPage[]
    /** The pages by section and chapter, as a sidebar shows them. */
    navigation: DocsNavGroup[]
}

/** A page of the documentation, with what its page shows around it. */
export interface Doc {
    page: DocsPage
    /** The page's Markdown, rendered. */
    Content: AstroComponentFactory
    /** Its h2 and h3, for a table of contents. */
    headings: PageHeading[]
    /** True when `Content` opens with the page's title itself. */
    ownHeading: boolean
    /** As in `Docs`, with this page marked `isActive`. */
    navigation: DocsNavGroup[]
    previous: DocsPage | null
    next: DocsPage | null
    /** The page in each of the docs' languages, for a language switcher.
     *  Empty for docs without language directories. */
    alternates: LocaleAlternate[]
    /** The props of `Meta.astro`; `meta.title` is the page's whole title. */
    meta: PageMeta
}

/** The pages of `locale` and their navigation: the default language's when unset. */
export async function getDocs(locale?: string): Promise<Docs> {
    const pages = await getPages(locale)
    return { pages, navigation: buildNavigation(pages, SECTIONS) }
}

/** The paths of every page, in every language, for a `[...slug].astro` at the
 *  docs' address: `export const getStaticPaths = docPaths`. */
export async function docPaths(): Promise<{ params: { slug: string | undefined }; props: { page: DocsPage } }[]> {
    const pages = await getAllPages()
    return pages.map((page) => {
        // The opening page is at the address itself, which Astro takes as no slug.
        return { params: { slug: page.path || undefined }, props: { page } }
    })
}

/** The page's title before the site's, with its section's name; none for the
 *  opening page, which carries the site's alone. */
function headTitle(page: DocsPage): string | undefined {
    if (page.path === '') {
        return undefined
    }

    const section = SECTIONS.find(({ key }) => {
        return key === page.section
    })
    return section ? `${page.title} · ${section.label}` : page.title
}

/** Where each alias of a page leads. */
const getRedirects = oncePerBuild(async (pages: DocsPage[]): Promise<Map<string, string>> => {
    const redirects = new Map<string, string>()
    for (const page of pages) {
        for (const alias of page.aliases) {
            redirects.set(pageHref(alias, docsUrls()), page.href)
        }
    }
    return redirects
})

/** `entry` with its links to an alias, such as the opening page's own name,
 *  leading straight to the page. Astro keeps the HTML of a file until the file
 *  changes, while the page that opens the docs depends on the other files. */
async function withDirectLinks(entry: DocsEntry, pages: DocsPage[]): Promise<DocsEntry> {
    const { rendered } = entry
    if (!rendered) {
        return entry
    }

    const redirects = await getRedirects(pages)
    const html = rendered.html.replace(/(<a\b[^>]*\shref=")([^"#?]+)/g, (_, tag: string, href: string) => {
        return tag + (redirects.get(href) ?? href)
    })
    return { ...entry, rendered: { ...rendered, html } }
}

/** Everything the page of `page`, one of `getDocs` or of `docPaths`, shows. */
export async function getDoc(page: DocsPage): Promise<Doc> {
    const { data, rendered } = page.entry
    const urls = docsUrls(page.locale)

    const all = await getAllPages()
    const pages = pagesIn(all, page.locale)
    const alternates = pageAlternates(page, all, DOCS.locales, urls)
    const { Content } = await render((await withDirectLinks(page.entry, all)) as never)

    return {
        page,
        Content,
        headings: pageHeadings(rendered),
        ownHeading: renderedTitle(rendered) !== null,
        navigation: buildNavigation(pages, SECTIONS, page),
        previous: pages[page.index - 1] ?? null,
        next: pages[page.index + 1] ?? null,
        alternates,
        meta: {
            title: documentTitle(headTitle(page)),
            description: siteDescription(page.description),
            ...languageMeta(page.locale, alternates),
            keywords: data.keywords,
            authors: page.authors,
            ...pageImage(data.ogImage, page.slug, urls),
            modified: data.lastUpdated,
            markdown: DOCS.llms ? page.markdownHref : undefined,
            structuredData: {
                type: 'TechArticle',
                headline: page.title,
                breadcrumbs: [
                    { label: config.title, href: pageHref('', urls) },
                    ...page.breadcrumbs,
                    { label: page.title, href: page.href },
                ],
            },
        },
    }
}
