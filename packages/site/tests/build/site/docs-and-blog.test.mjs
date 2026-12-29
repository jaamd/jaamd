/** Docs and a blog on one site: each on its pages, the site's parts once. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import jaamd from '@jaamd/astro'
import { build, sync } from 'astro'
import jaamdSite from '../../../src/index.ts'
import { built, inline, project, removeProjects } from '../projects.mjs'

const URL_OF_SITE = 'https://example.dev'

/** A site with docs and a blog, each at the base given. */
const siteWith = ({ docsBase = '/', blogBase = '/blog', ...options } = {}) => {
    return jaamdSite({
        title: 'Both',
        description: 'Docs and a blog.',
        authors: { ada: { name: 'Ada Lovelace', url: 'https://ada.example' } },
        docs: { routeBase: docsBase },
        blog: { routeBase: blogBase },
        ...options,
    })
}

/** Docs and a blog, with a page or two each and `files` on top. */
function both(files = {}) {
    return project({
        'docs/01-intro.md': '# Intro\n\nThe docs open here.\n',
        'docs/02-guide.md': '---\nauthors: ada\n---\n\n# Guide\n\nThe docs.\n',
        'blog/2026-11-22-first.md': '---\ntitle: First post\ndate: 2026-11-22\nauthors: ada\n---\n\nThe blog.\n',
        ...files,
    })
}

const buildBoth = (root, options) => {
    return build(inline(root, [siteWith(options)], { site: URL_OF_SITE }))
}

/** What setting the site up throws: the checks run before any page is built. */
const setUp = (root, integrations) => {
    return sync(inline(root, integrations, { site: URL_OF_SITE }))
}

after(() => {
    removeProjects()
})

describe('docs at the root and a blog at /blog', () => {
    let read

    before(async () => {
        const root = both()
        await buildBoth(root)
        read = built(root).read
    })

    test('each serves its pages', () => {
        assert.match(read('guide/index.html'), /The docs\./)
        assert.match(read('blog/first/index.html'), /The blog\./)
        assert.match(read('blog/index.html'), /class="blog-list-title" href="\/blog\/first\/"/)
    })

    test('one sitemap lists both, and one 404 is served', () => {
        const sitemap = read('sitemap-0.xml')
        assert.match(sitemap, /<loc>https:\/\/example\.dev\/guide\/<\/loc>/)
        assert.match(sitemap, /<loc>https:\/\/example\.dev\/blog\/first\/<\/loc>/)
        assert.match(read('404.html'), /class="site-not-found/)
    })

    test('the root llms.txt has a section for each', () => {
        const llms = read('llms.txt')
        assert.match(llms, /^# Both\n/)
        assert.match(llms, /## Docs\n[\s\S]*## Blog\n\n- \[First post\]\(https:\/\/example\.dev\/blog\/first\.md\)/)
        assert.match(read('blog/llms.txt'), /- \[First post\]/)
    })

    test('the feed is linked from the docs too, the search only there', () => {
        const docs = read('guide/index.html')
        const post = read('blog/first/index.html')

        for (const html of [docs, post]) {
            assert.match(
                html,
                /<link rel="alternate" type="application\/rss\+xml" title="Both" href="\/blog\/rss\.xml">/,
            )
            assert.match(html, /aria-label="RSS feed"/)
        }
        assert.match(docs, /<site-search/)
        assert.doesNotMatch(post, /<site-search/)
    })

    test('the docs and the blog name the same people', () => {
        const author = /<a href="https:\/\/ada\.example" rel="author">Ada Lovelace<\/a>/
        assert.match(read('guide/index.html'), author)
        assert.match(read('blog/first/index.html'), author)
    })

    test('the footer credits both', () => {
        assert.match(
            read('blog/first/index.html'),
            /Built with <a href="https:\/\/docs\.jaamd\.org\/site">JAAD<\/a> and <a href="https:\/\/docs\.jaamd\.org\/site">JAAB<\/a> · <a href="\/blog\/rss\.xml">RSS feed<\/a>/,
        )
    })
})

describe('docs and a blog both below the root', () => {
    let site

    before(async () => {
        const root = both()
        await buildBoth(root, { docsBase: '/docs' })
        site = built(root)
    })

    test('each keeps its llms files, and the site indexes both at the root', () => {
        const llms = site.read('llms.txt')
        assert.match(llms, /## Docs\n\n- \[Intro\]\(https:\/\/example\.dev\/docs\/intro\.md\)/)
        assert.match(llms, /## Blog\n\n- \[First post\]/)
        assert.ok(site.files.includes('/docs/llms.txt'))
        assert.match(site.read('llms-full.txt'), /Source: https:\/\/example\.dev\/blog\/first\.md/)
    })

    test('the site has a 404 all the same', () => {
        assert.match(site.read('404.html'), /site-not-found/)
    })
})

test('docs and blog at one address stop the build', async () => {
    await assert.rejects(
        setUp(both(), [siteWith({ docsBase: '/notes', blogBase: '/notes' })]),
        /jaamd: the docs and the blog are both at "\/notes"/,
    )
})

test('a second site(), or a jaamd() of its own, stops the build', async () => {
    const root = both()
    await assert.rejects(setUp(root, [siteWith(), siteWith()]), /jaamd: site\(\) is in the integrations twice/)
    await assert.rejects(
        setUp(root, [jaamd(), siteWith()]),
        /jaamd: the project adds jaamd\(\) to its integrations[\s\S]*give its theme to site\(\)/,
    )
})

test('a docs page inside the blog stops the build', async () => {
    const root = both({ 'docs/blog/notes.md': '# Notes\n' })
    await assert.rejects(
        setUp(root, [siteWith()]),
        /jaamd: docs pages inside the blog\n {2}docs\/blog\/notes\.md would be served at \/blog\/notes/,
    )
})

test('a post inside the docs stops the build', async () => {
    const root = both({ 'blog/docs.md': '---\ndate: 2026-11-22\n---\n\n# Docs\n' })
    await assert.rejects(
        setUp(root, [siteWith({ docsBase: '/docs', blogBase: '/' })]),
        /jaamd: posts inside the docs\n {2}blog\/docs\.md would be served at \/docs/,
    )
})

test('a post without a date stops the build, naming the file', async () => {
    const root = both({ 'blog/undated.md': '# Undated\n' })
    await assert.rejects(setUp(root, [siteWith()]), /jaamd: the posts need fixing\n {2}blog\/undated\.md has no date/)
})

test('a page of the project on the address of a ready-made one stops the build', async () => {
    const root = both({ 'src/pages/blog/index.astro': '<p>Mine</p>\n' })
    await assert.rejects(
        buildBoth(root),
        /src\/pages\/blog\/index\.astro takes \/blog, a page of the blog[\s\S]*set pages: false/,
    )
})
