/** rehype plugins for the unified processor. */

import type { Element, ElementContent, Root } from 'hast'
import type { Plugin } from 'unified'
import { SKIP, visit } from 'unist-util-visit'
import { CLASS, DEFAULT_LABELS, labelled } from '../markup.ts'
import { headingLinkElement } from '../render.ts'

/** Wraps tables in a scroll container. */
export const rehypeTableWrapper: Plugin<[], Root> = function rehypeJaamdTableWrapper() {
    return (tree) => {
        visit(tree, 'element', (node, index, parent) => {
            if (node.tagName !== 'table' || index === undefined || !parent) {
                return
            }

            const wrapper: Element = {
                type: 'element',
                tagName: 'div',
                properties: { className: [CLASS.tableWrapper] },
                children: [node],
            }
            parent.children[index] = wrapper
            return index + 1
        })
    }
}

/** The image an element is, or holds as a <picture>. */
function imageOf(node: Element): Element | undefined {
    if (node.tagName === 'img') {
        return node
    }
    if (node.tagName !== 'picture') {
        return undefined
    }
    return node.children.find((child): child is Element => {
        return child.type === 'element' && child.tagName === 'img'
    })
}

export interface RehypeLightboxOptions {
    /** Name of the button, followed by the image's alt text. */
    label?: string
}

/**
 * Wraps each image in the button that opens the lightbox, for markup the client
 * script may not move: a framework's own. The script makes the button work.
 */
export const rehypeLightbox: Plugin<[RehypeLightboxOptions?], Root> = function rehypeJaamdLightbox(options = {}) {
    const label = options.label ?? DEFAULT_LABELS.lightboxOpen

    return (tree) => {
        visit(tree, 'element', (node, index, parent) => {
            // A click on a linked image must follow the link.
            if (node.tagName === 'a' || node.tagName === 'button') {
                return SKIP
            }

            const image = imageOf(node)
            if (!image || index === undefined || !parent) {
                return
            }
            if (!('dataNoLightbox' in image.properties)) {
                parent.children[index] = {
                    type: 'element',
                    tagName: 'button',
                    properties: {
                        type: 'button',
                        className: [CLASS.lightboxTrigger],
                        ariaLabel: labelled(label, String(image.properties.alt ?? '')),
                    },
                    children: [node],
                }
            }
            return SKIP
        })
    }
}

/** Text of a heading: text nodes, raw HTML tags left out. */
function textOf(node: ElementContent): string {
    if (node.type === 'text') {
        return node.value
    }
    return 'children' in node ? node.children.map(textOf).join('') : ''
}

function hasExpression(node: ElementContent): boolean {
    if ((node.type as string) === 'mdxTextExpression') {
        return true
    }
    return 'children' in node && node.children.some(hasExpression)
}

export interface RehypeHeadingLinksOptions {
    /** Prefix of the anchor's name: "Link to section: Setup". */
    label?: string
}

/**
 * Appends the anchor to headings that have an id. Run the plugin that assigns
 * the ids before this one.
 */
export const rehypeHeadingLinks: Plugin<[RehypeHeadingLinksOptions?], Root> = function rehypeJaamdHeadingLinks(
    options = {},
) {
    const label = options.label ?? DEFAULT_LABELS.headingLink

    return (tree) => {
        visit(tree, 'element', (node) => {
            if (!/^h[1-6]$/.test(node.tagName)) {
                return
            }
            const id = node.properties.id
            // An MDX expression has no text yet: left to the client. No id, no target.
            if (typeof id !== 'string' || id === '' || hasExpression(node)) {
                return
            }

            node.children.push(headingLinkElement(id, textOf(node), label))
        })
    }
}
