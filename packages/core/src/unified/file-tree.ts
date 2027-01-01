import type { Root, RootContent } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { fileTreeBlocks } from '../render.ts'

/**
 * File trees: a `:::file-tree` container around a nested list. A name ending in
 * `/`, or with entries of its own, is a folder; what follows a name is a comment.
 *
 *     :::file-tree
 *     - src/
 *       - **index.ts** the entry point
 *       - …
 *     :::
 *
 * Requires remark-directive to run before this plugin. Runs after the project's
 * plugins, which can claim the name for themselves.
 */
export const remarkFileTree: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'containerDirective', (node, index, parent) => {
            const blocks = fileTreeBlocks(node)
            if (!blocks || index === undefined || !parent) {
                return
            }
            ;(parent.children as RootContent[]).splice(index, 1, ...blocks)
            return index + blocks.length
        })
    }
}
