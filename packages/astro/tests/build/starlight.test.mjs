/** The Starlight fixture, run once per processor: JAAMD's blocks in its pages, and its own features untouched. */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openBuild } from '../../../../tests/dist.mjs'

const site = openBuild(fileURLToPath(new URL('../fixture-starlight/dist', import.meta.url)))

const countOf = (text, pattern) => {
    return (text.match(pattern) ?? []).length
}

for (const [name, page] of [
    ['Markdown', 'index.html'],
    ['MDX', 'mdx/index.html'],
]) {
    describe(`a page in ${name}`, () => {
        const html = site.read(page)

        test("has JAAMD's blocks", () => {
            assert.match(html, /class="markdown-alert markdown-alert-warning"/)
            assert.equal(countOf(html, /class="jaamd-code-tab-panel"/g), 2)
            assert.match(html, /<nav class="jaamd-toc" aria-label="On this page">/)
            assert.match(html, /<span class="jaamd-spoiler">did it<\/span>/)
            assert.match(html, /<ol class="jaamd-steps" role="list">/)
            assert.match(html, /<li data-type="folder">public\/<\/li>/)
        })

        test('keeps the asides, and the directives nobody claims as they are written', () => {
            assert.match(html, /<aside aria-label="Note" class="starlight-aside starlight-aside--note">/)
            assert.match(html, /such as :name or 10:30, reads as written/)
        })

        test('leaves anchors, tables and code blocks to Starlight', () => {
            assert.equal(countOf(html, /class="sl-anchor-link"/g), 2)
            assert.equal(countOf(html, /<div class="expressive-code"/g), 4)
            assert.doesNotMatch(html, /jaamd-heading-link|jaamd-table-wrapper/)
        })
    })
}

test("the page gets the styles of JAAMD's blocks, and none for its Markdown", () => {
    const css = site.cssOf('index.html')
    assert.match(css, /\.sl-markdown-content \.jaamd-code-tabs|\.sl-markdown-content\{[^}]*& ?\.jaamd-code-tabs/)
    assert.doesNotMatch(css, /\.jaamd-content/)
})

test("the site's stylesheets come after JAAMD's", () => {
    const css = site.cssOf('index.html')
    const ours = css.indexOf('--jaamd-alert-note-bg')
    const theirs = css.lastIndexOf('border-radius:1rem')
    assert.ok(ours !== -1 && theirs > ours, `JAAMD's at ${ours}, the site's at ${theirs}`)
})

test("the client script enhances Starlight's content", () => {
    const scripts = [...site.read('index.html').matchAll(/<script type="module" src="\/([^"]+)"/g)].map((match) => {
        return site.read(match[1])
    })
    assert.ok(
        scripts.some((script) => {
            return script.includes('.sl-markdown-content')
        }),
    )
})
