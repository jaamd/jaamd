/**
 * GitHub-style blockquote alerts. Inlined from remark-github-blockquote-alert
 * (MIT) to keep it out of consumer dependencies.
 * https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts
 */

import type { Root } from 'mdast'
import type { Plugin } from 'unified'
import { visit } from 'unist-util-visit'
import { alertData, alertTitle, readAlertMarker } from '../render.ts'

export const remarkAlert: Plugin<[], Root> = function remarkJaamdAlert() {
    return (tree) => {
        visit(tree, 'blockquote', (node) => {
            const paragraph = node.children[0]
            if (paragraph?.type !== 'paragraph') {
                return
            }

            const found = readAlertMarker(paragraph.children)
            if (!found) {
                return
            }

            if (found.emptiesParagraph) {
                node.children.shift()
            } else if (found.rest === null) {
                paragraph.children.splice(0, found.dropsBreak ? 2 : 1)
            } else {
                paragraph.children[0] = { type: 'text', value: found.rest }
            }

            node.data = alertData(found.type)
            node.children.unshift(alertTitle(found.type))
        })
    }
}
