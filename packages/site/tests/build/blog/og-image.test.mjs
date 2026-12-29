/** A blog whose site draws a social card for each page. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { build } from 'astro'
import { FAKE_RENDERER, jsonLdOf, metaOf as meta, readCard } from '../../../../../tests/og-image.mjs'
import jaamdSite from '../../../src/index.ts'
import { built, inline, project, removeProjects } from '../projects.mjs'

const SITE = 'https://example.dev'

const FILES = {
    'blog/index.md': '---\ntitle: News\ndescription: What changed.\n---\n\nThe news.\n',
    'blog/2026-11-20-first.md': '---\ntitle: First\ndate: 2026-11-20\ntags: [release]\n---\n\nThe first post.\n',
    'blog/2026-11-21-own.md':
        '---\ntitle: Own\ndate: 2026-11-21\nogImage: /own.png\n---\n\nA post with its own image.\n',
    'src/og-image.ts': FAKE_RENDERER,
}

after(removeProjects)

describe('a blog on a site with an ogImageRenderer', () => {
    let root
    let site

    before(async () => {
        root = project(FILES)
        const options = {
            title: 'Site',
            ogImageRenderer: './src/og-image.ts',
            blog: { routeBase: '/blog' },
        }
        await build(inline(root, [jaamdSite(options)], { site: SITE }))
        site = built(root)
    })

    test("draws each post's card next to its page, with its date and tags", () => {
        const card = readCard(root, 'blog/first.png')

        assert.equal(card.kind, 'post')
        assert.equal(card.title, 'First')
        assert.equal(card.description, 'The first post.')
        assert.equal(card.path, '/blog/first/')
        assert.equal(card.date, '2026-11-20T00:00:00.000Z')
        assert.deepEqual(card.tags, ['release'])
    })

    test("draws the index's card from blog/index.md", () => {
        const card = readCard(root, 'blog/index.png')

        assert.equal(card.kind, 'index')
        assert.equal(card.title, 'News')
        assert.equal(card.description, 'What changed.')
        assert.equal(card.path, '/blog/')
    })

    test('names the card in the head of the page, with its size', () => {
        const post = site.read('blog/first/index.html')
        assert.equal(meta(post, 'og:image'), `${SITE}/blog/first.png`)
        assert.equal(meta(post, 'og:image:width'), '1200')
        assert.equal(meta(post, 'og:image:height'), '630')

        const data = jsonLdOf(post)
        assert.equal(data.image, `${SITE}/blog/first.png`)

        assert.equal(meta(site.read('blog/index.html'), 'og:image'), `${SITE}/blog/index.png`)
    })

    test("leaves a post's own image in place", () => {
        const post = site.read('blog/own/index.html')

        assert.equal(meta(post, 'og:image'), `${SITE}/own.png`)
        assert.equal(meta(post, 'og:image:width'), null)
    })
})
