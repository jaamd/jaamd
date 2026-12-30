import type { Root } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { DEFAULT_LABELS } from '../markup.ts'
import { tocBlock } from '../render.ts'

export interface RemarkTocOptions {
    /** Name of a landmark written without a title. */
    label?: string
}

/**
 * Declared table of contents: a `:::toc` container wrapped in a landmark. The
 * list is the author's, nothing is generated. The optional directive label
 * becomes the title.
 *
 *     :::toc[On this page]
 *     - [Setup](#setup)
 *     :::
 *
 * Requires remark-directive to run before this plugin.
 */
export const remarkToc: Plugin<[RemarkTocOptions?], Root> = (options = {}) => {
    const fallback = options.label ?? DEFAULT_LABELS.toc

    return (tree) => {
        visit(tree, 'containerDirective', (node, index, parent) => {
            const toc = node.name === 'toc' ? tocBlock(node, fallback) : null
            if (!toc || index === undefined || !parent) {
                return
            }
            parent.children[index] = toc
            return index + 1
        })
    }
}
