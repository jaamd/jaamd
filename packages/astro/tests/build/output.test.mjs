/**
 * Post-build assertions on the fixture, run once per processor. A green
 * `astro build` proves nothing: jaamd only warns when it cannot register its plugins.
 */

import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const DIST = fileURLToPath(new URL('../fixture/dist', import.meta.url))
const PAGE = join(DIST, 'index.html')

assert.ok(existsSync(PAGE), `${PAGE} was not built: run the fixture build first`)

const html = readFileSync(PAGE, 'utf8')

// Stylesheets the page actually links, concatenated.
const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)]
    .map((m) => {
        return join(DIST, m[1].replace(/^\//, ''))
    })
    .filter(existsSync)
    .map((f) => {
        return readFileSync(f, 'utf8')
    })
    .join('\n')

/** One test per check; the hint says where to look when it fails. */
const check = (name, condition, hint) => {
    test(name, () => {
        assert.ok(condition, hint)
    })
}

const countOf = (re) => {
    return (html.match(re) ?? []).length
}

// ─── remark plugins actually ran ─────────────────────────────────────────────

for (const type of ['note', 'tip', 'important', 'warning', 'caution']) {
    check(
        `alert: ${type}`,
        html.includes(`markdown-alert-${type}`),
        'remarkAlert did not run; check the markdown.processor detection in index.ts',
    )
}

check(
    'code-tabs: container rendered',
    html.includes('class="jaamd-code-tabs"'),
    'remarkCodeTabs did not run; remark-directive may not be registered before it',
)

check(
    'code-tabs: one panel per code block',
    countOf(/class="jaamd-code-tab-panel/g) === 3,
    'expected the 3 tabs authored in tests/fixture/src/content/showcase.md',
)

// ─── accessibility wiring the client script relies on ────────────────────────

check(
    'code-tabs: tabs linked to panels',
    countOf(/aria-controls="jaamd-tabs-[a-z0-9]+-panel-\d+"/g) === 3,
    'each tab must reference its panel via aria-controls',
)

check(
    'code-tabs: panels linked back to tabs',
    countOf(/aria-labelledby="jaamd-tabs-[a-z0-9]+-tab-\d+"/g) === 3,
    'each panel must reference its tab via aria-labelledby',
)

check(
    'code-tabs: exactly one tab pre-selected',
    countOf(/role="tab" aria-selected="true"/g) === 1,
    'the first tab, and only the first, should start selected',
)

check(
    'code-tabs: roving tabindex in the markup',
    countOf(/tabindex="-1"/g) === 2,
    'unselected tabs must be removed from the tab order',
)

check(
    'spoiler: the directive renders the class the client selects on',
    html.includes('<span class="jaamd-spoiler">'),
    ':spoiler[…] must become a span with the jaamd-spoiler class',
)

// ─── declared table of contents ──────────────────────────────────────────────

const tocNav = html.match(/<nav class="jaamd-toc"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? ''

check(
    'toc: nav landmark rendered',
    /<nav class="jaamd-toc" aria-label="[^"]+"/.test(tocNav),
    'remarkToc did not run; it must be registered after remark-directive',
)

check(
    'toc: label rendered as a paragraph',
    tocNav.includes('<p class="jaamd-toc-title">'),
    'the label must not become a heading; it would show up in getHeadings()',
)

check(
    "toc: author's list left intact",
    tocNav.includes('<ul>') && tocNav.includes('<ul>\n<li><a href="#third-level"'),
    'the nested list should pass through untouched',
)

// Every entry has to land somewhere.
const tocTargets = [...tocNav.matchAll(/href="#([^"]+)"/g)].map((m) => {
    return m[1]
})
const dangling = tocTargets.filter((id) => {
    return !html.includes(`id="${id}"`)
})

check(
    `toc: all ${tocTargets.length} anchors resolve`,
    tocTargets.length > 0 && dangling.length === 0,
    `no element carries the id(s): ${dangling.join(', ') || '(none found: the TOC is empty)'}`,
)

// Scoped to the markdown: the site chrome around it is not Astro's to slug.
const article = html.match(/<article class="jaamd-content"[^>]*>[\s\S]*<\/article>/)?.[0] ?? ''

check(
    'every markdown heading carries an id',
    article !== '' &&
        [...article.matchAll(/<h[1-6](\s[^>]*)?>/g)].every((m) => {
            return /\sid="/.test(m[0])
        }),
    'a heading without an id cannot be linked from a TOC',
)

check(
    'toc: scroll offset applies to every heading level',
    css.includes('scroll-margin-top:var(--jaamd-scroll-margin-top,80px)') ||
        css.includes('scroll-margin-top: var(--jaamd-scroll-margin-top, 80px)'),
    'anchored h3-h6 would land flush with the viewport top',
)

check(
    'toc: heading-link hover covers h3-h6',
    css.includes('h6:hover .jaamd-heading-link') ||
        /:is\(h1,h2,h3,h4,h5,h6\)\{[^}]*&:hover \.jaamd-heading-link\{/.test(css),
    'the anchor icon stays invisible on the deeper levels',
)

// ─── markup that does not wait for the client script ─────────────────────────

check(
    'tables: wrapped at build',
    countOf(/<table/g) > 0 && countOf(/<div class="jaamd-table-wrapper">\s*<table/g) === countOf(/<table/g),
    'the table wrapper plugin did not run; check the hast/rehype registration in index.ts',
)

check(
    'heading links: one per markdown heading, pointing at its id',
    article !== '' &&
        [...article.matchAll(/<h[1-6][^>]*\sid="([^"]+)"[^>]*>[\s\S]*?<\/h[1-6]>/g)].every((m) => {
            return m[0].includes(`class="jaamd-heading-link" href="#${m[1]}"`)
        }),
    "the heading link plugin did not run, or its id disagrees with Astro's",
)

