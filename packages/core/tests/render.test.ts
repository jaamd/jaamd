/** The HTML the plugins write as strings: whatever an author types stays text. */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { codeTabsHtml, tocOpenHtml } from '../src/render.ts'

const HOSTILE = `"><script>alert('x')</script>&`

test('a table of contents escapes its title and its name', () => {
    const titled = tocOpenHtml(HOSTILE, 'Contents')
    assert.doesNotMatch(titled, /<script/)
    assert.match(titled, /<p class="jaamd-toc-title">&quot;&gt;&lt;script&gt;/)

    const untitled = tocOpenHtml('', HOSTILE)
    assert.doesNotMatch(untitled, /<script/)
    assert.match(untitled, /aria-label="&quot;&gt;&lt;script&gt;/)
})

test('code tab labels are text', () => {
    const tabs = codeTabsHtml('jaamd-tabs-x', [HOSTILE, 'pnpm'])
    assert.doesNotMatch(tabs.open, /<script/)
    assert.match(tabs.open, /&lt;script&gt;alert\(&#39;x&#39;\)&lt;\/script&gt;&amp;/)
})
