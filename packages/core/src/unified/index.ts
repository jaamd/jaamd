/** remark and rehype plugins for the unified processor. */

import type { Pluggable, PluggableList } from 'unified'
import remarkDirective from 'remark-directive'
import { resolveFeatures, type CommonOptions } from '../features.ts'
import { withLabels } from '../markup.ts'
import { remarkAlert } from './alert.ts'
import { remarkAside } from './aside.ts'
import { remarkCodeTabs } from './code-tabs.ts'
import { remarkDirectiveFallback } from './directive-fallback.ts'
import { remarkFileTree } from './file-tree.ts'
import { rehypeHeadingLinks, rehypeLightbox, rehypeTableWrapper } from './rehype.ts'
import { remarkSpoiler } from './spoiler.ts'
import { remarkSteps } from './steps.ts'
import { remarkToc } from './toc.ts'

export interface UnifiedOptions extends CommonOptions {
    /** The plugin that gives headings their ids, placed before the links that
     *  read them. Without one, only headings that already have an id get a link. */
    headingIds?: Pluggable | undefined
    /** Wrap images in the lightbox's buttons, for a page whose client script
     *  runs with `wrap: false`. Off by default: the script wraps them. */
    wrapImages?: boolean | undefined
    /** The project's own remark plugins, placed ahead of the asides, the steps and the file trees. */
    remarkPlugins?: PluggableList | undefined
    /** Render the directives no plugin claims. Off where another tool does.
     *  @default true */
    directiveFallback?: boolean | undefined
}

/** JAAMD's plugins for a unified processor, in the order they have to run. */
export function unifiedPlugins(options: UnifiedOptions = {}): {
    remarkPlugins: PluggableList
    rehypePlugins: PluggableList
} {
    const on = resolveFeatures(options.features)
    const labels = withLabels(options.labels)

    return {
        remarkPlugins: [
            ...(on.alerts ? [remarkAlert] : []),
            // Before the plugins that read its nodes.
            ...(on.directives ? [remarkDirective] : []),
            ...(on.codeTabs ? [remarkCodeTabs] : []),
            ...(on.toc ? [[remarkToc, { label: labels.toc }] satisfies Pluggable] : []),
            ...(on.spoilers ? [remarkSpoiler] : []),
            ...(options.remarkPlugins ?? []),
            ...(on.asides ? [remarkAside] : []),
            ...(on.steps ? [remarkSteps] : []),
            ...(on.fileTree ? [remarkFileTree] : []),
            ...(on.directives && options.directiveFallback !== false ? [remarkDirectiveFallback] : []),
        ],
        rehypePlugins: [
            ...(on.tables ? [rehypeTableWrapper] : []),
            ...(on.headingLinks
                ? [
                      ...(options.headingIds ? [options.headingIds] : []),
                      [rehypeHeadingLinks, { label: labels.headingLink }] satisfies Pluggable,
                  ]
                : []),
            ...(on.lightbox && options.wrapImages
                ? [[rehypeLightbox, { label: labels.lightboxOpen }] satisfies Pluggable]
                : []),
        ],
    }
}

export {
    remarkAlert,
    remarkAside,
    remarkCodeTabs,
    remarkDirective,
    remarkDirectiveFallback,
    remarkFileTree,
    remarkSpoiler,
    remarkSteps,
    remarkToc,
    rehypeHeadingLinks,
    rehypeLightbox,
    rehypeTableWrapper,
}
export type { RehypeHeadingLinksOptions, RehypeLightboxOptions } from './rehype.ts'
export type { RemarkTocOptions } from './toc.ts'
export type { Feature, Features } from '../features.ts'
export type { Labels } from '../markup.ts'
