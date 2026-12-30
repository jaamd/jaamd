/** Who wrote a page and the minutes to read it, above its title; its authors in its head too. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { buildSite, jsonLdOf } from '../helpers.mjs'

const FILES = {
    'docs/01-named.md': [
        '---',
        'authors: [ada, { name: Charles Babbage, url: /people/charles/ }]',
        '---',
        '',
        '# Named',
        '',
        'word '.repeat(450),
    ].join('\n'),
    'docs/02-default.md': '# Default\n\nA few words.\n',
    'docs/03-nobody.md': '---\nauthors: []\n---\n\n# Nobody\n\nA few words.\n',
}

const OPTIONS = {
    authors: {
        ada: { name: 'Ada Lovelace', url: 'https://ada.example' },
        grace: { name: 'Grace Hopper' },
    },
    docs: { author: 'grace', readingTime: true },
}

describe('a page', () => {
    let site

    before(async () => {
        site = await buildSite(FILES, OPTIONS, { base: '/repo' })
    })

    /** The line above the title. */
    const lineOf = (page) => {
        return site.read(page).match(/<p class="site-page-meta">(.*?)<\/p>\s*<div id="content"/)?.[1]
    }

    test('names its authors, each with a url a link to it, then the minutes', () => {
        assert.equal(
            lineOf('index.html'),
            '<span><a href="https://ada.example" rel="author">Ada Lovelace</a> and ' +
                '<a href="/repo/people/charles/" rel="author">Charles Babbage</a></span>' +
                '<span aria-hidden="true">·</span><span>3 min read</span>',
        )
    })

    test("names the docs' default author, unless its list is empty", () => {
        assert.match(lineOf('default/index.html'), /^<span>Grace Hopper<\/span>/)
        assert.equal(lineOf('nobody/index.html'), '<span>1 min read</span>')
    })

    test('has them in its head: a meta each, and a link when they have a url', () => {
        const html = site.read('index.html')
        assert.match(html, /<meta name="author" content="Ada Lovelace"><meta name="author" content="Charles Babbage">/)
        assert.match(
            html,
            /<link rel="author" href="https:\/\/ada\.example"><link rel="author" href="\/repo\/people\/charles\/">/,
        )
        // A docs page is no article: Open Graph names no author.
        assert.doesNotMatch(html, /article:author/)
        assert.doesNotMatch(site.read('nobody/index.html'), /name="author"/)
    })

    test('has them in its structured data, with absolute urls', () => {
        assert.deepEqual(jsonLdOf(site.read('index.html')).author, [
            { '@type': 'Person', name: 'Ada Lovelace', url: 'https://ada.example' },
            { '@type': 'Person', name: 'Charles Babbage', url: 'https://example.dev/repo/people/charles/' },
        ])
        assert.equal(jsonLdOf(site.read('nobody/index.html')).author, undefined)
    })
})
