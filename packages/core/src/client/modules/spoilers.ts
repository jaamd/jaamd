import type { Labels } from '../../markup.ts'
import { CLASS } from '../../markup.ts'

/** A spoiler still to open: `reveal` takes the attribute away. */
const HIDDEN = `.${CLASS.spoiler}[aria-expanded='false']`

/** Gives a hidden spoiler button semantics, so it is reachable without a mouse.
 *  The attributes an author wrote stay. */
export function initSpoilers(root: ParentNode, labels: Labels): void {
    const semantics = {
        tabindex: '0',
        role: 'button',
        'aria-expanded': 'false',
        'aria-label': labels.spoiler,
    }

    root.querySelectorAll(`.${CLASS.spoiler}:not([data-revealed])`).forEach((el) => {
        for (const [name, value] of Object.entries(semantics)) {
            if (!el.hasAttribute(name)) {
                el.setAttribute(name, value)
            }
        }
    })
}

/**
 * Reveals for good, until the page reloads. The button semantics go: as a
 * button the content would be read as its label, and its links would sit
 * inside another control. Focus stays on it, out of the tab order.
 */
function reveal(el: Element): void {
    el.setAttribute('data-revealed', '')
    el.removeAttribute('role')
    el.removeAttribute('aria-label')
    el.removeAttribute('aria-expanded')
    el.setAttribute('tabindex', '-1')
}

export function onSpoilerClick(target: Element): void {
    const el = target.closest(HIDDEN)
    if (el) {
        reveal(el)
    }
}

export function onSpoilerKeydown(target: Element, e: KeyboardEvent): void {
    // The spoiler itself, not a focusable child.
    if ((e.key !== 'Enter' && e.key !== ' ') || !target.matches(HIDDEN)) {
        return
    }
    e.preventDefault() // Space would scroll the page
    reveal(target)
}
