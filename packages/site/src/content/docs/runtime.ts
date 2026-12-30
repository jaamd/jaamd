/// <reference path="../../env.d.ts" />

import type { DocsResolvedConfig, DocsSection } from './config.ts'
import config from 'virtual:jaamd/site'
import { partUrls, type PartUrls } from '../urls.ts'

function requireDocs(): DocsResolvedConfig {
    if (!config.docs) {
        throw new Error('jaamd: @jaamd/site/docs needs the docs. Add docs: {} to site() in astro.config.')
    }
    return config.docs
}

/** The docs as configured: only a site that has them loads this module. */
export const DOCS: DocsResolvedConfig = requireDocs()

/** Empty when the docs are not split into sections. */
export const SECTIONS: DocsSection[] = DOCS.roots.flatMap(({ section }) => {
    return section ?? []
})

/** How the urls of the docs in `locale` are written; the default language's when unset. */
export function docsUrls(locale?: string): PartUrls {
    return partUrls(DOCS, import.meta.env.BASE_URL, locale)
}
