import type { Root } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { asideBlock } from '../render.ts'

/**
 * Starlight's asides: `:::note`, `:::tip`, `:::caution` and `:::danger`, each
 * with an optional title.
 *
 *     :::tip[Did you know?]
 *     Text.
 *     :::
 *
 * Requires remark-directive to run before this plugin. Runs after the project's
 * plugins, which can claim these names for themselves.
 */
export const remarkAside: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'containerDirective', (node, index, parent) => {
            const aside = asideBlock(node)
            if (!aside || index === undefined || !parent) {
                return
            }
            parent.children[index] = aside
            // Visited next: an aside can hold another.
            return index
        })
    }
}
