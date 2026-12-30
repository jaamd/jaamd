import type { UnifiedOptions } from '@jaamd/core/unified'
import type { PluggableList } from 'unified'
import { unifiedPlugins as coreUnifiedPlugins } from '@jaamd/core/unified'
import rehypeSlug from 'rehype-slug'

/** JAAMD's plugins for a unified processor, heading ids and image buttons included. */
export function unifiedPlugins(options: Omit<UnifiedOptions, 'headingIds' | 'wrapImages'> = {}): {
    remarkPlugins: PluggableList
    rehypePlugins: PluggableList
} {
    return coreUnifiedPlugins({ ...options, headingIds: rehypeSlug, wrapImages: true })
}
