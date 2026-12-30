import assert from 'node:assert/strict'
import { test } from 'node:test'
import { feedFor } from '../../src/content/meta.ts'

const ENGLISH = { title: 'Blog', path: '/blog/rss.xml', language: 'en' }
const ITALIAN = { title: 'Blog', path: '/blog/it/rss.xml', language: 'it' }
const BRAZILIAN = { title: 'Blog', path: '/blog/pt-br/rss.xml', language: 'pt-BR' }

test("a page links the feed in its language, else the default language's, else the first", () => {
    assert.equal(feedFor([ENGLISH, ITALIAN], 'it', 'en'), ITALIAN)
    assert.equal(feedFor([ITALIAN, ENGLISH], 'fr', 'en'), ENGLISH)
    assert.equal(feedFor([ITALIAN, BRAZILIAN], 'fr', 'en'), ITALIAN)
    assert.equal(feedFor([], 'en', 'en'), undefined)
})

test('languages match whatever their case', () => {
    assert.equal(feedFor([ENGLISH, BRAZILIAN], 'pt-br', 'en'), BRAZILIAN)
    assert.equal(feedFor([ENGLISH, BRAZILIAN], 'PT-BR', 'en'), BRAZILIAN)
})
