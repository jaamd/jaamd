/** The docs of the fixture: what every page carries, and the files beside them. */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openBuild } from '../../../../../tests/dist.mjs'
import { jsonLdOf, metaOf } from '../helpers.mjs'

const site = openBuild(fileURLToPath(new URL('../../fixture-docs/dist', import.meta.url)))

const SITE = 'https://docs.example.com'

test("the Markdown has JAAMD's blocks", () => {
    const html = site.read('docs/markdown/index.html')
    assert.match(html, /class="markdown-alert markdown-alert-note"/)
    assert.match(html, /class="jaamd-code-tabs"/)
})

test('every page has the stylesheets of the shell and of JAAMD, the 404 too', () => {
    for (const page of ['docs/markdown/index.html', '404.html']) {
        const css = site.cssOf(page)
        assert.match(css, /\.site-header\b/, page)
        assert.match(css, /\.jaamd-content/, page)
        assert.match(css, /--jaamd-surface-1:/, page)
        assert.match(css, /var\(--shiki-dark\)/, page)
    }
})

test('the fonts of the shell and of the project are served by the site', () => {
    const html = site.read('docs/index.html')
    assert.match(html, /@font-face\{[^}]*font-family:"?Fixture Mono/)

    const sources = [...html.matchAll(/@font-face\{[^}]*?url\("?([^")]+)/g)].map((match) => {
        return match[1]
    })
    assert.ok(sources.length > 0, 'no font has a file')
    for (const source of sources) {
        assert.ok(site.files.includes(source.slice(1)), `${source} was not built`)
    }
})

// The root is the project's own page, which the fixture leaves out.
test('every internal link leads to a built page', () => {
    const broken = site.brokenLinks().filter((link) => {
        return !link.endsWith(' → /')
    })
    assert.deepEqual(broken, [])
})

test('a page tells social previews what it is', () => {
    const html = site.read('docs/index.html')
    assert.equal(metaOf(html, 'og:site_name'), 'Fixture')
    assert.equal(metaOf(html, 'og:locale'), 'en_GB')
    assert.equal(metaOf(html, 'og:description'), 'The opening page of the fixture. It owns the route base.')
    // Found in public/, and absolute: a relative one means no preview anywhere.
    assert.equal(metaOf(html, 'og:image'), `${SITE}/og-image.png`)
    assert.equal(metaOf(html, 'twitter:card'), 'summary_large_image')
})

test('the structured data has the page and the way to it, with absolute urls', () => {
    const data = jsonLdOf(site.read('docs/configurations/styles/index.html'))
    assert.equal(data['@type'], 'TechArticle')
    assert.equal(data.headline, 'Styles')
    assert.deepEqual(
        data.breadcrumb.itemListElement.map(({ name, item }) => {
            return [name, item]
        }),
        [
            ['Fixture', `${SITE}/docs/`],
            ['Configurations', undefined],
            ['Styles', `${SITE}/docs/configurations/styles/`],
        ],
    )
})

// A link that differs from the canonical by its slash costs a redirect on most
// hosts, and search engines ignore an hreflang that is not canonical.
test("a page's canonical, its sidebar link and the sitemap agree on the slash", () => {
    const path = '/docs/getting-started/installation/'
    const html = site.read('docs/getting-started/installation/index.html')
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${path}">`))
    assert.ok(html.includes(`href="${path}" class="docs-sidebar-link"`))
    assert.ok(site.read('sitemap-0.xml').includes(`<loc>${SITE}${path}</loc>`))
})

test('the redirect to the opening page stays out of the sitemap', () => {
    assert.match(site.read('docs/overview/index.html'), /http-equiv="refresh"[^>]*url=\/docs\/"/)
    assert.doesNotMatch(site.read('sitemap-0.xml'), /\/docs\/overview/)
})

test('every heading in the search index is an id on its page', () => {
    const index = JSON.parse(site.read('docs/search-index.json'))
    const headings = index.entries.filter((entry) => {
        return entry.anchor
    })
    assert.ok(headings.length > 0, 'no heading reached the index')

    for (const { page, anchor } of headings) {
        const { href } = index.pages[page]
        assert.ok(site.read(`${href}index.html`).includes(`id="${anchor}"`), `${href}#${anchor}`)
    }
})

test('a page announces its Markdown, which is in both llms files', () => {
    assert.match(
        site.read('docs/markdown/index.html'),
        /<link rel="alternate" type="text\/markdown" href="\/docs\/markdown\.md">/,
    )
    assert.match(site.read('docs/markdown.md'), /^# Markdown\n/)

    const addresses = (file, pattern) => {
        return [...site.read(file).matchAll(pattern)]
            .map((match) => {
                return match[1]
            })
            .toSorted()
    }
    const listed = addresses('docs/llms.txt', /^- \[[^\]]+\]\(([^)]+)\)/gm)
    assert.ok(listed.includes(`${SITE}/docs/markdown.md`))
    assert.deepEqual(addresses('docs/llms-full.txt', /^Source: (\S+)$/gm), listed)
})
