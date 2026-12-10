import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { TEMPLATES } from '../../packages/create/templates.mjs'
import { allCss, brokenLinks, readBuilt } from '../../tests/dist.mjs'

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
    assert.match(preview, /class="jaamd-content landing-preview"/)
    assert.match(preview, /markdown-alert markdown-alert-tip/)
    assert.match(preview, /class="jaamd-code-tabs"/)
    assert.match(preview, /class="jaamd-table-wrapper"/)
    assert.match(preview, /class="jaamd-spoiler"/)
    assert.match(preview, /<h2 id="install">Install<a class="jaamd-heading-link" href="#install"/)
})

test('every JAAMD theme can dress the preview, and only the preview', () => {
    const css = allCss(DIST)
    const options = [...home().matchAll(/<option value="([^"]+)"/g)].map((m) => {
        return m[1]
    })
    assert.equal(options[0], 'default')
    for (const slug of options.slice(1)) {
        assert.match(css, new RegExp(`\\.landing-preview\\[data-jaamd-theme='${slug}'\\]`), slug)
    }

    // The blog's JAAMD sets its variables on the whole page; the preview's own
    // stylesheet declares every one of them on the preview, so none reaches it.
    const previewStyle = [...home().matchAll(/<style>([\s\S]*?)<\/style>/g)]
        .map((match) => {
            return match[1]
        })
        .find((style) => {
            return style.includes(".landing-preview[data-jaamd-theme='")
        })
    assert.ok(previewStyle, 'the preview has a stylesheet of its own')
    assert.doesNotMatch(previewStyle, /(^|[^-\w])html\.dark\s*\{[^}]*--jaamd-/m, 'a JAAMD rule left on the whole page')
})

test('Rosé Pine Moon, whose light side is Rosé Pine Dawn, shows its dark side on a light page too', () => {
    const page = home()
    assert.match(page, /<option value="rose-pine-moon" data-mode="dark">/)
    assert.match(page, /\.landing-preview\[data-jaamd-theme='rose-pine-moon'\]\[data-mode='dark'\]\s*\{/)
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

const startSection = () => {
    return home().match(/<section class="start"[\s\S]*?<\/section>/)?.[0] ?? ''
}

test('each thing to build names its project and links to its documentation', () => {
    const start = startSection()
    for (const name of ['@jaamd/astro', 'JAAD', 'JAAB']) {
        assert.match(start, new RegExp(`>${name}<`))
    }
    assert.match(start, /href="https:\/\/docs\.jaamd\.org\/jaamd"/)
    assert.match(start, /href="https:\/\/docs\.jaamd\.org\/jaad"/)
    assert.match(start, /href="https:\/\/docs\.jaamd\.org\/jaab"/)
})

test('what is not released yet is a tab that cannot be opened, with no panel', () => {
    const start = startSection()
    assert.match(
        start,
        /<button[^>]*id="start-tab-react"[^>]*disabled[^>]*>\s*React\s*<span class="start-soon">soon<\/span>/,
    )
    assert.doesNotMatch(start, /id="start-react"/)
})

test('each thing to build starts with one command, for npm and for pnpm', () => {
    const commands = [...startSection().matchAll(/data-copy="([^"]+)"/g)].map((match) => {
        return match[1]
    })

    assert.deepEqual(commands, [
        'npx astro add @jaamd/astro',
        'pnpm astro add @jaamd/astro',
        'npm create @jaamd@latest my-docs -- --template docs',
        'pnpm create @jaamd my-docs --template docs',
        'npm create @jaamd@latest my-blog -- --template blog',
        'pnpm create @jaamd my-blog --template blog',
        'npm create @jaamd@latest my-site -- --template docs-blog',
        'pnpm create @jaamd my-site --template docs-blog',
    ])
})

test("each command names a template of @jaamd/create, and that template's default directory", () => {
    const creates = [...startSection().matchAll(/data-copy="[^"]*create @jaamd\S* (\S+) (?:-- )?--template (\S+)"/g)]
    assert.ok(creates.length > 0, 'the landing offers no create command')

    for (const [command, dir, template] of creates) {
        assert.ok(Object.hasOwn(TEMPLATES, template), `${command}: no template ${template}`)
        assert.equal(dir, TEMPLATES[template].dir, command)
    }
})

test('each tab controls a panel that exists', () => {
    const start = startSection()
    const controlled = [...start.matchAll(/role="tab"[^>]*aria-controls="([^"]+)"/g)].map((match) => {
        return match[1]
    })
    const panelIds = [...start.matchAll(/<div class="start-panel"[^>]*\sid="([^"]+)"/g)].map((match) => {
        return match[1]
    })

    assert.ok(controlled.length > 0, 'the landing has no tabs')
    assert.deepEqual(controlled, panelIds)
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

test('the Astro integration is the choice shown first; the others wait for their tab', () => {
    const start = startSection()
    const selected = [...start.matchAll(/id="start-tab-([^"]+)"[^>]*aria-selected="true"/g)].map((match) => {
        return match[1]
    })
    const panels = [...start.matchAll(/<div class="start-panel"[^>]*>/g)].map((match) => {
        return match[0]
    })

    assert.deepEqual(selected, ['astro'])
    assert.equal(panels.length, 4)
    assert.doesNotMatch(panels[0], /\shidden/)
    for (const panel of panels.slice(1)) {
        assert.match(panel, /\shidden/)
    }
})

test('without scripts, every choice shows and the buttons that cannot work are gone', () => {
    const css = allCss(DIST)
    const noScripts = css.match(/@media \(?scripting:\s*none\)?\s*\{([\s\S]*?\})\s*\}/g) ?? []
    const rules = noScripts.join('\n')

    assert.match(
        rules,
        /\.start-choices,\.start \.run-bar\{display:none\}|\.start-choices,\s*\.start \.run-bar\s*\{\s*display:\s*none/,
    )
    assert.match(rules, /\.start-panel\[hidden\]\{display:block\}|\.start-panel\[hidden\]\s*\{\s*display:\s*block/)
    assert.match(rules, /\.copy-button\{display:none\}|\.copy-button\s*\{\s*display:\s*none/)
})

test("the editor's pane switch on a phone is named for what it switches", () => {
    assert.match(home(), /<div class="editor-tabs segmented" role="group" aria-label="Editor pane">/)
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
