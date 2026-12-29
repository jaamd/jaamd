import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { themes } from '@jaamd/core/themes'
import { allCss, brokenLinks, pngSize, readBuilt } from '../../tests/dist.mjs'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const page = (relative) => {
    return readBuilt(DIST, relative)
}

const home = () => {
    return page('index.html')
}

test('the home page opens on the wordmark and the tagline', () => {
    assert.match(home(), /<title>JAAMD<\/title>/)
    assert.match(home(), /class="hero-wordmark">JAAMD</)
    assert.match(home(), /Markdown, refined\./)
})

test('the preview is rendered at build by JAAMD, so it shows without scripts', () => {
    const preview = home().match(/<article id="preview"[\s\S]*?<\/article>/)?.[0] ?? ''
    assert.match(preview, /class="jaamd-content landing-preview themed"/)
    assert.match(preview, /markdown-alert markdown-alert-tip/)
    assert.match(preview, /class="jaamd-code-tabs"/)
    assert.match(preview, /class="jaamd-table-wrapper"/)
    assert.match(preview, /class="jaamd-spoiler"/)
    assert.match(preview, /<h2 id="install">Install<a class="jaamd-heading-link" href="#install"/)
})

/** The radio buttons that choose the theme of the preview. */
const swatches = () => {
    return [...home().matchAll(/<input type="radio"[^>]*>/g)].map((match) => {
        return match[0]
    })
}

test('each theme of the preview has a name, and the first is chosen', () => {
    const [first, ...others] = swatches()
    assert.match(first, /aria-label="Default"[^>]*\schecked/)
    for (const swatch of others) {
        assert.match(swatch, /aria-label="[^"]+"/)
        assert.doesNotMatch(swatch, /\schecked/)
    }
})

test('every JAAMD theme can dress the preview, and only the preview', () => {
    const css = allCss(DIST)
    const slugs = swatches().map((swatch) => {
        return swatch.match(/data-jaamd-theme="([^"]+)"/)?.[1]
    })
    assert.equal(slugs[0], 'default')
    assert.equal(slugs.length, themes.length + 1)
    for (const slug of slugs.slice(1)) {
        assert.match(css, new RegExp(`\\.themed\\[data-jaamd-theme='${slug}'\\]`), slug)
    }

    // The blog's JAAMD sets its variables on the whole page; the preview's own
    // stylesheet declares every one of them on the preview, so none reaches it.
    const previewStyle = [...home().matchAll(/<style>([\s\S]*?)<\/style>/g)]
        .map((match) => {
            return match[1]
        })
        .find((style) => {
            return style.includes(".themed[data-jaamd-theme='")
        })
    assert.ok(previewStyle, 'the preview has a stylesheet of its own')
    assert.doesNotMatch(previewStyle, /(^|[^-\w])html\.dark\s*\{[^}]*--jaamd-/m, 'a JAAMD rule left on the whole page')
})

test('Rosé Pine Moon, whose light side is Rosé Pine Dawn, shows its dark side on a light page too', () => {
    const moon = swatches().find((swatch) => {
        return swatch.includes('data-jaamd-theme="rose-pine-moon"')
    })
    assert.match(moon ?? '', /data-mode="dark"/)
    assert.match(home(), /\.themed\[data-jaamd-theme='rose-pine-moon'\]\[data-mode='dark'\]\s*\{/)
})

test('the blog lists each post with its description, and each post leads back to it', () => {
    assert.match(home(), /<a href="\/blog\/">Blog<\/a>/)

    const index = page('blog/index.html')
    assert.match(index, /<title>Blog \| JAAMD<\/title>/)
    assert.match(index, /class="blog-item-title" href="\/blog\/jaamd-1-2\/"/)
    assert.match(index, /<p>JAAB turns a folder of Markdown into a blog/)

    const post = page('blog/jaamd-1-2/index.html')
    assert.match(post, /<link rel="canonical" href="https:\/\/jaamd\.org\/blog\/jaamd-1-2\/">/)
    assert.match(post, /class="blog-back" href="\/blog\/"/)
    assert.equal(post.match(/<title>/g)?.length, 1)
})

test("each post, and the blog's index, has a card of the site's drawing", () => {
    const post = page('blog/jaamd-1-2/index.html')
    assert.match(post, /<meta property="og:image" content="https:\/\/jaamd\.org\/blog\/jaamd-1-2\.png">/)

    assert.deepEqual(pngSize(DIST, 'blog/jaamd-1-2.png'), { width: 1200, height: 630 })
    assert.deepEqual(pngSize(DIST, 'blog/index.png'), { width: 1200, height: 630 })
})

const section = (name) => {
    return home().match(new RegExp(`<section class="${name}"[\\s\\S]*?</section>`))?.[0] ?? ''
}

const copied = (html) => {
    return [...html.matchAll(/data-copy="([^"]+)"/g)].map((match) => {
        return match[1]
    })
}

