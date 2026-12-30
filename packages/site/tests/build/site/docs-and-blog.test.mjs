/** Docs and a blog on one site: each on its pages, what surrounds them once. */

import assert from 'node:assert/strict'
import { readFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, test } from 'node:test'
import jaamd from '@jaamd/astro'
import { build, sync } from 'astro'
import { buildSite, configOf, metaOf, project } from '../helpers.mjs'

const FILES = {
    'docs/01-intro.md': '# Intro\n\nThe docs open here.\n',
    'docs/02-guide.md': '---\nauthors: ada\n---\n\n# Guide\n\nThe docs.\n',
    'blog/2026-11-22-first.md': '---\ntitle: First post\ndate: 2026-11-22\nauthors: ada\n---\n\nThe blog.\n',
}

const OPTIONS = {
    description: 'Docs and a blog.',
    authors: { ada: { name: 'Ada Lovelace', url: 'https://ada.example' } },
    docs: {},
    blog: { routeBase: '/blog' },
}

describe('docs at the root and a blog at /blog', () => {
    let site
    let guide
    let post

    before(async () => {
        site = await buildSite(FILES, OPTIONS)
        guide = site.read('guide/index.html')
        post = site.read('blog/first/index.html')
    })

    test('one sitemap lists both', () => {
        const sitemap = site.read('sitemap-0.xml')
        assert.match(sitemap, /<loc>https:\/\/example\.dev\/guide\/<\/loc>/)
        assert.match(sitemap, /<loc>https:\/\/example\.dev\/blog\/first\/<\/loc>/)
    })

    test('the llms.txt at the root has a heading for each, the one of the blog none', () => {
        assert.equal(
            site.read('llms.txt'),
            [
                '# Site',
                '> Docs and a blog.',
                '## Docs',
                '- [Intro](https://example.dev/intro.md): The docs open here.\n' +
                    '- [Guide](https://example.dev/guide.md): The docs.',
                '## Blog',
                '- [First post](https://example.dev/blog/first.md): The blog.\n',
            ].join('\n\n'),
        )
        assert.doesNotMatch(site.read('blog/llms.txt'), /##/)
    })

    test('the feed is linked from the docs too, the search is there alone', () => {
        for (const html of [guide, post]) {
            assert.match(
                html,
                /<link rel="alternate" type="application\/rss\+xml" title="Site" href="\/blog\/rss\.xml">/,
            )
            assert.match(html, /aria-label="RSS feed"/)
        }
        assert.match(guide, /<site-search/)
        for (const html of [post, site.read('blog/index.html')]) {
            assert.doesNotMatch(html, /<site-search/)
        }
    })

    test('both name the same people, and the footer credits both', () => {
        for (const html of [guide, post]) {
            assert.match(html, /<a href="https:\/\/ada\.example" rel="author">Ada Lovelace<\/a>/)
            assert.match(html, /Built with <a [^>]*>JAAD<\/a> and <a [^>]*>JAAB<\/a> · <a href="\/blog\/rss\.xml">/)
        }
    })

    test('the 404 is kept out of search results, with no address of its own', () => {
        const html = site.read('404.html')
        assert.equal(metaOf(html, 'robots'), 'noindex')
        assert.doesNotMatch(html, /rel="canonical"|property="og:url"/)
        assert.equal(metaOf(guide, 'robots'), null)
    })
})

// Astro keeps the HTML of a file from one build to the next, until the file or the config changes.
test('a build after another follows an address that changed, and stops at a file that moved', async () => {
    const files = {
        'docs/01-intro.md': '# Intro\n',
        'docs/02-guide.md': '[Intro](01-intro.md) and [more](03-more.md).\n',
    }
    const root = project({ ...files, 'docs/03-more.md': '# More\n' })

    await build(configOf(root, { docs: {} }))
    await build(configOf(root, { docs: { routeBase: '/docs' } }))
    const guide = readFileSync(join(root, 'dist/docs/guide/index.html'), 'utf8')
    assert.match(guide, /<a href="\/docs\/">Intro<\/a> and <a href="\/docs\/more\/">more<\/a>/)

    renameSync(join(root, 'docs/03-more.md'), join(root, 'docs/03-other.md'))
    await assert.rejects(
        build(configOf(root, { docs: { routeBase: '/docs' } })),
        /docs\/02-guide\.md links to 03-more\.md, which does not exist/,
    )
})

describe('a site that cannot be', () => {
    /** Sets up the project alone: these stop before any page is built. */
    const setUp = (options, integrations) => {
        const config = configOf(project(FILES), options)
        return sync({ ...config, integrations: integrations ?? config.integrations })
    }

    test('has its docs and its blog at one address', async () => {
        await assert.rejects(
            setUp({ docs: { routeBase: '/notes' }, blog: { routeBase: 'notes' } }),
            /jaamd: the docs and the blog are both at "\/notes"/,
        )
    })

    test('adds site() twice, or jaamd() beside it', async () => {
        const [site] = configOf('', OPTIONS).integrations
        await assert.rejects(setUp(OPTIONS, [site, site]), /jaamd: site\(\) is in the integrations twice/)
        await assert.rejects(setUp(OPTIONS, [jaamd(), site]), /jaamd: the project adds jaamd\(\) to its integrations/)
    })

    test('has a post without a date', async () => {
        await assert.rejects(
            buildSite({ ...FILES, 'blog/undated.md': '# Undated\n' }, OPTIONS),
            /jaamd: blog\/undated\.md has no date/,
        )
    })

    test('has a chapter in a chapter', async () => {
        await assert.rejects(
            buildSite({ ...FILES, 'docs/03-more/01-deep/01-page.md': '# Page\n' }, OPTIONS),
            /jaamd: docs\/03-more\/01-deep\/01-page\.md is two directories deep/,
        )
    })

    test('has a page where an old address redirects', async () => {
        const post = '---\ndate: 2026-11-22\naliases: [docs/guide]\n---\n\n# Moved\n'
        await assert.rejects(
            buildSite({ ...FILES, 'blog/moved.md': post }, { docs: { routeBase: '/docs' }, blog: {} }),
            /jaamd: docs\/guide\/index\.html is a page, and the old address of another/,
        )

        // The first page opens the docs, and its own name leads there.
        await assert.rejects(
            buildSite({ ...FILES, 'docs/00-blog.md': '# Blog\n' }, OPTIONS),
            /jaamd: blog\/index\.html is a page, and the old address of another/,
        )
    })

    test('has a page of its own where a ready-made one is', async () => {
        const root = project({ ...FILES, 'src/pages/blog/index.astro': '<p>Mine</p>\n' })
        await assert.rejects(build(configOf(root, OPTIONS)), /conflicts with higher priority route/)
    })
})
