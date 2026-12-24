import type { Code, Root, RootContent } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { codeTabsGroupId, codeTabsNode, groupCodeTabs } from '../render.ts'

/**
 * Tabbed code blocks: a `:::code-tabs` container wrapping fenced blocks. The
 * label written first in a block's meta names its tab, falling back to the
 * language, then "Tab N"; annotations after it stay on the block.
 *
 * Requires remark-directive to run before this plugin.
 */
export const remarkCodeTabs: Plugin<[], Root> = function remarkJaamdCodeTabs() {
    return (tree, file) => {
        const source = String(file.value)
        // Position of the group in the document, hashed into its id.
        let groupIndex = 0

        visit(tree, 'containerDirective', (node, index, parent) => {
            if (node.name !== 'code-tabs' || index === undefined || !parent) {
                return
            }

            const { leading, tabs } = groupCodeTabs(node.children, (child): child is Code => {
                return child.type === 'code'
            })
            if (tabs.length === 0) {
                return
            }

            const group = codeTabsNode(codeTabsGroupId(source, groupIndex++), tabs)
            const replacement: RootContent[] = [...leading, group]

            ;(parent.children as RootContent[]).splice(index, 1, ...replacement)
            return index + replacement.length
        })
    }
}
