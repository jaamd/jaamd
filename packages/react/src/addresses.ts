import type { Element, ElementContent, Root } from 'hast'
import type { Plugin } from 'unified'
import { CONTINUE, visit } from 'unist-util-visit'

/** Those GitHub keeps, and phone numbers. */
const SAFE_SCHEMES = new Set(['http', 'https', 'irc', 'ircs', 'mailto', 'tel', 'xmpp'])

/** Whether an address leads somewhere, rather than run code. What comes before a
 *  colon is its scheme, unless a path, a query or a fragment started first. */
function isSafe(address: string): boolean {
    const scheme = /^([^/?#:]*):/.exec(address)?.[1]
    return scheme === undefined || SAFE_SCHEMES.has(scheme.toLowerCase())
}

/** What an element with an unsafe address leaves in its place, null for any other. */
function leftover({ tagName, properties, children }: Element): ElementContent[] | null {
    if (tagName === 'a') {
        return isSafe(String(properties.href ?? '')) ? null : children
    }
    if (tagName !== 'img') {
        return null
    }

    const address = String(properties.src ?? '')
    // An image runs no script, not even an SVG.
    if (isSafe(address) || /^data:image\//i.test(address)) {
        return null
    }
    return [{ type: 'text', value: String(properties.alt ?? '') }]
}

/**
 * Replaces the links and the images whose address could run code with their
 * text. The address alone would not do: a link component can fail without one.
 */
export const rehypeSafeAddresses: Plugin<[], Root> = () => {
    return (tree) => {
        visit(tree, 'element', (node, index, parent) => {
            const replacement = leftover(node)
            if (!replacement || !parent || index === undefined) {
                return CONTINUE
            }

            parent.children.splice(index, 1, ...replacement)
            return index
        })
    }
}
