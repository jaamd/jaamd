import type { Root, RootContent } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { stepsBlocks } from '../render.ts'

/**
 * Steps: a `:::steps` container around a numbered list, drawn as a sequence.
 *
 *     :::steps
 *     1. Install the package.
 *     2. Add the integration.
 *     :::
 *
 * Requires remark-directive to run before this plugin. Runs after the project's
 * plugins, which can claim the name for themselves.
 */
export const remarkSteps: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'containerDirective', (node, index, parent) => {
            const blocks = stepsBlocks(node)
            if (!blocks || index === undefined || !parent) {
                return
            }
            ;(parent.children as RootContent[]).splice(index, 1, ...blocks)
            // Visited next: a step can hold steps of its own.
            return index
        })
    }
}
