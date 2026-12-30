import type { Root, RootContent } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { codeTabsBlocks, codeTabsIds } from '../render.ts'

/**
 * Tabbed code blocks: a `:::code-tabs` container wrapping fenced blocks. The
 * label written first in a block's meta names its tab, falling back to the
 * language, then "Tab N"; annotations after it stay on the block.
 *
 * Requires remark-directive to run before this plugin.
 */
export const remarkCodeTabs: Plugin<[], Root> = () => {
    return (tree, file) => {
        const nextId = codeTabsIds(String(file.value))

        visit(tree, 'containerDirective', (node, index, parent) => {
            if (node.name !== 'code-tabs' || index === undefined || !parent) {
                return
            }

            const blocks = codeTabsBlocks(node, nextId)
            if (!blocks) {
                return
            }
            ;(parent.children as RootContent[]).splice(index, 1, ...blocks)
            return index + blocks.length
        })
    }
}
