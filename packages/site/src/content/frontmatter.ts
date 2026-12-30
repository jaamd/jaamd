import { z } from 'astro/zod'
import { authorsField } from './authors.ts'
import { publicUrl } from './schema.ts'

/** YAML gives a day as a `Date`, or as text when quoted. Without its offset, a
 *  time as text would be read in the time zone of whoever builds. */
const dateField = z
    .union([z.date(), z.iso.date(), z.iso.datetime({ offset: true })], {
        error: 'not a date: write a day, as 2026-11-22, or a time with its offset, as 2026-11-22T09:30:00+01:00',
    })
    .pipe(z.coerce.date())

/** What a page of the docs and a post both take. Every field is optional:
 *  Markdown without frontmatter works as it is. */
const sharedFields = {
    title: z.string().optional(),
    description: z.string().optional(),
    /** For the site's metadata and search; never rendered. */
    keywords: z.array(z.string()).default([]),
    /** Who wrote it: keys of the site's `authors`, names, or names with a url. */
    authors: authorsField,
    /** Public path or URL; false drops the site's. */
    ogImage: z.union([publicUrl('ogImage', '/og/page.png'), z.literal(false)]).optional(),
    lastUpdated: dateField.optional(),
    /** Pairs it with its translations when the names of the files differ. */
    translationKey: z.string().min(1).optional(),
}

/** The frontmatter of a page of the docs. */
export const docsPageSchema = z.object({
    ...sharedFields,
    /** Shorter label, in navigation only. */
    label: z.string().optional(),
    /** Replaces the filename prefix number. */
    order: z.number().int().optional(),
})

export type DocsPageData = z.output<typeof docsPageSchema>

/** The frontmatter of a post, and of the `index.md` that introduces the blog. */
export const postSchema = z.object({
    ...sharedFields,
    /** Every post has one; an `index.md` needs none. */
    date: dateField.optional(),
    /** For the metadata and the feed; never shown. */
    tags: z.array(z.string()).default([]),
    /** Old addresses, redirected to the post. */
    aliases: z.array(z.string()).default([]),
})

export type PostData = z.output<typeof postSchema>
