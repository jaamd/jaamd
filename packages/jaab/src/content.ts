/// <reference path="./env.d.ts" />

import { frontmatterFields } from '@jaamd/astro/frontmatter'
import { authorsField } from '@jaamd/site/authors.ts'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'
import config from 'virtual:jaab/config'
import { postSlug } from './model/posts.ts'
import { BLOG_LOCALISED } from './runtime.ts'

/** Once localised, every entry below `blogDir` is a language directory, and
 *  each has an `index.md` of its own. */
const INDEX = BLOG_LOCALISED ? '*/index.md' : 'index.md'

/** The posts, by slug, and the blog's own `index.md`, which introduces the
 *  index. A project with JAAD too spreads both packages' collections into one.
 *  A localised blog's ids start with the language: `it/hello`. */
export const collections = {
    blogPosts: defineCollection({
        loader: glob({
            pattern: ['**/*.md', `!${INDEX}`],
            base: config.blog.dir,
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
            pattern: INDEX,
            base: config.blog.dir,
            // The language, in lower case as its code; `index` for a blog in one.
            generateId: ({ entry }) => {
                const slash = entry.indexOf('/')
                return slash === -1 ? 'index' : entry.slice(0, slash).toLowerCase()
            },
        }),
        schema: z.object(frontmatterFields(z)),
    }),
}
