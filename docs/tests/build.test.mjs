import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { filesIn, openBuild, pngSize } from '../../tests/dist.mjs'
import { MARKDOWN_SOURCES, MOVED, RETIRED, movedTo } from '../worker.ts'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const site = openBuild(DIST)

/** The page at a path, or at the url of a link. */
const pageAt = (path) => {
    return `${path.replace(/^\/|\/$/g, '')}/index.html`.replace(/^\//, '')
}

/** Those of `paths` where no page was built. */
const withoutPage = (paths) => {
    return paths.filter((path) => {
        return !site.pages.includes(pageAt(path))
    })
}

/** The url of every Markdown file of a package: its section, then its clean path. */
const urlsOf = (section, name) => {
    const docs = fileURLToPath(new URL(`../../packages/${name}/docs`, import.meta.url))
    return filesIn(docs).map((file) => {
        const parts = file
            .replace(/\.md$/, '')
            .split('/')
            .map((part) => {
                // Astro lowercases a slug: `03-ogImage.md` is `ogimage`.
                return part.replace(/^\d+-/, '').toLowerCase()
            })
        return [section, ...parts].join('/')
    })
}

test('the docs open on the welcome page, and each section on its overview', () => {
    assert.match(site.read('index.html'), /<h1[^>]*>Welcome to JAAMD/)
    assert.match(site.read('index.html'), /<link rel="canonical" href="https:\/\/docs\.jaamd\.org\/">/)
    assert.match(site.read('jaamd/index.html'), /<h1[^>]*>Overview/)
})

// The old jaamd.org/docs/<path> urls redirect to docs.jaamd.org/<path>.
test('every page of every package has a url, so every old /docs url has a target', () => {
    assert.deepEqual(
        withoutPage([...urlsOf('jaamd', 'astro'), ...urlsOf('react', 'react'), ...urlsOf('site', 'site')]),
        [],
    )
})

test('a page title names its section, the opening page the site alone', () => {
    assert.match(site.read('index.html'), /<title>JAAMD Docs<\/title>/)
    assert.match(site.read('jaamd/index.html'), /<title>Overview · JAAMD \| JAAMD Docs<\/title>/)
})

test("each page has a card of the site's drawing", () => {
    assert.match(
        site.read('site/getting-started/installation/index.html'),
        /<meta property="og:image" content="https:\/\/docs\.jaamd\.org\/site\/getting-started\/installation\.png">/,
    )
    assert.deepEqual(pngSize(`${DIST}/site/getting-started/installation.png`), { width: 1200, height: 630 })
})

test('the Markdown of every opening page is built where the Worker looks for it', () => {
    const missing = Object.values(MARKDOWN_SOURCES).filter((source) => {
        return !site.files.includes(source.slice(1))
    })
    assert.deepEqual(missing, [])
})

// The pages JAAD and JAAB had in sections of their own: other sites link to them.
const PUBLISHED = {
    '/jaab/configuration': 'author blogdir editlink feed layout llms locales options perpage readingtime routebase',
    '/jaab/getting-started': 'installation posts',
    '/jaab/guides': 'feed languages layout',
    '/jaab': 'overview',
    '/jaad/configuration':
        'appearance astro author authors base collapsiblesidebar description docsdir editlink footer head homelink lang llms locales logo nav ogimage options readingtime routebase sections site social tailwind theme title ui',
    '/jaad/getting-started': 'deployment frontmatter installation pages',
    '/jaad/guides': 'advanced-layout custom-pages languages llms search styles',
    '/jaad': 'overview',
}

test('every page that moved redirects to a built one', () => {
    const published = Object.entries(PUBLISHED).flatMap(([parent, names]) => {
        return names.split(' ').map((name) => {
            return `${parent}/${name}`
        })
    })
    const targets = published.map((path) => {
        return movedTo(path) ?? `${path}, which does not redirect`
    })
    assert.deepEqual(withoutPage([...Object.values(MOVED), ...targets]), [])
})

// The Worker answers these paths with a redirect: a page built there would never be seen.
test('no page is built where the Worker redirects away', () => {
    const redirected = [...Object.keys(MOVED), ...RETIRED]
    assert.deepEqual(withoutPage(redirected), redirected)
})

test('every internal link points at a built page', () => {
    assert.deepEqual(site.brokenLinks(), [])
})

test('every anchor of a link, of the search or of a table of contents is an id of its page', () => {
    const fromLinks = site.pages.flatMap((page) => {
        return [...site.read(page).matchAll(/<[^>]*\shref="(\/[^"#?]*)?#([^"]+)"/g)].map(([, href, id]) => {
            return [href === undefined ? page : pageAt(href), id]
        })
    })
    const index = JSON.parse(site.read('search-index.json'))
    const fromSearch = index.entries
        .filter((entry) => {
            return entry.anchor
        })
        .map((entry) => {
            return [pageAt(index.pages[entry.page].href), entry.anchor]
        })
    assert.ok(fromLinks.length > 0 && fromSearch.length > 0)

    const missing = [...fromLinks, ...fromSearch]
        .filter(([page, id]) => {
            return !site.read(page).includes(`id="${id}"`)
        })
        .map(([page, id]) => {
            return `${page}#${id}`
        })
    assert.deepEqual([...new Set(missing)], [])
})
