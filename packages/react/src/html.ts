import type { Root } from 'hast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'

/** Shows as text the HTML that no plugin turned into elements. Comments were
 *  not meant to be read. */
export const rehypeHtmlAsText: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'raw', (node, index, parent) => {
            if (parent && index !== undefined) {
                parent.children[index] = { type: 'text', value: node.value.replace(/<!--[\s\S]*?-->/g, '') }
            }
        })
    }
}
