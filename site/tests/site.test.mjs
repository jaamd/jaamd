import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { themes } from '@jaamd/core/themes'
import { openBuild, pngSize } from '../../tests/dist.mjs'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const site = openBuild(DIST)
const home = site.read('index.html')

/** What a pattern matches in `html`, each match whole. */
const all = (html, pattern) => {
    return [...html.matchAll(pattern)].map((match) => {
        return match[0]
    })
}

/** The radio buttons that choose the theme of the preview. */
const swatches = all(home, /<input type="radio"[^>]*>/g)

test('the preview is rendered at build by JAAMD, so it shows without scripts', () => {
    const [preview] = all(home, /<article id="preview"[\s\S]*?<\/article>/g)
    assert.match(preview, /class="jaamd-content landing-preview themed"/)
    assert.match(preview, /markdown-alert markdown-alert-tip/)
    assert.match(preview, /class="jaamd-code-tabs"/)
    assert.match(preview, /class="jaamd-table-wrapper"/)
    assert.match(preview, /class="jaamd-spoiler"/)
    assert.match(preview, /<h2 id="install">Install<a class="jaamd-heading-link" href="#install"/)
})

test('each theme of the preview has a name, and the first is chosen', () => {
    const [first, ...others] = swatches
    assert.match(first, /aria-label="Default"[^>]*\schecked/)
    for (const swatch of others) {
        assert.match(swatch, /aria-label="[^"]+"/)
        assert.doesNotMatch(swatch, /\schecked/)
    }
})

test('every JAAMD theme can dress the preview, and only the preview', () => {
    const slugs = swatches.map((swatch) => {
        return swatch.match(/data-jaamd-theme="([^"]+)"/)[1]
    })
    assert.equal(slugs.length, themes.length + 1)

    // The blog's JAAMD sets its variables on the whole page; the preview's own
    // stylesheet declares every one of them on the preview, so none reaches it.
    const previewStyle = all(home, /<style>[\s\S]*?<\/style>/g).find((style) => {
        return style.includes(".themed[data-jaamd-theme='")
    })
    for (const slug of slugs.slice(1)) {
        assert.ok(previewStyle.includes(`.themed[data-jaamd-theme='${slug}']`), slug)
    }
    assert.doesNotMatch(previewStyle, /(^|[^-\w])html\.dark\s*\{[^}]*--jaamd-/m, 'a JAAMD rule left on the whole page')
})

test('Rosé Pine Moon, whose light side is Rosé Pine Dawn, shows its dark side on a light page too', () => {
    const moon = swatches.find((swatch) => {
        return swatch.includes('data-jaamd-theme="rose-pine-moon"')
    })
    assert.match(moon, /data-mode="dark"/)
    assert.match(home, /\.themed\[data-jaamd-theme='rose-pine-moon'\]\[data-mode='dark'\]\s*\{/)
})

test('without scripts, the editor shows the pane its pressed button names', () => {
    const shown = home.match(/<landing-editor\b[^>]*\sdata-show="([^"]+)"/)[1]
    const pressed = all(home, /<button\b[^>]*aria-pressed="true"[^>]*>/g)
    assert.equal(pressed.length, 1)
    assert.ok(pressed[0].includes(`data-show="${shown}"`))
})

test('without scripts, the copy buttons and the choice of a theme are gone', () => {
    const rules = all(site.allCss(), /@media \(?scripting:\s*none\)?\s*\{[\s\S]*?\}\s*\}/g).join('\n')
    assert.match(rules, /\.copy-button,[^{}]*\.editor-themes\s*\{\s*display:\s*none/)
})

test('the blog lists each post with its description, and each post leads back to it', () => {
    assert.match(home, /<a href="\/blog\/">Blog<\/a>/)

    const index = site.read('blog/index.html')
    assert.match(index, /<title>Blog \| JAAMD<\/title>/)
    assert.match(index, /class="blog-item-title" href="\/blog\/jaamd-1-2\/"/)
    assert.match(index, /<p>JAAB turns a folder of Markdown into a blog/)

    const post = site.read('blog/jaamd-1-2/index.html')
    assert.match(post, /<link rel="canonical" href="https:\/\/jaamd\.org\/blog\/jaamd-1-2\/">/)
    assert.match(post, /class="blog-back" href="\/blog\/"/)
    assert.equal(all(post, /<title>/g).length, 1)
})

test("each post, and the blog's index, has a card of the site's drawing", () => {
    assert.match(
        site.read('blog/jaamd-1-2/index.html'),
        /<meta property="og:image" content="https:\/\/jaamd\.org\/blog\/jaamd-1-2\.png">/,
    )
    for (const card of ['blog/jaamd-1-2.png', 'blog/index.png']) {
        assert.deepEqual(pngSize(`${DIST}/${card}`), { width: 1200, height: 630 })
    }
})

test('a wrong url gets the site page, which names no url of its own', () => {
    const notFound = site.read('404.html')
    assert.doesNotMatch(notFound, /rel="canonical"|property="og:url"/)
    assert.match(notFound, /<meta name="robots" content="noindex">/)
    assert.match(home, /<link rel="canonical" href="https:\/\/jaamd\.org\/">/)
})

/** Where the host sends `path`: the first rule for it, or for the start of it with `*`. */
const movedTo = (path) => {
    for (const [, from, to] of site.read('_redirects').matchAll(/^(\/\S*)\s+(\S+)\s+301$/gm)) {
        const start = from.endsWith('*') ? from.slice(0, -1) : null
        if (path === from) {
            return to
        }
        if (start !== null && path.startsWith(start)) {
            return to.replace(':splat', path.slice(start.length))
        }
    }
    return null
}

test('the old addresses of the documentation move to docs.jaamd.org, and no other does', () => {
    assert.equal(movedTo('/docs'), 'https://docs.jaamd.org/jaamd')
    assert.equal(movedTo('/docs/'), 'https://docs.jaamd.org/jaamd')
    assert.equal(movedTo('/docs/jaamd/styling/markup'), 'https://docs.jaamd.org/jaamd/styling/markup')
    assert.equal(movedTo('/docs/llms.txt'), 'https://docs.jaamd.org/llms.txt')
    assert.equal(movedTo('/jaad'), 'https://docs.jaamd.org/site')
    assert.equal(movedTo('/jaad/old/page'), 'https://docs.jaamd.org/site')

    for (const kept of ['/', '/llms.txt', '/docsearch', '/jaadx', '/blog/']) {
        assert.equal(movedTo(kept), null, kept)
    }
})

test('robots.txt names no sitemap the build does not write', () => {
    for (const [, path] of site.read('robots.txt').matchAll(/^Sitemap:\s*https:\/\/jaamd\.org\/(\S+)/gm)) {
        assert.ok(site.files.includes(path), path)
    }
})

test('every internal link points at a built page', () => {
    assert.deepEqual(site.brokenLinks(), [])
})
