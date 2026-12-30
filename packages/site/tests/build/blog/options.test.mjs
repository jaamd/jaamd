/** The options of the blog the fixture leaves at their defaults. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { buildSite } from '../helpers.mjs'

const FILES = Object.fromEntries(
    [22, 23, 24].map((day) => {
        return [`blog/2026-11-${day}-post-${day}.md`, `---\ndate: 2026-11-${day}\n---\n\n# Post ${day}\n\nText.\n`]
    }),
)

describe('a blog with a feed limit, a footer, an author and an edit link', () => {
    let site

    before(async () => {
        site = await buildSite(FILES, {
            footer: '© 2026 Me · :feed',
            authors: { conan: { name: "Conan O'Brien & <Co>" } },
            blog: {
                feed: { limit: 2 },
                author: 'conan',
                editLink: 'https://git.example.dev/edit/:path',
            },
        })
    })

    test('the feed has the newest posts up to its limit, each title once', () => {
        const feed = site.read('rss.xml')
        const titles = [...feed.matchAll(/<item><title>([^<]+)<\/title>/g)].map((match) => {
            return match[1]
        })
        assert.deepEqual(titles, ['Post 24', 'Post 23'])
        assert.doesNotMatch(feed, /&lt;h1/)
    })

    // The feed reads each creator back as XML: an entity it does not decode would show as written.
    test("an author's name reads in the feed as written", () => {
        assert.match(site.read('rss.xml'), /<dc:creator>Conan O&apos;Brien &amp; &lt;Co&gt;<\/dc:creator>/)
    })

    test('the footer has the feed where it says', () => {
        assert.match(
            site.read('index.html'),
            /<p class="site-footer-credit">© 2026 Me · <a href="\/rss\.xml">RSS feed<\/a><\/p>/,
        )
    })

    test("a post's edit link leads to its file", () => {
        assert.match(
            site.read('post-24/index.html'),
            /<a href="https:\/\/git\.example\.dev\/edit\/2026-11-24-post-24\.md"/,
        )
    })
})

describe('a blog with the feed, the minutes, the edit link and the llms files off', () => {
    let site

    before(async () => {
        site = await buildSite(FILES, { blog: { feed: false, readingTime: false, editLink: false, llms: false } })
    })

    test('builds its pages, the sitemap and nothing beside them', () => {
        const written = site.files.filter((file) => {
            return !file.startsWith('_astro/')
        })
        assert.deepEqual(written.toSorted(), [
            '404.html',
            'index.html',
            'post-22/index.html',
            'post-23/index.html',
            'post-24/index.html',
            'sitemap-0.xml',
            'sitemap-index.xml',
        ])
    })

    test('leaves them out of the page too', () => {
        assert.doesNotMatch(
            site.read('post-24/index.html'),
            /min read|Edit this page|Copy page|text\/markdown|application\/rss\+xml|RSS feed/,
        )
    })
})

test('a blog without the public address of the site has no feed, which needs it', async () => {
    const site = await buildSite(FILES, { blog: {} }, { site: undefined })
    assert.ok(site.files.includes('post-24/index.html'))
    assert.ok(!site.files.includes('rss.xml'))
    assert.doesNotMatch(site.read('index.html'), /rss\.xml/)
})

describe('a blog at /blog, below a base, in the language of the site', () => {
    let site

    before(async () => {
        const aliases = '[old/address, /caff%C3%A8/]'
        const moved = { 'blog/moved.md': `---\ndate: 2026-11-25\naliases: ${aliases}\n---\n\n# Moved\n` }
        site = await buildSite({ ...FILES, ...moved }, { lang: 'it', blog: { routeBase: '/blog' } }, { base: '/repo' })
    })

    test('an alias redirects below both, and stays out of the sitemap', () => {
        for (const alias of ['old/address', 'caffè']) {
            assert.match(site.read(`blog/${alias}/index.html`), /url=\/repo\/blog\/moved\/"/)
        }

        const sitemap = site.read('sitemap-0.xml')
        assert.match(sitemap, /<loc>https:\/\/example\.dev\/repo\/blog\/moved\/<\/loc>/)
        assert.doesNotMatch(sitemap, /old\/address/)
    })

    test("the feed's channel leads to the index of the blog", () => {
        assert.match(site.read('blog/rss.xml'), /<\/description><link>https:\/\/example\.dev\/repo\/blog\/<\/link>/)
    })

    test('the footer and the 404 are in its language', () => {
        assert.match(
            site.read('blog/index.html'),
            /Realizzato con <a href="https:\/\/docs\.jaamd\.org\/site">JAAB<\/a> · <a href="\/repo\/blog\/rss\.xml">Feed RSS<\/a>/,
        )
        assert.match(site.read('404.html'), /<p class="site-not-found-text">La pagina che cerchi non esiste\.<\/p>/)
        assert.match(site.read('404.html'), />Torna alla pagina iniziale<\/a>/)
    })
})
