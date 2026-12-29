/** The blog alone, with the options the fixture leaves at their defaults. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { build } from 'astro'
import jaamdSite from '../../../src/index.ts'
import { built, inline, project, removeProjects } from '../projects.mjs'

const post = (day) => {
    return [
        `blog/2026-11-${day}-post-${day}.md`,
        `---\ntitle: Post ${day}\ndate: 2026-11-${day}\n---\n\n# Post ${day}\n\nText.\n`,
    ]
}

/** A blog of five posts and `files`, built with `options`, `site` holding the site's own. */
async function blog({ site = {}, ...options }, astro = {}, files = {}) {
    const root = project({ ...Object.fromEntries(['20', '21', '22', '23', '24'].map(post)), ...files })
    await build(
        inline(root, [jaamdSite({ title: 'Blog', ...site, blog: options })], { site: 'https://example.dev', ...astro }),
    )
    return built(root)
}

after(() => {
    removeProjects()
})

// Options that can share one build share it: each build takes seconds.
describe('with a feed limit, a footer, an author and an edit url', () => {
    let site

    before(async () => {
        site = await blog({
            feed: { limit: 2 },
            site: { footer: '© 2026 Me · :feed', authors: { conan: { name: "Conan O'Brien & <Co>" } } },
            author: 'conan',
            // An edit URL of its own: the one from git needs a branch, which a CI
            // checkout of a tag does not have.
            editLink: 'https://git.example.dev/edit/:path',
        })
    })

    test('the feed carries the newest posts up to its limit, each without the title its item has', () => {
        const feed = site.read('rss.xml')
        assert.equal(feed.match(/<item>/g)?.length, 2)
        assert.match(feed, /<title>Post 24<\/title>[\s\S]*<title>Post 23<\/title>/)
        assert.doesNotMatch(feed, /&lt;h1/)
    })

    // The feed reads each creator back as XML: an entity it does not decode would show as written.
    test("an author's name reads in the feed as written", () => {
        assert.match(site.read('rss.xml'), /<dc:creator>Conan O&apos;Brien &amp; &lt;Co&gt;<\/dc:creator>/)
    })

    test('a footer of its own places the feed with :feed', () => {
        const index = site.read('index.html')
        assert.match(index, /© 2026 Me · <a href="\/rss\.xml">RSS feed<\/a>/)
        assert.doesNotMatch(index, /Built with/)
    })

    test('a post shows its minutes and its edit link by default', () => {
        const post = site.read('post-24/index.html')
        assert.match(post, /1 min read/)
        assert.match(post, /Edit this page/)
    })
})

describe('with the feed, readingTime, editLink and llms off', () => {
    let site

    before(async () => {
        site = await blog({ feed: false, readingTime: false, editLink: false, llms: false })
    })

    test('no feed, and no link to it', () => {
        assert.equal(site.files.includes('/rss.xml'), false)
        assert.doesNotMatch(site.read('index.html'), /application\/rss\+xml|RSS feed/)
    })

    test('no minutes, no edit link and no Markdown', () => {
        const post = site.read('post-24/index.html')
        assert.doesNotMatch(post, /min read/)
        assert.doesNotMatch(post, /Edit this page|Copy page/)
        assert.doesNotMatch(post, /type="text\/markdown"/)
        assert.deepEqual(
            site.files.filter((file) => {
                return file.endsWith('.md') || file.includes('llms')
            }),
            [],
        )
    })
})

describe('below a route base and a base', () => {
    let site

    before(async () => {
        const moved = { 'blog/moved.md': '---\ndate: 2026-11-25\naliases: [old/address]\n---\n\n# Moved\n' }
        site = await blog({ routeBase: '/blog' }, { base: '/repo' }, moved)
    })

    test('an alias redirects below both bases, and stays out of the sitemap', () => {
        assert.match(site.read('blog/old/address/index.html'), /http-equiv="refresh"[^>]*url=\/repo\/blog\/moved\//)
        assert.match(site.read('sitemap-0.xml'), /<loc>https:\/\/example\.dev\/repo\/blog\/moved\/<\/loc>/)
        assert.doesNotMatch(site.read('sitemap-0.xml'), /old\/address/)
    })

    test("the feed's channel links to the blog's index", () => {
        const feed = site.read('blog/rss.xml')
        const channel = feed.slice(0, feed.indexOf('<item>'))
        assert.match(channel, /<link>https:\/\/example\.dev\/repo\/blog\/<\/link>/)
    })
})

test('the footer and the 404 are in the language of the site', async () => {
    const site = await blog({ site: { lang: 'it' } })
    const index = site.read('index.html')
    assert.match(index, /<h2[^>]*id="footer-heading">\s*Piè di pagina del sito\s*<\/h2>/)
    assert.match(
        index,
        /Realizzato con <a href="https:\/\/docs\.jaamd\.org\/site">JAAB<\/a> · <a href="\/rss\.xml">Feed RSS<\/a>/,
    )

    const notFound = site.read('404.html')
    assert.match(notFound, /<meta name="description" content="La pagina che cerchi non esiste\.">/)
    assert.match(notFound, /<p class="site-not-found-text[^"]*">La pagina che cerchi non esiste\.<\/p>/)
    assert.match(notFound, />Torna alla pagina iniziale<\/a>/)
})

test('without site, the blog builds with no feed', async () => {
    const site = await blog({}, { site: undefined })
    assert.equal(site.files.includes('/rss.xml'), false)
    assert.doesNotMatch(site.read('index.html'), /application\/rss\+xml/)
})

test('pages built as files take urls without a slash, in the pages and the feed', async () => {
    const site = await blog({}, { build: { format: 'file' } })
    assert.ok(site.files.includes('/post-24.html'))
    assert.match(site.read('index.html'), /class="blog-list-title" href="\/post-24"/)
    assert.match(site.read('rss.xml'), /<link>https:\/\/example\.dev\/post-24<\/link>/)
})