test('the hero offers one command', () => {
    assert.deepEqual(copied(section('hero')), ['npx astro add @jaamd/astro'])
})

test('the packages name each package and link to its documentation', () => {
    const packages = section('packages')
    assert.match(packages, />@jaamd\/astro</)
    assert.match(packages, />@jaamd\/react</)
    assert.match(packages, />@jaamd\/core</)
    assert.match(packages, /href="https:\/\/docs\.jaamd\.org\/jaamd"/)
    assert.match(packages, /href="https:\/\/docs\.jaamd\.org\/react"/)
    assert.match(packages, /href="https:\/\/docs\.jaamd\.org\/jaamd\/advanced\/other-frameworks"/)
})

test('the sites built on JAAMD come after the packages, with one create command', () => {
    const builtOn = section('built-on')
    assert.ok(home().indexOf('class="packages"') < home().indexOf('class="built-on"'))
    assert.match(builtOn, />JAAD</)
    assert.match(builtOn, />JAAB</)
    assert.match(builtOn, /href="https:\/\/docs\.jaamd\.org\/site"/)
    assert.match(builtOn, /href="https:\/\/docs\.jaamd\.org\/site\/getting-started\/posts"/)
    assert.deepEqual(copied(builtOn), ['npm create @jaamd@latest'])

    // One picture for each mode: lazy, so the hidden one is never fetched.
    const pictures = [...builtOn.matchAll(/<img\b[^>]*>/g)].map((match) => {
        return match[0]
    })
    const modes = pictures.map((picture) => {
        assert.match(picture, /loading="lazy"/)
        return picture.match(/class="(light|dark)-only"/)?.[1]
    })
    assert.deepEqual(modes, ['light', 'dark', 'light', 'dark'])
})

test('without scripts, the editor shows the pane its pressed button names', () => {
    const editor = home().match(/<landing-editor\b[^>]*>/)?.[0] ?? ''
    const shown = editor.match(/\sdata-show="([^"]+)"/)?.[1]

    const tabs = home().match(/<div class="editor-tabs[\s\S]*?<\/div>/)?.[0] ?? ''
    const pressed = [...tabs.matchAll(/<button\b[^>]*>/g)]
        .map((match) => {
            return match[0]
        })
        .filter((button) => {
            return button.includes('aria-pressed="true"')
        })
        .map((button) => {
            return button.match(/\sdata-show="([^"]+)"/)?.[1]
        })

    assert.ok(shown, 'the editor shows no pane')
    assert.deepEqual(pressed, [shown])
})

test('without scripts, the copy buttons and the choice of a theme are gone', () => {
    const css = allCss(DIST)
    const noScripts = css.match(/@media \(?scripting:\s*none\)?\s*\{([\s\S]*?\})\s*\}/g) ?? []
    const rules = noScripts.join('\n')

    assert.match(rules, /\.copy-button,[^{}]*\.editor-themes\s*\{\s*display:\s*none/)
})

test("the editor's pane switch on a phone is named for what it switches", () => {
    const tabs = home().match(/<div class="editor-tabs[^>]*>/)?.[0] ?? ''
    assert.match(tabs, /role="group"/)
    assert.match(tabs, /aria-label="Editor pane"/)
})

test('llms.txt points agents at the documentation', () => {
    assert.match(page('llms.txt'), /https:\/\/docs\.jaamd\.org\/llms\.txt/)
    assert.match(page('llms.txt'), /https:\/\/jaamd\.org\/blog\/llms\.txt/)
})

test('a wrong url gets the site page, which names no url of its own', () => {
    const notFound = page('404.html')
    assert.match(notFound, /<title>404 \| JAAMD<\/title>/)
    assert.doesNotMatch(notFound, /rel="canonical"|property="og:url"/)
    assert.match(notFound, /<meta name="robots" content="noindex">/)
    assert.match(home(), /<link rel="canonical" href="https:\/\/jaamd\.org\/">/)
})

test('robots.txt names no sitemap the build does not write', () => {
    for (const [, url] of page('robots.txt').matchAll(/^Sitemap:\s*(\S+)/gm)) {
        assert.ok(existsSync(join(DIST, new URL(url).pathname)), url)
    }
})

test('every internal link points at a built page', () => {
    assert.deepEqual(brokenLinks(DIST), [])
})
