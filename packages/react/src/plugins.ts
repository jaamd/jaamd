import type { Features, Labels } from '@jaamd/core/client'
import type { PluggableList } from 'unified'
import { unifiedPlugins as coreUnifiedPlugins } from '@jaamd/core/unified'
import rehypeSlug from 'rehype-slug'

export interface PluginOptions {
    /** Features to turn off. All on by default. */
    features?: Features | undefined
    /** Text JAAMD writes into the page. English by default. */
    labels?: Partial<Labels> | undefined
}

/** JAAMD's plugins for a unified processor, heading ids and image buttons included. */
export function unifiedPlugins(options: PluginOptions = {}): {
    remarkPlugins: PluggableList
    rehypePlugins: PluggableList
} {
    return coreUnifiedPlugins({ ...options, headingIds: rehypeSlug, wrapImages: true })
}
