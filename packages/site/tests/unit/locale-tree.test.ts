import assert from 'node:assert/strict'
import { test } from 'node:test'
import { temporaryTree } from '../../../../tests/tree.ts'
import { resolveLocaleTree } from '../../src/content/locale-tree.ts'

interface TreeOptions {
    lang?: string
    pinned?: string[] | false
}

/** The languages of a `docs` directory that holds `files`. */
const localesOf = (files: string[], { lang = 'en', pinned }: TreeOptions = {}) => {
    const tree = files.map((file) => {
        return [`docs/${file}`, '# Page']
    })
    return resolveLocaleTree({
        root: temporaryTree(Object.fromEntries(tree)),
        dir: './docs',
        pinned,
        lang,
        content: 'documentation',
        remedy: 'Move every page under a language directory.',
    })
}

// ── Detection ────────────────────────────────────────────────────────────────

test('two language directories make a tree localised', () => {
    assert.deepEqual(localesOf(['it/02-guide/01-setup.md', 'en/01-intro.md']), ['en', 'it'])
})

test('a directory written with capitals is found, and its code is in lower case', () => {
    const files = ['en/01-intro.md', 'pt-BR/01-intro.md', 'zh-Hans/01-intro.md']
    assert.deepEqual(localesOf(files), ['en', 'pt-br', 'zh-hans'])
})

test('a tree with no language directories is in one language', () => {
    assert.deepEqual(localesOf(['01-intro.md', '02-guides/01-setup.md']), [])
})

// One directory that happens to read as a language is far more likely to be a
// chapter, an "IT" section, than a translation of nothing.
test('a single language directory counts only when lang names it, whatever its case', () => {
    assert.deepEqual(localesOf(['it/01-guida.md', '01-intro.md']), [])
    assert.deepEqual(localesOf(['en/01-intro.md', 'en/02-guides/01-setup.md']), ['en'])
    assert.deepEqual(localesOf(['pt-br/01-intro.md'], { lang: 'pt-BR' }), ['pt-br'])
})

// The tree stays localised, so `en/` keeps being stripped and no url moves.
test('a language with no Markdown, or with hidden pages alone, is left out', () => {
    assert.deepEqual(localesOf(['en/01-intro.md', 'it/.drafts/01-intro.md', 'fr/notes.txt']), ['en'])
})

test('a missing directory has no languages, pinned or not', () => {
    assert.deepEqual(localesOf([]), [])
    assert.deepEqual(localesOf([], { pinned: ['en', 'it'] }), [])
})

// ── The locales option ───────────────────────────────────────────────────────

test('locales: false leaves even a localised tree as it is', () => {
    assert.deepEqual(localesOf(['en/01-a.md', 'it/01-a.md'], { pinned: false }), [])
})

test('a pinned list wins over detection, whatever its case and order', () => {
    const files = ['en/01-a.md', 'fr/01-a.md', 'pt-BR/01-a.md']
    assert.deepEqual(localesOf(files, { pinned: ['pt-BR', 'EN'] }), ['en', 'pt-br'])
})

// ── The mixed tree ───────────────────────────────────────────────────────────

test('once localised, every entry beside the languages is named, hidden ones aside', () => {
    const files = ['en/01-a.md', 'it/01-a.md', '01-orphan.md', 'guides/01-setup.md', '.DS_Store']
    assert.throws(() => {
        localesOf(files)
    }, /^Error: jaamd: mixed documentation tree\n {2}docs\/01-orphan\.md is not a locale, but en, it are\n {2}docs\/guides is not a locale, but en, it are\nMove every page under a language directory\.$/)
})

test('lang has to name one of the languages', () => {
    assert.throws(() => {
        localesOf(['it/01-a.md', 'fr/01-a.md'])
    }, /lang is "en", which has no directory; found fr, it/)
})
