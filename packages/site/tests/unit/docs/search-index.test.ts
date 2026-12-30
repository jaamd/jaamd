import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSearchIndex } from '../../../src/content/docs/search-index.ts'
import { pagesOf, sectionRoot, source } from './sources.ts'

test('the index has one entry per heading, each with its anchor and its text', () => {
    const html =
        '<h1 id="setup">Setup</h1><p>Read <strong>this</strong> first.</p><h2 id="install-it">Install it</h2>' +
        '<table><tr><th>a</th><th>b</th></tr><tr><td>c</td><td>d</td></tr></table>'
    const pages = pagesOf([source('02-guides/01-setup', { html, data: { keywords: ['start'] } })])

    const index = buildSearchIndex(pages, [])
    assert.deepEqual(index.pages, [
        { title: 'Setup', href: '/', markdown: '/guides/setup.md', chapter: 'Guides', keywords: ['start'] },
    ])
    assert.deepEqual(index.entries, [
        { page: 0, text: 'Read this first.' },
        { page: 0, heading: 'Install it', anchor: 'install-it', text: 'a b c d' },
    ])
})

test('the index lists only the sections with pages', () => {
    const root = sectionRoot('guide', 'Guide')
    const pages = pagesOf([source('01-intro', { root }), source('02-next', { root })], { roots: [root] })

    const guide = { key: 'guide', label: 'Guide' }
    const index = buildSearchIndex(pages, [guide, { key: 'api', label: 'API' }])
    assert.deepEqual(index.sections, [guide])
    assert.deepEqual(
        index.pages.map(({ href, section }) => {
            return [href, section]
        }),
        [
            ['/', 'guide'],
            ['/guide/next', 'guide'],
        ],
    )
})
