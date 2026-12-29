import type { BlogResolvedConfig } from './config.ts'
import { frontmatterFields } from '@jaamd/astro/frontmatter'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'
import { authorsField } from '../authors.ts'
import { postSlug } from './model/posts.ts'

/** The posts, by slug, and the blog's own `index.md`, which introduces the
 *  index. A localised blog's ids start with the language: `it/hello`. */
export function blogCollections(blog: BlogResolvedConfig) {
    // Once localised, every entry of `dir` is a language directory, and each has an `index.md` of its own.
    const index = blog.locales.length > 0 ? '*/index.md' : 'index.md'

    return {
        blogPosts: defineCollection({
            loader: glob({
                pattern: ['**/*.md', `!${index}`],
                base: blog.dir,
                // Keep URLs file-driven even if markdown contains an unrelated slug field.
                generateId: ({ entry }) => {
                    return postSlug(entry) ?? entry
                },
            }),
            schema: z.object({
                ...frontmatterFields(z),
                date: z.coerce.date(),
                /** For the metadata and the feed; never shown. */
                tags: z.array(z.string()).default([]),
                /** Who wrote the post: keys of the site's `authors`, names, or names with a url. */
                authors: authorsField,
                /** Old addresses, redirected to the post. */
                aliases: z.array(z.string()).default([]),
                /** Pairs translations whose file names differ. */
                translationKey: z.string().min(1).optional(),
            }),
        }),
        blogIndex: defineCollection({
            loader: glob({
                pattern: index,
                base: blog.dir,
                // The language, in lower case as its code; `index` for a blog in one.
                generateId: ({ entry }) => {
                    const slash = entry.indexOf('/')
                    return slash === -1 ? 'index' : entry.slice(0, slash).toLowerCase()
                },
            }),
            schema: z.object(frontmatterFields(z)),
        }),
    }
}
