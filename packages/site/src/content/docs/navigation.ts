import type { DocsSection } from './config.ts'
import type { DocsPage } from './model/pages.ts'
import { slugToTitle } from './model/ids.ts'

/** A page in the navigation. */
export interface DocsNavItem {
    title: string
    href: string
    /** Whether it is the page being read. */
    isActive: boolean
}

/** A page, or a chapter and its pages. */
export type DocsNavEntry =
    | { type: 'page'; item: DocsNavItem }
    | { type: 'chapter'; chapter: string; label: string; items: DocsNavItem[] }

/** A top-level entry. With sections, the pages outside them come first, then
 *  every section and its entries. */
export type DocsNavGroup = DocsNavEntry | { type: 'section'; section: string; label: string; entries: DocsNavEntry[] }

/** `pages` as entries: those of a chapter, one after the other, make one. */
function groupByChapter(pages: DocsPage[], current: DocsPage | null): DocsNavEntry[] {
    const entries: DocsNavEntry[] = []

    for (const page of pages) {
        const item = { title: page.label, href: page.href, isActive: page.href === current?.href }
        const last = entries.at(-1)

        if (page.chapter === undefined) {
            entries.push({ type: 'page', item })
        } else if (last?.type === 'chapter' && last.chapter === page.chapter) {
            last.items.push(item)
        } else {
            entries.push({ type: 'chapter', chapter: page.chapter, label: slugToTitle(page.chapter), items: [item] })
        }
    }

    return entries
}

/** The navigation of `pages`, one language's in reading order, with `current` marked active. */
export function buildNavigation(
    pages: DocsPage[],
    sections: DocsSection[],
    current: DocsPage | null = null,
): DocsNavGroup[] {
    const outside = pages.filter((page) => {
        return page.section === undefined
    })
    const groups: DocsNavGroup[] = groupByChapter(outside, current)

    for (const { key, label } of sections) {
        const own = pages.filter((page) => {
            return page.section === key
        })
        if (own.length > 0) {
            groups.push({ type: 'section', section: key, label, entries: groupByChapter(own, current) })
        }
    }

    return groups
}

/** Whether the page being read is in `group`: the group a folding sidebar opens. */
export function holdsCurrentPage(group: DocsNavGroup): boolean {
    const entries = group.type === 'section' ? group.entries : [group]

    return entries.some((entry) => {
        const items = entry.type === 'page' ? [entry.item] : entry.items
        return items.some((item) => {
            return item.isActive
        })
    })
}
