/// <reference path="../../env.d.ts" />

import type { Author } from '../authors.ts'
import type { LocaleAlternate } from '../locales.ts'
import type { PageMeta } from '../meta.ts'
import type { Crumb } from '../structured-data.ts'
import type { DocsPage as TreePage } from './model/tree.ts'
import type { DocsSourceEntry } from './pages.ts'
import type { DocsHeading, DocsNavItem } from './types.ts'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { render } from 'astro:content'
import config from 'virtual:jaamd/site'
import { editUrl } from '../infer.ts'
import { hreflangLinks } from '../locales.ts'
import { pageImage } from '../og-image.ts'
import { pageHeadings, pageReadingMinutes, renderedTitle } from '../rendered.ts'
import { DEFAULT_LOCALE, documentTitle, languageOf, localePrefix } from '../runtime.ts'
import { editPathFor, slugToTitle } from './model/ids.ts'
import { buildDocsNavigation, type DocsNavGroup } from './navigation.ts'
import { docsCardHref, docsPageDescription } from './og-image.ts'
import { getDocsTree, getLocaleAlternates, getSectionLink } from './pages.ts'
import { DOCS, SECTIONS, docsBuildLocales, docsPageAuthors, docsUrls } from './runtime.ts'
import { docsMarkdownHref, docsPageHref } from './urls.ts'

/** The documentation as data, for pages of the project's own: the ready-made
 *  pages are written with the same functions. */

export type { Author } from '../authors.ts'
export type { LocaleAlternate } from '../locales.ts'
export type { PageMeta } from '../meta.ts'
export type { DocsNavEntry, DocsNavGroup } from './navigation.ts'
export type { DocsHeading, DocsNavItem } from './types.ts'

/** A page of the documentation. */
export type DocsPage = TreePage<DocsSourceEntry>

/** The documentation in one language. */
export interface Docs {
    /** In reading order: the first is the opening page. */
    pages: DocsPage[]
    /** The pages by section and chapter, as a sidebar shows them. */
    navigation: DocsNavGroup[]
}

/** Where a page sits: a section leads to its first page, a chapter to none. */
export interface Breadcrumb {
    label: string
    href: string | null
}

/** A page of the documentation, with what its page shows around it. */
export interface Doc {
    page: DocsPage
    description: string
    /** The page's Markdown, rendered. */
    Content: AstroComponentFactory
    /** Its h2 and h3, for a table of contents. */
    headings: DocsHeading[]
    /** True when `Content` opens with the page's title itself. */
    ownHeading: boolean
    authors: Author[]
    /** Minutes to read the page. */
    readingTime: number
    /** As in `Docs`, with this page marked `isActive`. */
    navigation: DocsNavGroup[]
    previous: DocsNavItem | null
    next: DocsNavItem | null
    /** The page's section, then its chapter. */
    breadcrumbs: Breadcrumb[]
    /** Null without a repository, or with `editLink: false`. */
    editHref: string | null
    markdownHref: string
    /** The code of the page's language; the site's `lang` for docs in one. */
    locale: string
    /** The page in each of the docs' languages, for a language switcher.
     *  Empty for docs without language directories. */
    alternates: LocaleAlternate[]
    /** The props of `Meta.astro`; `meta.head.title` is the page's whole title. */
    meta: PageMeta
}

/** The pages of `locale` and their navigation: the default language's when unset. */
export async function getDocs(locale?: string): Promise<Docs> {
    const tree = await getDocsTree(locale)
    return { pages: tree.pages, navigation: buildDocsNavigation(tree, null, SECTIONS).groups }
}

/** The path of `page` below the docs' address; none for the opening page of the
 *  default language. */
function pagePath(page: DocsPage): string | undefined {
    const path = `${localePrefix(page.locale)}${page.canonical}`.replace(/\/$/, '')
    return path || undefined
}

/** The paths of every page, in every language, for a `[...slug].astro` at the
 *  docs' address: `export const getStaticPaths = docPaths`. */
