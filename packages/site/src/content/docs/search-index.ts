import type { SearchEntry, SearchIndex, SearchPage } from '../search.ts'
import type { DocsSection } from './config.ts'
import type { DocsPage } from './model/pages.ts'
import { pageChunks } from '../rendered.ts'
import { SEARCH_INDEX_VERSION } from '../search.ts'
import { slugToTitle } from './model/ids.ts'

function searchPage(page: DocsPage): SearchPage {
    const { keywords } = page.entry.data
    return {
        title: page.title,
        href: page.href,
        markdown: page.markdownHref,
        ...(page.section ? { section: page.section } : {}),
        ...(page.chapter ? { chapter: slugToTitle(page.chapter) } : {}),
        ...(keywords.length > 0 ? { keywords } : {}),
    }
}

/** One entry per h2 and h3 of `page`, plus one for the text before them. */
function searchEntries(page: DocsPage): SearchEntry[] {
    return pageChunks(page.entry.rendered)
        .filter(({ heading, text, code }) => {
            return heading || text || code
        })
        .map(({ heading, text, code }) => {
            return {
                page: page.index,
                ...(heading ? { heading: heading.text, anchor: heading.slug } : {}),
                text,
                ...(code ? { code } : {}),
            }
        })
}

/** The index of `pages`, one language's in reading order, with the sections they are in. */
export function buildSearchIndex(pages: DocsPage[], sections: DocsSection[]): SearchIndex {
    return {
        version: SEARCH_INDEX_VERSION,
        sections: sections.filter(({ key }) => {
            return pages.some((page) => {
                return page.section === key
            })
        }),
        pages: pages.map(searchPage),
        entries: pages.flatMap(searchEntries),
    }
}
