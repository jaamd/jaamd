import { CLASS } from '../../markup.ts'

/** What stops watching each nav: a new run replaces the previous one. */
const watched = new WeakMap<HTMLElement, () => void>()

/** The element a hash names. It is percent-encoded; a malformed escape is used verbatim. */
function elementOf(hash: string): Element | null {
    const id = hash.slice(1)
    // Firefox logs a warning for an empty id.
    if (id === '') {
        return null
    }

    try {
        return document.getElementById(decodeURIComponent(id))
    } catch {
        return document.getElementById(id)
    }
}

/** The nav's links, by the heading of this page each one leads to. */
function linksByHeading(nav: HTMLElement): Map<Element, HTMLAnchorElement> {
    const links = new Map<Element, HTMLAnchorElement>()
    const page = document.location

    nav.querySelectorAll<HTMLAnchorElement>('a[href*="#"]').forEach((link) => {
        // A heading of another page can share an id with one of this page.
        if (link.origin !== page.origin || link.pathname !== page.pathname) {
            return
        }

        // A hand-written anchor can be wrong: the link just never lights up.
        const heading = elementOf(link.hash)
        if (heading) {
            links.set(heading, link)
        }
    })

    return links
}

/** How far from the top an anchored heading comes to rest, in px: its own
 *  scroll margin plus the scroll padding of the page. */
function restingTop(heading: Element): number {
    const margin = Number.parseFloat(getComputedStyle(heading).scrollMarginTop)
    const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
    return Math.floor((margin || 0) + (padding || 0))
}

/** The heading the address names, where the end of the page keeps it from
 *  coming to rest: the ones above it would be lit in its place. */
function targetAtEnd(headings: Element[]): Element | undefined {
    const { scrollHeight } = document.documentElement
    if (Math.ceil(window.scrollY + window.innerHeight) < scrollHeight) {
        return undefined
    }

    const target = elementOf(document.location.hash)
    return headings.find((heading) => {
        return heading === target && heading.getBoundingClientRect().top >= 0
    })
}

/** Calls `onChange` with the heading of the section in view, as the page
 *  scrolls. Returns what stops it. */
function watchHeadings(
    headings: Element[],
    rest: number,
    onChange: (current: Element | undefined) => void,
): () => void {
    const inBand = new Set<Element>()

    const update = () => {
        // The topmost heading in the band, else the one whose text fills it.
        const topmost = headings.find((heading) => {
            return inBand.has(heading)
        })
        const above = headings.findLast((heading) => {
            return heading.getBoundingClientRect().top < rest
        })
        onChange(targetAtEnd(headings) ?? topmost ?? above)
    }

    const observer = new IntersectionObserver(
        (entries) => {
            for (const { target, isIntersecting } of entries) {
                if (isIntersecting) {
                    inBand.add(target)
                } else {
                    inBand.delete(target)
                }
            }
            update()
        },
        // The band goes from where an anchored heading rests down to 30% of the view.
        { rootMargin: `-${rest}px 0px -70% 0px` },
    )
    for (const heading of headings) {
        observer.observe(heading)
    }

    // At the end of the page, the address changes with no heading crossing the band.
    document.addEventListener('scrollend', update)
    window.addEventListener('popstate', update)

    return () => {
        observer.disconnect()
        document.removeEventListener('scrollend', update)
        window.removeEventListener('popstate', update)
    }
}

export interface TocOptions {
    /** The navs to watch, inside `root`: JAAMD's `:::toc` by default. */
    selector?: string
}

/** Marks the entry whose section is in view, in every nav that `selector`
 *  matches. The links stay plain anchors. Returns what stops the watching. */
export function initToc(root: ParentNode, options: TocOptions = {}): () => void {
    const { selector = `.${CLASS.toc}` } = options
    // Only these are stopped by the returned function: a later run's are its own.
    const started: (() => void)[] = []

    for (const nav of root.querySelectorAll<HTMLElement>(selector)) {
        watched.get(nav)?.()

        const links = linksByHeading(nav)
        const headings = [...links.keys()]
        const first = headings[0]
        // No link found its heading: nothing to light up.
        if (first === undefined) {
            continue
        }

        const stop = watchHeadings(headings, restingTop(first), (current) => {
            links.forEach((link, heading) => {
                if (heading === current) {
                    link.setAttribute('aria-current', 'location')
                } else {
                    link.removeAttribute('aria-current')
                }
            })
        })
        watched.set(nav, stop)
        started.push(stop)
    }

    return () => {
        for (const stop of started) {
            stop()
        }
    }
}
