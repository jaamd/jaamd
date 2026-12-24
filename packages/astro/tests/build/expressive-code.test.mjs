/** The fixture with Expressive Code, run once per processor: each side keeps its own work on a code block. */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { pageCss, readBuilt } from '../../../../tests/dist.mjs'

const DIST = fileURLToPath(new URL('../fixture-expressive-code/dist', import.meta.url))

const html = readBuilt(DIST, 'index.html')

/** The markup of each tab panel, in order. */
const panels = html.split('class="jaamd-code-tab-panel"').slice(1)

const countOf = (text, pattern) => {
    return (text.match(pattern) ?? []).length
}

test('Expressive Code draws every block', () => {
    assert.equal(countOf(html, /<pre\b/g), 4)
    assert.equal(countOf(html, /<div class="expressive-code"/g), 4)
    assert.doesNotMatch(html, /astro-code/)
})

test('code tabs hold one frame each, titled by the label of its block', () => {
    const labels = [...html.matchAll(/role="tab"[^>]*>([^<]+)<\/button>/g)].map((match) => {
        return match[1]
    })

    assert.deepEqual(labels, ['npm', 'Config', 'ts'])
    assert.equal(panels.length, 3)
    for (const panel of panels) {
        assert.equal(countOf(panel, /<div class="expressive-code"/g), 1)
    }
})

test('the annotations after a label reach Expressive Code', () => {
    const [, config, titled] = panels
    assert.match(config, /class="ec-line highlight mark"/)
    assert.match(config, /<mark>/)
    assert.match(titled, /<span class="title">types\.ts<\/span>/)
})

// `enhance()` leaves out every `pre` inside `.expressive-code`: the button has to be there.
test('each frame brings its own copy button', () => {
    for (const frame of html.split('<div class="expressive-code"').slice(1)) {
        assert.match(frame, /<div class="copy">[\s\S]*?<button[^>]+data-code=/)
    }
})

test("JAAMD's block styles stop at the frames", () => {
    const css = pageCss(DIST, 'index.html')
    assert.match(css, /& pre:not\(:where\(\.expressive-code \*\)\)\{/)
    assert.doesNotMatch(css, /& pre( code)?\{/)
})
