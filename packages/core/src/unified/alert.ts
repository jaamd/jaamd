import type { Root } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { alertParts } from '../render.ts'

/** GitHub-style `> [!NOTE]` alerts. */
export const remarkAlert: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'blockquote', (node) => {
            Object.assign(node, alertParts(node))
        })
    }
}
