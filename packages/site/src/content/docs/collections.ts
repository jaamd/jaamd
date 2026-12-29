import type { DocsResolvedConfig } from './config.ts'
import { frontmatterFields } from '@jaamd/astro/frontmatter'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'
import { authorsField } from '../authors.ts'
import { collectionIdFor, collectionName } from './model/ids.ts'

/** The markdown of one directory, as the pages of `section` when there is one. */
const docsCollection = (base: string, locales: string[], section?: string) => {
    return defineCollection({
        loader: glob({
            pattern: '**/*.md',
            base,
            // Keep URLs file-driven even if markdown contains an unrelated slug field.
            generateId: ({ entry }) => {
                return collectionIdFor(entry, section, locales)
            },
        }),
        // Every field is optional: markdown without frontmatter works as-is.
        schema: z.object({
            ...frontmatterFields(z),
            /** Shorter label, in navigation only. */
            label: z.string().optional(),
            /** Pairs this page with its translations when the slugs differ. */
            translationKey: z.string().optional(),
            /** Replaces the filename prefix number. */
            order: z.number().int().optional(),
            /** Who wrote the page: keys of the site's `authors`, names, or names with a url. */
            authors: authorsField,
        }),
    })
}

/** `docsPages` for `dir`, and one collection per section: each watches its own
 *  directory. */
export function docsCollections(docs: DocsResolvedConfig) {
    const locales = docs.locales.map((locale) => {
        return locale.code
    })

    return Object.fromEntries([
        ...(docs.dirInUse ? [[collectionName(), docsCollection(docs.dir, locales)]] : []),
        ...docs.sections.map((section) => {
            return [collectionName(section.key), docsCollection(section.dir, locales, section.key)]
        }),
    ]) as Record<string, ReturnType<typeof docsCollection>>
}
