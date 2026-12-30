/** The classes in `markup.ts` and the selectors of the stylesheet are one list. */

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { CLASS } from '../src/markup.ts'

const PARTS = fileURLToPath(new URL('../src/styles/parts', import.meta.url))
const css = readdirSync(PARTS)
    .map((file) => {
        return readFileSync(join(PARTS, file), 'utf8')
    })
    .join('\n')
    // Comments name classes too.
    .replace(/\/\*[\s\S]*?\*\//g, '')

const styled = new Set(
    [...css.matchAll(/\.((?:jaamd|markdown-alert)[\w-]*)/g)].map((m) => {
        return m[1]
    }),
)
const declared = new Set<string>(Object.values(CLASS))

test('the stylesheet styles no class the contract does not declare', () => {
    const alertTypes = /^markdown-alert-(note|tip|important|warning|caution)$/
    const unknown = [...styled].filter((name) => {
        return !declared.has(name) && !alertTypes.test(name)
    })
    assert.deepEqual(unknown, [])
})

test('every declared class has a rule', () => {
    // Styled through their button, or carried for other stylesheets.
    const unstyled = new Set<string>([CLASS.alertIcon])
    const missing = [...declared].filter((name) => {
        return !styled.has(name) && !unstyled.has(name)
    })
    assert.deepEqual(missing, [])
})

test('no selector is left without the jaamd prefix', () => {
    const bare = [...css.matchAll(/[\s&>+~(]\.([a-z][\w-]*)/g)]
        .map((m) => {
            return m[1]
        })
        .filter((name) => {
            return !/^(jaamd|markdown-alert|octicon|astro-code|shiki|expressive-code|footnotes|data-footnote|sr-only|task-list-item)/.test(
                name,
            )
        })
    assert.deepEqual([...new Set(bare)], [])
})

// Tailwind's preflight, and resets like it, set `margin: 0` on every element.
test('the lightbox sets its own margin, so a reset cannot pin it to a corner', () => {
    const rule = css.match(/\.jaamd-lightbox\s*\{([^}]*)/)?.[1] ?? ''
    assert.match(rule, /(^|;|\s)margin:\s*auto\s*;/)
})

test("the keyboard does not stop on the anchor of the footnotes' hidden title", () => {
    assert.match(css, /\.sr-only \.jaamd-heading-link\s*\{\s*display:\s*none/)
})

const RULES = {
    'an anchor of Markdown outside the wrapper stays hidden': /(^|\})\s*\.jaamd-heading-link\s*\{\s*display:\s*none/,
    'an anchor shows on the hover of every heading':
        /& :is\(h1, h2, h3, h4, h5, h6\)\s*\{[^}]*&:hover \.jaamd-heading-link\s*\{\s*opacity/,
    'an anchored heading rests below the top, at every level':
        /& :is\(h1, h2, h3, h4, h5, h6\)\s*\{[^}]*scroll-margin-top:/,
    'a copied block shows the tick': /&\[data-copied='true'\] \.jaamd-copied-icon\s*\{\s*display:\s*inline/,
    'each heading and a code block take a size of their own':
        /--jaamd-font-size-code-block(?=[\s\S]*--jaamd-font-size-h1)(?=[\s\S]*--jaamd-font-size-h6)/,
    // A browser that does not know `scripting` skips the rule: the hidden state cannot depend on it.
    'without scripting every tab panel shows':
        /@media \(scripting: none\)\s*\{[^@]*\.jaamd-code-tab-panel\s*\{\s*display:\s*block/,
    'without scripting a spoiler is readable':
        /@media \(scripting: none\)\s*\{\s*& \.jaamd-spoiler\s*\{\s*background-color:\s*var\(--jaamd-spoiler-revealed-bg\)/,
}

for (const [what, rule] of Object.entries(RULES)) {
    test(what, () => {
        assert.match(css, rule)
    })
}
