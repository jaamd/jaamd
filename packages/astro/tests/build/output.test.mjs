/**
 * The fixture, run once per processor. A green `astro build` proves nothing:
 * JAAMD only warns when it cannot register its plugins. What each plugin writes
 * is for core's tests.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openBuild } from '../../../../tests/dist.mjs'

const site = openBuild(fileURLToPath(new URL('../fixture/dist', import.meta.url)))
const html = site.read('index.html')
const css = site.cssOf('index.html')

/** The rendered Markdown: Astro gives no ids to what is around it. */
const article = html.match(/<article class="jaamd-content"[^>]*>[\s\S]*<\/article>/)?.[0] ?? ''

const headings = [...article.matchAll(/<h[1-6]([^>]*)>([\s\S]*?)<\/h[1-6]>/g)].map(([, attributes, content]) => {
    return { id: /\sid="([^"]+)"/.exec(attributes)?.[1], content }
})

test('every block of the Markdown is rendered', () => {
    const blocks = [
        'markdown-alert',
        'jaamd-code-tabs',
        'jaamd-toc',
        'jaamd-spoiler',
        'jaamd-steps',
        'jaamd-file-tree',
        'jaamd-table-wrapper',
    ]

    for (const name of blocks) {
        assert.match(article, new RegExp(`<\\w+ class="${name}[" ]`), `${name}: its plugin did not run`)
    }
})

test('every heading has an id, and a link to it', () => {
    assert.ok(headings.length > 0)

    for (const { id, content } of headings) {
        assert.ok(id, `no id on "${content}"`)
        assert.ok(content.includes(`class="jaamd-heading-link" href="#${id}"`), `no link to #${id}`)
    }
})

test('every entry of the table of contents leads to a heading', () => {
    const toc = article.match(/<nav class="jaamd-toc"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? ''
    const targets = [...toc.matchAll(/href="#([^"]+)"/g)].map((match) => {
        return match[1]
    })
    const ids = headings.map((heading) => {
        return heading.id
    })

    assert.ok(targets.length > 0)
    for (const target of targets) {
        assert.ok(ids.includes(target), `no heading has the id "${target}"`)
    }
})

// Astro reads raw nodes as text when a heading mentions frontmatter: the link's markup would be in it.
test('the links stay out of the text getHeadings() returns', () => {
    const json = html.match(/<script type="application\/json" id="fixture-headings">([\s\S]*?)<\/script>/)?.[1]
    const texts = JSON.parse(json ?? '[]').map((heading) => {
        return heading.text
    })

    assert.ok(texts.includes('Headings that mention frontmatter'))
    assert.doesNotMatch(texts.join('\n'), /<|jaamd-heading-link/)
})

test('the page links the variables, the styles of the Markdown and the two colour schemes of the code', () => {
    assert.match(css, /--jaamd-color-fg:/)
    assert.match(css, /\.jaamd-content/)
    // Without these rules a dual theme leaves the code with no colour at all.
    assert.match(css, /var\(--shiki-light\)/)
    assert.match(css, /var\(--shiki-dark\)/)
})

test('the code is highlighted, and the client script is on the page', () => {
    assert.match(html, /class="[^"]*astro-code/)
    assert.match(html, /<script[^>]+type="module"/)
})
