import type { DocsTree } from './model/tree.ts'
import type { DocsNavItem } from './types.ts'

/** A page, or a chapter and its pages. */
export type DocsNavEntry =
    | { type: 'page'; item: DocsNavItem }
    | { type: 'chapter'; chapter: string; items: DocsNavItem[] }

/** A top-level entry. With sections, the pages outside them come first, then
 *  every section and its entries. */
export type DocsNavGroup = DocsNavEntry | { type: 'section'; section: string; label: string; entries: DocsNavEntry[] }

export interface DocsNavigation {
    /** The whole tree, in reading order. */
    groups: DocsNavGroup[]
    previousPage: DocsNavItem | null
    nextPage: DocsNavItem | null
}

/** The pages of an entry: the page itself, or a chapter's pages. */
function entryItems(entry: DocsNavEntry): DocsNavItem[] {
    return entry.type === 'page' ? [entry.item] : entry.items
}

/** Whether the page being read is in `group`: the group a folding sidebar opens. */
export function holdsCurrentPage(group: DocsNavGroup): boolean {
    const entries = group.type === 'section' ? group.entries : [group]

    return entries.some((entry) => {
        return entryItems(entry).some((item) => {
            return item.isActive
        })
    })
}

/** Each chapter sits where its first page does. */
function groupByChapter(items: DocsNavItem[]): DocsNavEntry[] {
    const chapters = new Map<string, DocsNavItem[]>()
    const groups: DocsNavEntry[] = []

    for (const item of items) {
        if (!item.chapter) {
            groups.push({ type: 'page', item })
            continue
        }

        let pages = chapters.get(item.chapter)
        if (!pages) {
            pages = []
            chapters.set(item.chapter, pages)
            groups.push({ type: 'chapter', chapter: item.chapter, items: pages })
        }
        pages.push(item)
    }

    return groups
}

/** Each section with pages, under its label, in the order of `sections`. */
function groupBySection(items: DocsNavItem[], sections: { key: string; label: string }[]): DocsNavGroup[] {
    return sections.flatMap(({ key, label }) => {
        const own = items.filter((item) => {
            return item.section === key
        })
        return own.length > 0 ? [{ type: 'section' as const, section: key, label, entries: groupByChapter(own) }] : []
    })
}

/** The navigation seen from one page of `tree`: every group, the page marked
 *  active, and its neighbours; from no page, the groups alone. */
export function buildDocsNavigation(
    tree: DocsTree,
    currentId: string | null,
    sections: { key: string; label: string }[] = [],
): DocsNavigation {
    const position = currentId === null ? -1 : (tree.byId.get(currentId)?.index ?? -1)
    const items = tree.pages.map((page): DocsNavItem => {
        return {
            title: page.label,
            section: page.section,
            chapter: page.chapter,
            href: page.href,
            isActive: page.index === position,
        }
    })

    return {
        groups:
            sections.length > 0
                ? [
                      ...groupByChapter(
                          items.filter((item) => {
                              return !item.section
                          }),
                      ),
                      ...groupBySection(items, sections),
                  ]
                : groupByChapter(items),
        previousPage: position > 0 ? (items[position - 1] ?? null) : null,
        nextPage: position >= 0 ? (items[position + 1] ?? null) : null,
    }
}
