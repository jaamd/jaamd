/// <reference path="../env.d.ts" />

import type { DocsSection } from './config.ts'
import type { DocsPageData } from './types.ts'
import type { DocsUrlOptions } from './urls.ts'
import type { Locale } from '@jaamd/site/locales.ts'
import { pageAuthors, type Author } from '@jaamd/site/authors.ts'
import { prefixedLocales, routedLocales } from '@jaamd/site/locales.ts'
import { DEFAULT_LOCALE } from '@jaamd/site/runtime.ts'
import config from 'virtual:jaad/config'

/** The virtual config, read once. */
export const SECTIONS: DocsSection[] = config.docs.sections

/** The languages of the docs alone: the site's also hold a blog's, which
 *  the docs may not be written in. */
export const DOCS_LOCALES: Locale[] = config.locales

/** What to iterate when building the docs: each of their languages, or one unlocalised pass. */
export function docsBuildLocales(): (string | undefined)[] {
    return routedLocales(DOCS_LOCALES)
}

/** The docs' languages whose urls carry a prefix. */
export function docsPrefixedCodes(): string[] {
    return prefixedLocales(DOCS_LOCALES, DEFAULT_LOCALE)
}

/** The fields every href builder takes, in one place. */
export function docsUrls(locale?: string): DocsUrlOptions {
    return {
        docsBase: config.docs.base,
        deploymentBase: import.meta.env.BASE_URL,
        locale,
        defaultLocale: DEFAULT_LOCALE,
        trailingSlash: config.docs.trailingSlash,
    }
}

/** Who wrote a page: those it names, else the docs' default author. */
export function docsPageAuthors(data: DocsPageData): Author[] {
    return pageAuthors(data, config.authors, config.docs.author)
}