export async function docPaths(): Promise<{ params: { slug: string | undefined }; props: { page: DocsPage } }[]> {
    const trees = await Promise.all(
        docsBuildLocales().map((locale) => {
            return getDocsTree(locale)
        }),
    )
    // A page's other names are Astro redirects, set up by the integration.
    return trees.flatMap((tree) => {
        return tree.pages.map((page) => {
            return { params: { slug: pagePath(page) }, props: { page } }
        })
    })
}

/** Where `page` is edited; its file sits in its section's directory, or in the docs'. */
function editHrefOf(page: DocsPage): string | null {
    const { editBase, dir } =
        SECTIONS.find((section) => {
            return section.key === page.section
        }) ?? DOCS
    if (!editBase) {
        return null
    }

    const path = [page.locale, page.path].filter(Boolean).join('/')
    return editUrl(editBase, editPathFor(page.source.filePath, dir, path))
}

/** The page's section and chapter. */
async function breadcrumbsOf(page: DocsPage): Promise<Breadcrumb[]> {
    const section = await getSectionLink(page.section, page.locale)
    return [...(section ? [section] : []), ...(page.chapter ? [{ label: slugToTitle(page.chapter), href: null }] : [])]
}

/** From the docs' opening page to `page`, for its structured data. */
function pageCrumbs(page: DocsPage, title: string, breadcrumbs: Breadcrumb[]): Crumb[] {
    const site = import.meta.env.SITE
    const absolute = (href: string | null): string | null => {
        return site && href !== null ? new URL(href, site).href : null
    }

    return [
        { name: config.title, url: absolute(docsPageHref('', docsUrls(page.locale))) },
        ...breadcrumbs.map(({ label, href }) => {
            return { name: label, url: absolute(href) }
        }),
        { name: title, url: absolute(page.href) },
    ]
}

/** The page's title before the site's: with sections, its own names the
 *  section too. None for the opening page, which carries the site's alone. */
function headTitle(page: DocsPage): string | undefined {
    if (pagePath(page) === undefined) {
        return undefined
    }

    const section = SECTIONS.find((known) => {
        return known.key === page.section
    })
    return section ? `${page.title} · ${section.label}` : page.title
}

/** Everything the page of `page`, one of `getDocs` or of `docPaths`, shows. */
export async function getDoc(page: DocsPage): Promise<Doc> {
    const { data } = page
    const { rendered } = page.source
    const locale = page.locale ?? DEFAULT_LOCALE
    const language = languageOf(locale)

    const tree = await getDocsTree(page.locale)
    const { groups, previousPage, nextPage } = buildDocsNavigation(tree, page.id, SECTIONS)
    const breadcrumbs = await breadcrumbsOf(page)
    const alternates = await getLocaleAlternates(page.translationKey)
    const { Content } = await render(page.source as never)

    const title = page.title || config.title
    const description = docsPageDescription(page)
    const authors = docsPageAuthors(data)
    const markdownHref = docsMarkdownHref(page.slug, docsUrls(page.locale))
    const { image, imageSize } = pageImage(data.ogImage, docsCardHref(page))

    return {
        page,
        description,
        Content,
        headings: pageHeadings(rendered),
        ownHeading: renderedTitle(rendered) !== null,
        authors,
        readingTime: pageReadingMinutes(rendered),
        navigation: groups,
        previous: previousPage,
        next: nextPage,
        breadcrumbs,
        editHref: editHrefOf(page),
        markdownHref,
        locale,
        alternates,
        meta: {
            head: {
                title: documentTitle(headTitle(page)),
                description,
                language,
                ...hreflangLinks(alternates, DEFAULT_LOCALE),
                keywords: data.keywords,
                authors,
                image,
                imageSize,
                modified: data.lastUpdated,
                markdown: DOCS.llms ? markdownHref : undefined,
            },
            structuredData: {
                type: 'TechArticle',
                title,
                description,
                crumbs: pageCrumbs(page, title, breadcrumbs),
                keywords: data.keywords,
                authors,
                modified: data.lastUpdated,
                image,
                language,
            },
        },
    }
}
