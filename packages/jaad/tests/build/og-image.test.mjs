import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { build } from 'astro'
import { FAKE_RENDERER, metaOf as meta, readCard } from '../../../../tests/og-image.mjs'
import jaad from '../../index.ts'
import { built, inline, project, removeProjects } from './projects.mjs'

const SITE = 'https://example.dev'

const DOCS = {
    'docs/01-getting-started.md': [
        '---',
        'description: How to begin.',
        '---',
        '',
        '# Getting Started',
        '',
        'A first page.',
        '',
    ].join('\n'),
    'docs/02-guides/01-deep-dive.md': ['# Deep Dive', '', 'Second page, about everything.', ''].join('\n'),
    'docs/02-guides/02-own-image.md': [
        '---',
        'ogImage: /logo.svg',
        '---',
        '',
        '# Own Image',
        '',
        'A page with an image of its own.',
        '',
    ].join('\n'),
    'public/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>\n',
    'src/og-image.ts': FAKE_RENDERER,
    'src/pages/about.astro': [
        '---',
        "import SiteMeta from '@jaamd/jaad/components/SiteMeta.astro'",
        '---',
        '',
        '<html lang="en">',
        '    <head>',
        '        <title>About</title>',
        "        <SiteMeta head={{ title: 'About', description: 'Who we are.', image: '/about.png', imageSize: { width: 1200, height: 630 } }} />",
        '    </head>',
        '    <body>About</body>',
        '</html>',
        '',
    ].join('\n'),
}

after(removeProjects)

describe('a site with an ogImageRenderer', () => {
    let root
    let site

    const cardOf = (relative) => {
        return readCard(root, relative)
    }

    before(async () => {
        root = project(DOCS)
        await build(
            inline(
                root,
                [jaad({ site: SITE, title: 'Cards', routeBase: '/docs', ogImageRenderer: './src/og-image.ts' })],
                { site: SITE },
            ),
        )
        site = built(root)
    })

    test('draws a card next to each page Markdown, with what the page says of itself', () => {
        assert.deepEqual(cardOf('docs/getting-started.png'), {
            kind: 'docs',
            title: 'Getting Started',
            description: 'How to begin.',
            siteTitle: 'Cards',
            path: '/docs/',
            locale: 'en',
            trail: [],
        })

        const deepDive = cardOf('docs/guides/deep-dive.png')
        assert.equal(deepDive.description, 'Second page, about everything.')
        assert.equal(deepDive.path, '/docs/guides/deep-dive/')
        assert.deepEqual(deepDive.trail, ['Guides'])
    })

    test('announces the card, with its size, type and text', () => {
        const html = site.read('docs/guides/deep-dive/index.html')

        assert.equal(meta(html, 'og:image'), `${SITE}/docs/guides/deep-dive.png`)
        assert.equal(meta(html, 'twitter:image'), `${SITE}/docs/guides/deep-dive.png`)
        assert.equal(meta(html, 'og:image:type'), 'image/png')
        assert.equal(meta(html, 'og:image:width'), '1200')
        assert.equal(meta(html, 'og:image:height'), '630')
        assert.equal(meta(html, 'og:image:alt'), 'Deep Dive | Cards')
        assert.equal(meta(html, 'twitter:card'), 'summary_large_image')

        const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
        assert.ok(block, 'no JSON-LD')
        const data = JSON.parse(block[1])
        assert.equal(data.image, `${SITE}/docs/guides/deep-dive.png`)
        assert.equal(data.url, `${SITE}/docs/guides/deep-dive/`)
        assert.equal(data.isPartOf.url, `${SITE}/`)
    })

    test("leaves a page's own image in place, with no size it cannot know", () => {
        const html = site.read('docs/guides/own-image/index.html')

        assert.equal(meta(html, 'og:image'), `${SITE}/logo.svg`)
        assert.equal(meta(html, 'og:image:width'), null)
    })

    test('keeps the 404 out of search results, and only the 404', () => {
        assert.equal(meta(site.read('404.html'), 'robots'), 'noindex')
        assert.doesNotMatch(site.read('404.html'), /<link rel="canonical"|property="og:url"/)
        assert.equal(meta(site.read('docs/index.html'), 'robots'), null)
    })
})

test('SiteMeta gives a page of the project the metadata of the docs', async () => {
    const root = project(DOCS)
    await build(inline(root, [jaad({ site: SITE, title: 'Cards', routeBase: '/docs' })], { site: SITE }))
    const html = built(root).read('about/index.html')

    assert.match(html, /<link rel="canonical" href="https:\/\/example\.dev\/about\/"/)
    assert.equal(meta(html, 'og:site_name'), 'Cards')
    assert.equal(meta(html, 'og:image'), `${SITE}/about.png`)
    assert.equal(meta(html, 'og:image:width'), '1200')
    assert.equal(meta(html, 'twitter:description'), 'Who we are.')
})

test('an ogImageRenderer that names no file stops the build', async () => {
    const root = project({ 'docs/01-intro.md': '# Intro\n' })

    await assert.rejects(
        build(
            inline(root, [jaad({ site: SITE, title: 'Cards', ogImageRenderer: './src/missing.ts' })], { site: SITE }),
        ),
        /ogImageRenderer is "\.\/src\/missing\.ts", which does not exist/,
    )
})
