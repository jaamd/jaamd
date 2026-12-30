/** Docs in two languages: one site per language, paired by slug or by translationKey. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { SITE, buildSite, jsonLdOf, metaOf } from '../helpers.mjs'

const FILES = {
    'docs/en/01-getting-started.md': '# Getting Started\n\nEnglish.\n',
    'docs/en/02-guides/01-deep-dive.md': '# Deep Dive\n\nTranslated.\n',
    'docs/en/02-guides/02-only-in-english.md': '# Only In English\n\nNo Italian counterpart.\n',
    'docs/en/03-handbook/01-setup.md': '---\ntranslationKey: setup\n---\n\n# Setup\n\nPaired by key.\n',
    'docs/it/01-per-iniziare.md': '# Per iniziare\n\nItaliano.\n',
    'docs/it/02-guides/01-deep-dive.md': '# Analisi\n\nPaired by slug.\n',
    'docs/it/02-guides/02-solo-italiano.md': '# Solo italiano\n\nNo English counterpart.\n',
    'docs/it/03-guida/01-installazione.md': '---\ntranslationKey: setup\n---\n\n# Installazione\n\nPaired by key.\n',
    // A language with no page yet.
    'docs/fr/notes.txt': 'Pages to come.\n',
}

describe('language directories in the docs', () => {
    let site

    before(async () => {
        site = await buildSite(FILES, { ui: { it: { 'page.copy': 'Copia' } }, docs: {} })
    })

    /** The hreflang of a page's head, by language. */
    const alternatesOf = (page) => {
        const links = site.read(page).matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)
        return Object.fromEntries(
            [...links].map(([, language, href]) => {
                return [language, href.replace(SITE, '')]
            }),
        )
    }

    /** Where the language switcher leads, by language. */
    const switcherOf = (page) => {
        const links = site.read(page).matchAll(/<a href="([^"]+)" hreflang="([^"]+)" lang=/g)
        return Object.fromEntries(
            [...links].map(([, href, language]) => {
                return [language, href]
            }),
        )
    }

    test('the default language has no prefix, the others their code, and one with no page is left out', () => {
        assert.deepEqual(site.pages.toSorted(), [
            '404.html',
            'getting-started/index.html',
            'guides/deep-dive/index.html',
            'guides/only-in-english/index.html',
            'handbook/setup/index.html',
            'index.html',
            'it/guida/installazione/index.html',
            'it/guides/deep-dive/index.html',
            'it/guides/solo-italiano/index.html',
            'it/index.html',
            'it/per-iniziare/index.html',
        ])
    })

    test('each language has its search index and its llms files, and the default one names the others', () => {
        const { pages } = JSON.parse(site.read('it/search-index.json'))
        const paths = pages.map((page) => {
            return page.href
        })
        assert.deepEqual(paths, [
            '/it/',
            '/it/guides/deep-dive/',
            '/it/guides/solo-italiano/',
            '/it/guida/installazione/',
        ])

        assert.match(site.read('it/llms-full.txt'), /^Source: https:\/\/example\.dev\/it\/per-iniziare\.md$/m)
        assert.match(
            site.read('llms.txt'),
            /## Other languages\n\n- \[Italiano\]\(https:\/\/example\.dev\/it\/llms\.txt\)/,
        )
        assert.doesNotMatch(site.read('it/llms.txt'), /Other languages|Getting Started/)
    })

    test('a page and its translation name each other, by slug or by translationKey', () => {
        const pair = { en: '/guides/deep-dive/', it: '/it/guides/deep-dive/' }
        assert.deepEqual(switcherOf('it/guides/deep-dive/index.html'), pair)
        assert.deepEqual(alternatesOf('it/guides/deep-dive/index.html'), { ...pair, 'x-default': pair.en })
        assert.equal(metaOf(site.read('it/guides/deep-dive/index.html'), 'og:locale:alternate'), 'en_GB')

        const keyed = { en: '/handbook/setup/', it: '/it/guida/installazione/' }
        assert.deepEqual(switcherOf('handbook/setup/index.html'), keyed)
        assert.deepEqual(alternatesOf('it/guida/installazione/index.html'), { ...keyed, 'x-default': keyed.en })
    })

    test("without a translation, the switcher leads to the other language's opening page, and the head is silent", () => {
        assert.deepEqual(switcherOf('guides/only-in-english/index.html'), {
            en: '/guides/only-in-english/',
            it: '/it/',
        })
        assert.equal(alternatesOf('guides/only-in-english/index.html').it, undefined)
        assert.deepEqual(alternatesOf('it/guides/solo-italiano/index.html'), {
            it: '/it/guides/solo-italiano/',
            'x-default': '/',
        })
    })

    test('a page speaks its language: its lang, its strings and the start of its breadcrumbs', () => {
        const italian = site.read('it/index.html')
        assert.match(italian, /<html lang="it"/)
        assert.equal(metaOf(italian, 'og:locale'), 'it_IT')
        assert.equal(jsonLdOf(italian).breadcrumb.itemListElement[0].item, `${SITE}/it/`)
        // The string of its own, then one of the bundled Italian.
        assert.match(italian, />Copia</)
        assert.match(italian, /placeholder="Cerca nella documentazione…"/)

        const english = site.read('index.html')
        assert.match(english, /<html lang="en"/)
        assert.match(english, />Copy page</)
    })
})
