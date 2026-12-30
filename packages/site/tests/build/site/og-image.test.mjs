/** A site that draws the social card of each page with a module of its own. */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, test } from 'node:test'
import { SITE, buildSite, jsonLdOf, metaOf } from '../helpers.mjs'

const FILES = {
    // In place of a drawing, the page it was given: a test reads back what the renderer received.
    'src/og-image.ts': `import type { OgImageRenderer } from '@jaamd/site'

const render: OgImageRenderer = (page) => {
    return new TextEncoder().encode(JSON.stringify(page))
}

export default render
`,
    'docs/01-getting-started.md': '---\ndescription: How to begin.\n---\n\n# Getting Started\n\nA first page.\n',
    'docs/02-guides/01-deep-dive.md': '# Deep Dive\n\nSecond page, about everything.\n',
    'docs/02-guides/02-own-image.md': '---\nogImage: /logo.svg\n---\n\n# Own Image\n\nIts own.\n',
    'blog/index.md': '---\ntitle: News\ndescription: What changed.\n---\n\nThe news.\n',
    'blog/2026-11-20-first.md': '---\ntitle: First\ndate: 2026-11-20\ntags: [release]\n---\n\nThe first post.\n',
}

describe('a site with an ogImageRenderer', () => {
    let site

    before(async () => {
        site = await buildSite(FILES, {
            ogImageRenderer: './src/og-image.ts',
            docs: { routeBase: '/docs' },
            blog: { routeBase: '/blog' },
        })
    })

    const cardOf = (path) => {
        return JSON.parse(readFileSync(join(site.dist, path), 'utf8'))
    }

    test('draws a card beside each page of the docs, with what the page says of itself', () => {
        assert.deepEqual(cardOf('docs/getting-started.png'), {
            kind: 'docs',
            title: 'Getting Started',
            description: 'How to begin.',
            siteTitle: 'Site',
            path: '/docs/',
            locale: 'en',
            trail: [],
        })
        assert.deepEqual(cardOf('docs/guides/deep-dive.png').trail, ['Guides'])
    })

    test('draws one for each post, and one for the index of the blog', () => {
        assert.deepEqual(cardOf('blog/first.png'), {
            kind: 'post',
            title: 'First',
            description: 'The first post.',
            siteTitle: 'Site',
            path: '/blog/first/',
            locale: 'en',
            trail: [],
            date: '2026-11-20T00:00:00.000Z',
            tags: ['release'],
        })
        const { kind, title, description, path } = cardOf('blog/index.png')
        assert.deepEqual([kind, title, description, path], ['index', 'News', 'What changed.', '/blog/'])
    })

    test('names the card in the head of the page, with its size and its text', () => {
        const cards = {
            'docs/guides/deep-dive/index.html': ['docs/guides/deep-dive.png', 'Deep Dive | Site'],
            'blog/first/index.html': ['blog/first.png', 'First | Site'],
            'blog/index.html': ['blog/index.png', 'News | Site'],
        }
        for (const [page, [card, alt]] of Object.entries(cards)) {
            const html = site.read(page)
            assert.equal(metaOf(html, 'og:image'), `${SITE}/${card}`)
            assert.equal(metaOf(html, 'og:image:type'), 'image/png')
            assert.equal(metaOf(html, 'og:image:width'), '1200')
            assert.equal(metaOf(html, 'og:image:height'), '630')
            assert.equal(metaOf(html, 'og:image:alt'), alt)
            assert.equal(metaOf(html, 'twitter:card'), 'summary_large_image')
        }
        assert.equal(jsonLdOf(site.read('blog/first/index.html')).image, `${SITE}/blog/first.png`)
    })

    test("leaves a page's own image in place, with no size it cannot know", () => {
        const html = site.read('docs/guides/own-image/index.html')
        assert.equal(metaOf(html, 'og:image'), `${SITE}/logo.svg`)
        assert.equal(metaOf(html, 'og:image:width'), null)
    })
})
