import type { DocsPage, DocsSource } from '../../../src/content/docs/model/pages.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { partUrls } from '../../../src/content/urls.ts'
import { DOCS_ROOT, pagesOf, sectionRoot, source } from './sources.ts'

/** The files of `sources` in reading order. */
const orderOf = (sources: DocsSource[]) => {
    return pagesOf(sources).map(({ entry }) => {
        return entry.id.replace('.md', '')
    })
}

/** One field of each page. */
const each = <Key extends keyof DocsPage>(pages: DocsPage[], key: Key): DocsPage[Key][] => {
    return pages.map((page) => {
        return page[key]
    })
}

// ── Reading order ────────────────────────────────────────────────────────────

test('chapters sort by their number, pages by their own within one', () => {
    const sources = ['02-guides/02-second', '01-intro', '02-guides/01-first', '03-reference/01-api'].map((path) => {
        return source(path)
    })
    assert.deepEqual(orderOf(sources), ['01-intro', '02-guides/01-first', '02-guides/02-second', '03-reference/01-api'])
})

test('a page outside the chapters sits among them by its number', () => {
    const sources = [source('03-later'), source('02-guides/01-first'), source('01-first')]
    assert.deepEqual(orderOf(sources), ['01-first', '02-guides/01-first', '03-later'])
})

test("frontmatter order replaces a file's number, inside its chapter", () => {
    const first = { data: { order: 0 } }
    assert.equal(orderOf([source('01-intro'), source('02-welcome', first)])[0], '02-welcome')

    const chaptered = [source('01-intro'), source('02-guides/01-b'), source('02-guides/05-a', first), source('03-end')]
    assert.deepEqual(orderOf(chaptered), ['01-intro', '02-guides/05-a', '02-guides/01-b', '03-end'])
})

test('a chapter without a number keeps its pages together, where its first one is', () => {
    const sources = [source('guides/01-a'), source('api/02-c'), source('guides/03-b'), source('04-end')]
    assert.deepEqual(orderOf(sources), ['guides/01-a', 'guides/03-b', 'api/02-c', '04-end'])
})

test('ties fall to the path, whatever order the files are read in', () => {
    const sources = [source('beta'), source('alpha'), source('guides/b'), source('api/a'), source('gamma')]
    assert.deepEqual(orderOf(sources.toReversed()), orderOf(sources))
})

// ── Addresses ────────────────────────────────────────────────────────────────

test('the first page is at the address of the docs, and its own name redirects there', () => {
    const urls = partUrls({ base: '/docs', defaultLocale: 'en', trailingSlash: true }, '/repo/')
    const [first, second] = pagesOf([source('01-intro'), source('02-guides/01-setup')], { urls })

    assert.equal(first?.path, '')
    assert.equal(first?.href, '/repo/docs/')
    assert.deepEqual(first?.aliases, ['intro'])
    assert.equal(first?.markdownHref, '/repo/docs/intro.md')

    assert.equal(second?.path, 'guides/setup')
    assert.equal(second?.href, '/repo/docs/guides/setup/')
    assert.deepEqual(second?.aliases, [])
})

test('the pages of another language are below its code', () => {
    const urls = partUrls({ base: '/docs', defaultLocale: 'en', trailingSlash: false }, '/', 'it')
    const pages = pagesOf([source('01-introduzione', { locale: 'it' }), source('02-guida', { locale: 'it' })], { urls })

    assert.deepEqual(each(pages, 'href'), ['/docs/it', '/docs/it/guida'])
    assert.deepEqual(each(pages, 'path'), ['it', 'it/guida'])
    assert.deepEqual(pages[0]?.aliases, ['it/introduzione'])
})

test('a page is edited in its own file, capitals and all', () => {
    const root = { ...DOCS_ROOT, editBase: 'https://github.com/o/r/edit/main/docs/' }
    const file = source('01-images--videos', { root })
    file.entry.id = '01-Images & Videos.md'

    const [page] = pagesOf([file], { roots: [root] })
    assert.equal(page?.editHref, 'https://github.com/o/r/edit/main/docs/01-Images & Videos.md')
})

// ── Sections ─────────────────────────────────────────────────────────────────

const GUIDE = sectionRoot('guide', 'The Guide')
const API = sectionRoot('api', 'API')

test('sections follow the order of the config, and the first page of each has its address', () => {
    const sources = [
        source('01-client', { root: API }),
        source('02-setup/01-install', { root: GUIDE }),
        source('02-server', { root: API }),
        source('01-intro', { root: GUIDE }),
    ]
    const pages = pagesOf(sources, { roots: [GUIDE, API] })

    assert.deepEqual(each(pages, 'path'), ['', 'guide/setup/install', 'api', 'api/server'])
    assert.deepEqual(each(pages, 'aliases'), [['guide/intro', 'guide'], [], ['api/client'], []])
})

test('a page outside the sections opens the docs, and every section keeps its address', () => {
    const sources = [source('01-intro', { root: GUIDE }), source('01-welcome'), source('01-client', { root: API })]
    const pages = pagesOf(sources, { roots: [DOCS_ROOT, GUIDE, API] })

    assert.deepEqual(each(pages, 'path'), ['', 'guide', 'api'])
    assert.deepEqual(each(pages, 'aliases'), [['welcome'], ['guide/intro'], ['api/client']])
})

test('the breadcrumbs of a page are its section, which leads to its first page, and its chapter', () => {
    const sources = [
        source('01-intro', { root: GUIDE }),
        source('02-setup/01-install', { root: GUIDE }),
        source('01-client', { root: API }),
    ]
    assert.deepEqual(each(pagesOf(sources, { roots: [GUIDE, API] }), 'breadcrumbs'), [
        [{ label: 'The Guide', href: '/' }],
        [
            { label: 'The Guide', href: '/' },
            { label: 'Setup', href: null },
        ],
        [{ label: 'API', href: '/api' }],
    ])
})

// ── What a page says of itself ───────────────────────────────────────────────

test('the title is the frontmatter, else the h1, else the name of the file', () => {
    const html = '<h1 id="from-the-body">From the <code>body</code></h1>'
    const pages = pagesOf([
        source('01-a', { data: { title: 'Explicit' }, html }),
        source('02-b', { html }),
        source('03-getting-started'),
        source('04-logo', { html: '<h1 id=""><img src="/logo.svg"></h1>' }),
    ])
    assert.deepEqual(each(pages, 'title'), ['Explicit', 'From the body', 'Getting Started', 'Logo'])
})

test('a label replaces the title in navigation alone', () => {
    const [page] = pagesOf([source('01-a', { data: { title: 'A Very Long Page Title', label: 'Short' } })])
    assert.equal(page?.title, 'A Very Long Page Title')
    assert.equal(page?.label, 'Short')
})

test('the clean slug pairs translations until a key says otherwise', () => {
    const pages = pagesOf([
        source('02-guides/01-setup'),
        source('02-guides/02-installazione', { data: { translationKey: 'install' } }),
    ])
    assert.deepEqual(each(pages, 'translationKey'), ['guides/setup', 'install'])
})
