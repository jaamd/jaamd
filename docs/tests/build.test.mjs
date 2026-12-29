import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { brokenLinks, pngSize, readBuilt, walk } from '../../tests/dist.mjs'
import { MARKDOWN_SOURCES, MOVED, RETIRED, movedTo } from '../worker.ts'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const PACKAGES = fileURLToPath(new URL('../../packages', import.meta.url))

const page = (relative) => {
    return readBuilt(DIST, relative)
}

/** The url of every markdown file of a package: its section, then its clean path. */
const urlsOf = (section, pkg) => {
    const docs = join(PACKAGES, pkg, 'docs')
    return walk(docs).map((file) => {
        return [
            section,
            ...file
                .slice(docs.length + 1)
                .replace(/\.md$/, '')
                .split('/')
                .map((part) => {
                    // Astro lowercases a slug: `06-homeLink.md` is `homelink`.
                    return part.replace(/^\d+-/, '').toLowerCase()
                }),
        ].join('/')
    })
}

test('the docs open on the welcome page, and each section at its own url', () => {
    const home = page('index.html')
    assert.match(home, /class="docs-frame"/)
    assert.match(home, /<h1[^>]*>Welcome to JAAMD/)
    assert.match(page('jaamd/index.html'), /<h1[^>]*>Overview/)
    assert.match(page('welcome/index.html'), /http-equiv="refresh"[^>]*url=\/"/)
    assert.match(home, /<link rel="canonical" href="https:\/\/docs\.jaamd\.org\/?"/)
})

// The old jaamd.org/docs/<path> urls redirect to docs.jaamd.org/<path>.
test('every page of every package has a url, so every old /docs url has a target', () => {
    const urls = [...urlsOf('jaamd', 'astro'), ...urlsOf('react', 'react'), ...urlsOf('site', 'site')]
    const missing = urls.filter((url) => {
        return !existsSync(join(DIST, url, 'index.html'))
    })
    assert.deepEqual(missing, [])
})

test('a page title names its section, the opening page the site alone', () => {
    const title = (relative) => {
        return page(relative).match(/<title>([^<]*)<\/title>/)[1]
    }
    assert.equal(title('index.html'), 'JAAMD Docs')
    assert.equal(title('jaamd/index.html'), 'Overview · JAAMD | JAAMD Docs')
    assert.equal(title('site/getting-started/installation/index.html'), 'Installation · JAAD and JAAB | JAAMD Docs')
})

test("each page has a card of the site's drawing", () => {
    const installation = page('site/getting-started/installation/index.html')
    assert.match(
        installation,
        /<meta property="og:image" content="https:\/\/docs\.jaamd\.org\/site\/getting-started\/installation\.png">/,
    )
    assert.deepEqual(pngSize(DIST, 'site/getting-started/installation.png'), { width: 1200, height: 630 })
})

test('the Markdown of every opening page is built where the Worker looks for it', () => {
    const missing = Object.values(MARKDOWN_SOURCES).filter((source) => {
        return !existsSync(join(DIST, source))
    })
    assert.deepEqual(missing, [])
})

test('every moved page has a built target', () => {
    const missing = Object.values(MOVED).filter((target) => {
        return !existsSync(join(DIST, target, 'index.html'))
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

test('every page of the sections JAAD and JAAB had redirects to a built one', () => {
    const paths = Object.entries(PUBLISHED).flatMap(([parent, names]) => {
        return names.split(' ').map((name) => {
            return `${parent}/${name}`
        })
    })
    const missing = paths.filter((path) => {
        const target = movedTo(path)
        return !target || !existsSync(join(DIST, target, 'index.html'))
    })
    assert.deepEqual(missing, [])
})

// The Worker answers these paths with a redirect: a page built there would never be seen.
test('no page is built where the Worker redirects away', () => {
    const shadowed = [...Object.keys(MOVED), ...RETIRED].filter((path) => {
        return existsSync(join(DIST, path, 'index.html'))
    })
    assert.deepEqual(shadowed, [])
})

test('the header holds the J mark, leading to jaamd.org, and no text links', () => {
    const header = page('index.html').match(/<header[\s\S]*?<\/header>/)[0]
    const brand = header.match(/<a [^>]*class="site-brand-link"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? ''
    assert.match(brand, /href="https:\/\/jaamd\.org"/)
    assert.match(brand, /<img src="\/mark\.svg"/)
    assert.doesNotMatch(header, /site-nav-link/)
})

test('the sidebar starts with the welcome page, then every section with its chapters', () => {
    const home = page('index.html')
    const sidebar = home.slice(home.indexOf('docs-sidebar-left'), home.indexOf('</aside>'))
    assert.match(
        sidebar,
        /href="\/"[^>]*>\s*Welcome[\s\S]*section-title[^>]*>\s*JAAMD\s*<[\s\S]*Styling[\s\S]*section-title[^>]*>\s*JAAMD for React\s*<[\s\S]*section-title[^>]*>\s*JAAD and JAAB\s*<[\s\S]*Getting Started/,
    )
})

test('llms.txt indexes every section at the root', () => {
    const llms = page('llms.txt')
    assert.match(llms, /## JAAMD\n[\s\S]*## JAAMD for React\n[\s\S]*## JAAD and JAAB\n/)
    assert.match(llms, /https:\/\/docs\.jaamd\.org\/site\/getting-started\/installation\.md/)
})

test('every internal link points at a built page', () => {
    assert.deepEqual(brokenLinks(DIST), [])
})

const pageFile = (href) => {
    return join(DIST, href, 'index.html')
}

test('every search anchor and every table-of-contents link is an id of its page', () => {
    const index = JSON.parse(page('search-index.json'))
    const searchTargets = index.entries
        .filter((entry) => {
            return entry.anchor
        })
        .map((entry) => {
            return [pageFile(index.pages[entry.page].href), entry.anchor]
        })
    const tocTargets = walk(DIST)
        .filter((file) => {
            return file.endsWith('.html')
        })
        .flatMap((file) => {
            return [...readFileSync(file, 'utf8').matchAll(/<a href="#([^"]+)" class="site-toc-link/g)].map((m) => {
                return [file, m[1]]
            })
        })

    assert.ok(searchTargets.length > 0 && tocTargets.length > 0)
    const missing = [...searchTargets, ...tocTargets]
        .filter(([file, id]) => {
            return !readFileSync(file, 'utf8').includes(`id="${id}"`)
        })
        .map(([file, id]) => {
            return `${file.slice(DIST.length)}#${id}`
        })
    assert.deepEqual([...new Set(missing)], [])
})
