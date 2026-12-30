/// <reference path="../../env.d.ts" />

import type { DocsRoot } from './config.ts'
import { getCollection } from 'astro:content'
import config from 'virtual:jaamd/site'
import { builtLocales, splitLocale } from '../locales.ts'
import { assertDistinct, pagesIn } from '../pages.ts'
import { oncePerBuild } from '../runtime.ts'
import { collectionName, slugPath } from './model/ids.ts'
import { buildPages, type DocsEntry, type DocsPage, type DocsSource } from './model/pages.ts'
import { DOCS, docsUrls } from './runtime.ts'

/** The files of `root`, each placed in its language. */
async function readSources(root: DocsRoot): Promise<DocsSource[]> {
    const name = collectionName(root.section?.key)
    const entries = (await getCollection(name as never)) as unknown as DocsEntry[]

    return entries.flatMap((entry) => {
        const placed = splitLocale(slugPath(entry.id), DOCS)
        if (!placed) {
            return []
        }
        if (placed.path.split('/').length > 2) {
            throw new Error(
                `jaamd: ${entry.filePath} is two directories deep. A chapter holds pages, not other chapters.`,
            )
        }
        return { entry, root, ...placed }
    })
}

/** Each language's pages, in reading order. */
async function readPages(): Promise<DocsPage[]> {
    const perRoot = await Promise.all(DOCS.roots.map(readSources))
    const sources = perRoot.flat()

    const pages = builtLocales(DOCS).flatMap((locale) => {
        const own = sources.filter((source) => {
            return source.locale === locale
        })
        return buildPages(own, {
            roots: DOCS.roots,
            urls: docsUrls(locale),
            people: config.authors,
            author: DOCS.author,
        })
    })
    assertDistinct(pages)
    return pages
}

/** Every page of every language. */
export const getAllPages = oncePerBuild(readPages)

/** The pages of `locale`, in reading order. */
export async function getPages(locale: string = DOCS.defaultLocale): Promise<DocsPage[]> {
    return pagesIn(await getAllPages(), locale)
}
