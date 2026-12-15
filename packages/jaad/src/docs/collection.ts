/// <reference path="../env.d.ts" />

import type { DocsPage, DocsSource, DocsTree } from './model/tree.ts'
import type { DocsEntry } from './types.ts'
import type { LocaleAlternate } from '@jaamd/site/locales.ts'
import { splitLocale } from '@jaamd/site/locales.ts'
import { DEFAULT_LOCALE, localePrefix } from '@jaamd/site/runtime.ts'
import { getCollection } from 'astro:content'
import config from 'virtual:jaad/config'
import { collectionName } from './model/ids.ts'
import { buildDocsTree } from './model/tree.ts'
import { validateDocsStructure } from './model/validate.ts'
import { DOCS_LOCALES, SECTIONS, docsBuildLocales, docsPrefixedCodes, docsUrls } from './runtime.ts'
import { docsPageHref } from './urls.ts'

/** A collection entry, placed in its locale and section. */
export type DocsSourceEntry = DocsEntry & DocsSource

const cached = new Map<string, DocsTree<DocsSourceEntry>>()

const CODES = DOCS_LOCALES.map((locale) => {
    return locale.code
})

const KEYS = SECTIONS.map((section) => {
    return section.key
})

/** Attaches the locale, the section and the path, leaving `id` the collection id. */
function place(entry: DocsEntry, section?: string): DocsSourceEntry {
    const { locale, path } = splitLocale(entry.id, CODES)
    return {
        ...entry,
        locale,
        section,
        path: section ? path.slice(section.length + 1) : path,
    }
}

/** The pages of one locale, or every page when the docs are not localised.
 *  Cached in production only: in dev the module would go stale on edit. */
export async function getDocsTree(locale: string = DEFAULT_LOCALE): Promise<DocsTree<DocsSourceEntry>> {
    const key = CODES.length > 0 ? locale : ''
    const hit = cached.get(key)
    if (import.meta.env.PROD && hit) {
        return hit
    }

    // `docsDir` when in use, then one collection per section.
    const sections = [...(config.docs.dirInUse ? [undefined] : []), ...KEYS]
    const collections = await Promise.all(
        sections.map(async (section) => {
            const entries = await getCollection(collectionName(section) as 'docsPages')
            return (entries as unknown as DocsEntry[]).map((entry) => {
                return place(entry, section)
            })
        }),
    )
    const sources = collections.flat().filter((source) => {
        return key === '' || source.locale === key
    })

    validateDocsStructure(sources, key || undefined)
    const tree = buildDocsTree(sources, {
        sections: KEYS,
        urls: docsUrls(locale),
    })
    if (import.meta.env.PROD) {
        cached.set(key, tree)
    }
    return tree
}

export interface SectionLink {
    key: string
    label: string
    href: string
}

/** The sections with something to serve in a locale, each at the url of its
 *  first page. */
export async function getSectionLinks(locale: string = DEFAULT_LOCALE): Promise<SectionLink[]> {
    const { pages } = await getDocsTree(locale)

    return SECTIONS.flatMap(({ key, label }) => {
        const first = pages.find((page) => {
            return page.section === key
        })
        return first ? [{ key, label, href: first.href }] : []
    })
}

/** The link of a page's section, when it has one. */
export async function getSectionLink(section: string | undefined, locale?: string): Promise<SectionLink | undefined> {
    if (!section) {
        return undefined
    }
    return (await getSectionLinks(locale)).find((link) => {
        return link.key === section
    })
}

/** Every page of the languages the docs build, at its slug below the docs' base:
 *  the paths of the routes beside each page, as its Markdown. */
export async function getDocsPagePaths() {
    const paths: { params: { slug: string }; props: { page: DocsPage<DocsSourceEntry> } }[] = []

    for (const locale of docsBuildLocales()) {
        const { pages } = await getDocsTree(locale)
        const prefix = localePrefix(locale)

        for (const page of pages) {
            paths.push({ params: { slug: `${prefix}${page.slug}` }, props: { page } })
        }
    }

    return paths
}

/** Where a page lives in every locale, paired by `translationKey` or by slug.
 *  An untranslated page falls back to that locale's opening page. Empty asks
 *  for the opening pages themselves. */
export async function getLocaleAlternates(key: string): Promise<LocaleAlternate[]> {
    const alternates: LocaleAlternate[] = []

    for (const locale of DOCS_LOCALES) {
        const tree = await getDocsTree(locale.code)
        // A locale without pages has nothing to link to.
        if (tree.pages.length === 0) {
            continue
        }

        const match = key ? tree.byKey.get(key) : tree.pages[0]
        alternates.push({
            locale,
            translated: Boolean(match),
            href: match ? match.href : docsPageHref('', docsUrls(locale.code)),
        })
    }

    return alternates
}

/** The prefixed locales that have something to serve. */
export async function getServedLocales(): Promise<string[]> {
    const served: string[] = []

    for (const code of docsPrefixedCodes()) {
        const { pages } = await getDocsTree(code)
        if (pages.length > 0) {
            served.push(code)
        }
    }

    return served
}
