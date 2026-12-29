/// <reference path="../env.d.ts" />

import config from 'virtual:jaamd/site'
import { blogCollections } from './blog/collections.ts'
import { docsCollections } from './docs/collections.ts'

/** The content collections of the site, for `src/content.config.ts`: the docs',
 *  the blog's, or both. */
export const collections = {
    ...(config.docs ? docsCollections(config.docs) : {}),
    ...(config.blog ? blogCollections(config.blog) : {}),
}
