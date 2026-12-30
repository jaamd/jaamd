/// <reference path="../env.d.ts" />

import type { DocsResolvedConfig } from './docs/config.ts'
import { glob } from 'astro/loaders'
import { defineCollection } from 'astro:content'
import config from 'virtual:jaamd/site'
import { collectionName } from './docs/model/ids.ts'
import { docsPageSchema, postSchema } from './frontmatter.ts'

/** The Markdown files below `base`, each by its path. */
function markdownFiles(base: string) {
    return glob({
        pattern: '**/*.md',
        base,
        // One id per file: of two with one slug, the loader would drop one in silence.
        generateId: ({ entry }) => {
            return entry
        },
    })
}

function docsCollection(dir: string) {
    return defineCollection({ loader: markdownFiles(dir), schema: docsPageSchema })
}

/** One collection per directory of the docs, each watching its own. */
function docsCollections(docs: DocsResolvedConfig): Record<string, ReturnType<typeof docsCollection>> {
    return Object.fromEntries(
        docs.roots.map(({ dir, section }) => {
            return [collectionName(section?.key), docsCollection(dir)]
        }),
    )
}

function blogCollections(dir: string) {
    return { blogPosts: defineCollection({ loader: markdownFiles(dir), schema: postSchema }) }
}

/** The content collections of the site, for `src/content.config.ts`: the docs',
 *  the blog's, or both. */
export const collections = {
    ...(config.docs ? docsCollections(config.docs) : {}),
    ...(config.blog ? blogCollections(config.blog.dir) : {}),
}
