import type { DocsPage } from '../../../src/content/docs/model/pages.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildNavigation, holdsCurrentPage, type DocsNavGroup } from '../../../src/content/docs/navigation.ts'
import { DOCS_ROOT, pagesOf, sectionRoot, source } from './sources.ts'

const GUIDE = sectionRoot('guide', 'Guide')
const API = sectionRoot('api', 'API')
const SECTIONS = [
    { key: 'guide', label: 'Guide' },
    { key: 'api', label: 'API' },
]

/** A page as its href, a chapter or a section as its name and what is in it. */
const outline = (group: DocsNavGroup): unknown => {
    if (group.type === 'page') {
        return group.item.href
    }

    const inside =
        group.type === 'section'
            ? group.entries.map(outline)
            : group.items.map((item) => {
                  return item.href
              })
    return [group.label, inside]
}

/** Whether each group is the one a folding sidebar opens on `current`. */
const holding = (pages: DocsPage[], current: number, sections = SECTIONS) => {
    return buildNavigation(pages, sections, pages[current]).map(holdsCurrentPage)
}

test('pages and chapters follow one another in reading order', () => {
    const paths = ['01-intro', '02-guides/01-setup', '02-guides/02-deep', '03-changelog']
    const pages = pagesOf(
        paths.map((path) => {
            return source(path)
        }),
    )
    assert.deepEqual(buildNavigation(pages, []).map(outline), [
        '/',
        ['Guides', ['/guides/setup', '/guides/deep']],
        '/changelog',
    ])
})

test('with sections, the pages outside them come first, and one without pages is left out', () => {
    const sources = [
        source('01-welcome'),
        source('01-intro', { root: GUIDE }),
        source('02-setup/01-install', { root: GUIDE }),
    ]
    const pages = pagesOf(sources, { roots: [DOCS_ROOT, GUIDE, API] })
    assert.deepEqual(buildNavigation(pages, SECTIONS).map(outline), [
        '/',
        ['Guide', ['/guide', ['Setup', ['/guide/setup/install']]]],
    ])
})

test('the page being read is active, alone', () => {
    const pages = pagesOf([source('01-intro'), source('02-guide'), source('03-api')])
    const active = buildNavigation(pages, [], pages[1]).map((group) => {
        return group.type === 'page' && group.item.isActive
    })
    assert.deepEqual(active, [false, true, false])
})

test('the group that holds the page being read is its section, its chapter or the page itself', () => {
    const sources = [
        source('01-welcome'),
        source('02-setup/01-install', { root: GUIDE }),
        source('01-client', { root: API }),
    ]
    const pages = pagesOf(sources, { roots: [DOCS_ROOT, GUIDE, API] })
    assert.deepEqual(holding(pages, 0), [true, false, false])
    assert.deepEqual(holding(pages, 1), [false, true, false])

    const chapters = pagesOf([source('01-welcome'), source('02-setup/01-install'), source('03-api/01-client')])
    assert.deepEqual(holding(chapters, 2, []), [false, false, true])
})
