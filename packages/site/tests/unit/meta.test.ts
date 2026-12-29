import assert from 'node:assert/strict'
import { test } from 'node:test'
import { feedFor } from '../../src/content/meta.ts'

const ENGLISH = { title: 'Blog', path: '/blog/rss.xml', language: 'en' }
const ITALIAN = { title: 'Blog', path: '/blog/it/rss.xml', language: 'it' }
const BRAZILIAN = { title: 'Blog', path: '/blog/pt-br/rss.xml', language: 'pt-BR' }

// ── Which feed a page links ──────────────────────────────────────────────────

test('a page links the feed in its own language', () => {
    assert.equal(feedFor([ENGLISH, ITALIAN], 'it', 'en'), ITALIAN)
})

test("without one in its language, a page links the default language's", () => {
    assert.equal(feedFor([ITALIAN, ENGLISH], 'fr', 'en'), ENGLISH)
})

test('without either, a page links the first feed', () => {
    assert.equal(feedFor([ITALIAN, BRAZILIAN], 'fr', 'en'), ITALIAN)
})

test('a feed without a language serves every page', () => {
    const only = { title: 'Blog', path: '/blog/rss.xml' }
    assert.equal(feedFor([only], 'it', 'en'), only)
})

test('languages match whatever their case', () => {
    assert.equal(feedFor([ENGLISH, BRAZILIAN], 'pt-br', 'en'), BRAZILIAN)
    assert.equal(feedFor([ENGLISH, BRAZILIAN], 'PT-BR', 'en'), BRAZILIAN)
})

test('a site with no feed links none', () => {
    assert.equal(feedFor([], 'en', 'en'), undefined)
})