// What getHeadings() returned, as the fixture page writes it.
const headings = JSON.parse(
    html.match(/<script type="application\/json" id="fixture-headings">([\s\S]*?)<\/script>/)?.[1] ?? '[]',
)

check(
    'heading links: out of the heading text Astro records',
    headings.some((heading) => {
        return heading.text === 'Headings that mention frontmatter'
    }) &&
        headings.every((heading) => {
            return !heading.text.includes('<') && !heading.text.includes('jaamd-heading-link')
        }),
    "the anchor's markup reached getHeadings(): Astro reads raw nodes as text when a heading mentions frontmatter",
)

check(
    'heading links: hidden outside the wrapper',
    /(^|\})\.jaamd-heading-link\{display:none\}/.test(css),
    'anchors emitted for markdown outside .jaamd-content would show unstyled',
)

check(
    'code-tabs: every panel shown without scripting',
    /@media \(?scripting:\s*none\)?/.test(css),
    'with scripting off only the first tab would be reachable',
)

check(
    'copy button: state driven by CSS',
    css.includes('[data-copied=true]') || css.includes('[data-copied="true"]'),
    'the copied icon would never show',
)

// ─── the rest of the pipeline still ships ────────────────────────────────────

check(
    'syntax highlighting applied',
    /class="[^"]*(astro-code|shiki)/.test(html),
    'Shiki did not highlight; check shikiConfig merging',
)

check(
    'stylesheet linked',
    /<link[^>]+rel="stylesheet"/.test(html),
    'no stylesheet reached the page; the CSS import chain is broken',
)

check('markdown styles shipped', css.includes('--jaamd-'), 'markdown.css did not reach the linked stylesheets')

// Per-element sizes are opt-in fallbacks: a minifier dropping them goes
// unnoticed until someone sets one.
check(
    'per-element font size tokens shipped',
    css.includes('--jaamd-font-size-h1') && css.includes('--jaamd-font-size-code-block'),
    'the font-size fallbacks did not survive into the built CSS',
)

// In dual mode Shiki only sets --shiki-light/--shiki-dark; without these rules
// code renders with no colour at all.
check(
    'dual-theme code colours shipped',
    css.includes('var(--shiki-light)') && css.includes('var(--shiki-dark)'),
    'shiki-dual.css did not reach the CSS; inject it at the page-ssr stage, not page',
)

check(
    'client enhancements bundled',
    /<script[^>]+type="module"/.test(html),
    'the injected page script did not make it into the build',
)
