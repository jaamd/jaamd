/** Who wrote a page: on the page, in its head and in its structured data. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { build } from 'astro'
import jaamdSite from '../../../src/index.ts'
import { built, inline, project, removeProjects } from '../projects.mjs'

const page = (frontmatter, title) => {
    return `---\n${frontmatter}\n---\n\n# ${title}\n\nText.\n`
}

const DOCS = {
    'docs/01-named.md': page('authors: [ada, { name: Charles Babbage, url: /people/charles/ }]', 'Named'),
    'docs/02-default.md': '# Default\n\nText.\n',
    'docs/03-nobody.md': page('authors: []', 'Nobody'),
}

const OPTIONS = {
    title: 'Authors',
    authors: {
        ada: { name: 'Ada Lovelace', url: 'https://ada.example' },
        grace: { name: 'Grace Hopper' },
    },
    docs: { author: 'grace' },
}

after(removeProjects)

describe('the authors of a page', () => {
    let site

    before(async () => {
        const root = project(DOCS)
        await build(inline(root, [jaamdSite(OPTIONS)], { site: 'https://example.dev', base: '/repo' }))
        site = built(root)
    })

    test('are named above the title, each with a url a link to it', () => {
        const named = site.read('index.html')
        assert.match(
            named,
            /<p class="site-page-meta"><span><a href="https:\/\/ada\.example" rel="author">Ada Lovelace<\/a> and <a href="\/repo\/people\/charles\/" rel="author">Charles Babbage<\/a><\/span><\/p>/,
        )
        assert.ok(named.indexOf('site-page-meta') < named.indexOf('<h1'), 'the authors are not above the title')
        assert.doesNotMatch(named, /min read/, 'reading time showed without readingTime')
    })

    test('are each a meta, and a link when they have a url', () => {
        const named = site.read('index.html')
        assert.match(named, /<meta name="author" content="Ada Lovelace"><meta name="author" content="Charles Babbage">/)
        assert.match(
            named,
            /<link rel="author" href="https:\/\/ada\.example"><link rel="author" href="\/repo\/people\/charles\/">/,
        )
        // A docs page is no article: Open Graph names no author.
        assert.doesNotMatch(named, /article:author/)
    })

    test('are people in the structured data, with absolute urls', () => {
        assert.match(
            site.read('index.html'),
            /"author":\[\{"@type":"Person","name":"Ada Lovelace","url":"https:\/\/ada\.example"\},\{"@type":"Person","name":"Charles Babbage","url":"https:\/\/example\.dev\/repo\/people\/charles\/"\}\]/,
        )
    })

    test("are the docs' default author when the page names none", () => {
        const fallback = site.read('default/index.html')
        assert.match(fallback, /<p class="site-page-meta"><span>Grace Hopper<\/span><\/p>/)
        assert.match(fallback, /"author":\{"@type":"Person","name":"Grace Hopper"\}/)
    })

    test('are nobody with an empty list, even with a default', () => {
        const nobody = site.read('nobody/index.html')
        assert.doesNotMatch(nobody, /site-page-meta|name="author"|"author":/)
    })
})
