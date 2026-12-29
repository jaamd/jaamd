/// <reference path="../../env.d.ts" />

import type { DocsResolvedConfig, DocsSection } from './config.ts'
import type { DocsPageData } from './types.ts'
import type { DocsUrlOptions } from './urls.ts'
import config from 'virtual:jaamd/site'
import { pageAuthors, type Author } from '../authors.ts'
import { prefixedLocales, routedLocales } from '../locales.ts'
import { DEFAULT_LOCALE } from '../runtime.ts'

function requireDocs(): DocsResolvedConfig {
    if (!config.docs) {
        throw new Error('jaamd: @jaamd/site/docs needs the docs. Add docs: {} to site() in astro.config.')
    }
    return config.docs
}

/** The docs as configured: only a site that has them loads this module. */
export const DOCS: DocsResolvedConfig = requireDocs()

export const SECTIONS: DocsSection[] = DOCS.sections

/** What to iterate when building the docs: each of their languages, or one unlocalised pass. */
export function docsBuildLocales(): (string | undefined)[] {
    return routedLocales(DOCS.locales)
}

/** The docs' languages whose urls carry a prefix. */
export function docsPrefixedCodes(): string[] {
    return prefixedLocales(DOCS.locales, DEFAULT_LOCALE)
}

/** The fields every href builder takes, in one place. */
export function docsUrls(locale?: string): DocsUrlOptions {
    return {
        docsBase: DOCS.base,
        deploymentBase: import.meta.env.BASE_URL,
        locale,
        defaultLocale: DEFAULT_LOCALE,
        trailingSlash: DOCS.trailingSlash,
    }
}

/** Who wrote a page: those it names, else the docs' default author. */
export function docsPageAuthors(data: DocsPageData): Author[] {
    return pageAuthors(data, config.authors, DOCS.author)
}
