/** The options of the docs and of the site around them, as the pages show them. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { buildSite, jsonLdOf, metaOf } from '../helpers.mjs'

const FILES = {
    'docs/01-getting-started.md': [
        '---',
        'title: Frontmatter Wins',
        'keywords: [alpha, beta]',
        '---',
        '',
        '# Getting Started',
        '',
        'A first page.',
    ].join('\n'),
    'docs/02-guides/01-deep-dive.md': [
        '---',
        'title: A Deep Dive Into Everything',
        'label: Deep Dive',
        'ogImage: /logo.svg',
        'lastUpdated: 2026-09-12',
        '---',
        '',
        '# Deep Dive',
        '',
        'Second page.',
        '',
        '![A diagram](./diagram.svg)',
    ].join('\n'),
    'docs/02-guides/diagram.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>\n',
    'public/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>\n',
}

describe('docs at the root, with a header and a footer', () => {
    let site
    let home
    let deepDive

    before(async () => {
        site = await buildSite(FILES, {
            nav: [{ label: 'API', href: 'https://api.example.dev' }],
            social: { github: 'https://github.com/example/consumer' },
            footer: '© 2026 Example · :credit',
            docs: {},
        })
        home = site.read('index.html')
        deepDive = site.read('guides/deep-dive/index.html')
    })

    test('the first page opens the docs, and its own address leads there', () => {
        assert.match(home, /<title>Site<\/title>/)
        assert.match(site.read('getting-started/index.html'), /http-equiv="refresh"[^>]*url=\/"/)
    })

    test('the frontmatter gives the title, the label in the sidebar and the keywords', () => {
        assert.match(deepDive, /<title>A Deep Dive Into Everything \| Site<\/title>/)
        assert.match(deepDive, /<a href="\/guides\/deep-dive\/"[^>]*>Deep Dive<\/a>/)
        assert.equal(metaOf(home, 'keywords'), 'alpha, beta')
        assert.deepEqual(jsonLdOf(home).keywords, ['alpha', 'beta'])
        assert.deepEqual(JSON.parse(site.read('search-index.json')).pages[0].keywords, ['alpha', 'beta'])
    })

    test("the day a page was last updated is in its language's format, and in its head", () => {
        assert.match(deepDive, /Last updated on <time datetime="2026-09-12T00:00:00\.000Z">September 12, 2026<\/time>/)
        assert.equal(metaOf(deepDive, 'article:modified_time'), '2026-09-12T00:00:00.000Z')
    })

    test("a page's Markdown shows its images where the build put them", () => {
        const [, src] = site.read('guides/deep-dive.md').match(/!\[A diagram\]\(https:\/\/example\.dev\/([^)]+)\)/)
        assert.ok(site.files.includes(src), `${src} was not built`)
    })

    test('the nav is in the mobile menu, and a social link is in the header alone', () => {
        const [menu] = home.match(/<div id="site-nav-menu"[\s\S]*?<\/nav>/)
        assert.match(menu, />API</)
        assert.equal(home.split('href="https://github.com/example/consumer"').length - 1, 1)
        assert.match(home, /aria-label="GitHub"/)
    })

    test('the reader chooses the theme, and no language where there is one', () => {
        assert.match(home, /<button data-theme-toggle/)
        assert.match(home, /prefers-color-scheme/)
        assert.doesNotMatch(home, /site-locale-menu/)
    })

    test('a footer line of its own has the credit where it says', () => {
        assert.match(
            home,
            /<p class="site-footer-credit">© 2026 Example · Built with <a href="https:\/\/docs\.jaamd\.org\/site">JAAD<\/a>\.<\/p>/,
        )
    })
})

describe('docs at /docs, below a base, with a theme, an appearance and folding chapters', () => {
    let site

    before(async () => {
        const options = {
            logo: '/logo.svg',
            appearance: 'dark',
            theme: 'dracula',
            docs: { routeBase: '/docs', collapsibleSidebar: true },
        }
        site = await buildSite(FILES, options, { base: '/repo' })
    })

    test('the pages and the files beside them are below /docs, the 404 and an llms.txt at the root', () => {
        for (const file of [
            'docs/index.html',
            'docs/getting-started/index.html',
            'docs/guides/deep-dive/index.html',
            'docs/guides/deep-dive.md',
            'docs/search-index.json',
            'docs/llms.txt',
            'llms.txt',
            '404.html',
        ]) {
            assert.ok(site.files.includes(file), `${file} was not built`)
        }
        assert.ok(!site.files.includes('search-index.json'))
    })

    test('every link has the base', () => {
        const html = site.read('docs/guides/deep-dive/index.html')
        assert.match(html, /<a href="\/repo\/docs\/"/)
        assert.match(html, /<img src="\/repo\/logo\.svg"/)
        assert.match(html, /data-index-url="\/repo\/docs\/search-index\.json"/)
        assert.match(html, /data-md-href="\/repo\/docs\/guides\/deep-dive\.md"/)

        assert.match(site.read('docs/getting-started/index.html'), /url=\/repo\/docs\/"/)
        assert.equal(JSON.parse(site.read('docs/search-index.json')).pages[1].href, '/repo/docs/guides/deep-dive/')
        assert.match(site.read('llms.txt'), /\(https:\/\/example\.dev\/repo\/docs\/getting-started\.md\)/)
    })

    // A preset's palette reaches the shell's tokens only through the reverse bridge.
    test("the theme's palette is the whole site's, the 404 included", () => {
        for (const page of ['docs/index.html', '404.html']) {
            const css = site.cssOf(page)
            assert.match(css, /--jaamd-bg:\s*#282a36/, page)
            assert.match(css, /--color-background:\s*var\(--jaamd-bg\)/, page)
        }
    })

    test('an appearance of its own leaves the reader nothing to choose', () => {
        for (const page of ['docs/index.html', '404.html']) {
            const html = site.read(page)
            assert.match(html, /<html lang="en" class="dark"/, page)
            assert.doesNotMatch(html, /data-theme-toggle|prefers-color-scheme/, page)
        }
    })

    test('without a nav there is no mobile menu', () => {
        assert.doesNotMatch(site.read('docs/index.html'), /site-nav-menu/)
    })

    test('a chapter folds, open on its own pages alone', () => {
        const chapter = (page) => {
            return site.read(page).match(/<details class="docs-sidebar-group" data-group="guides"[^>]*>/)?.[0]
        }
        assert.match(chapter('docs/guides/deep-dive/index.html'), / open>$/)
        assert.doesNotMatch(chapter('docs/index.html'), / open/)
    })
})
