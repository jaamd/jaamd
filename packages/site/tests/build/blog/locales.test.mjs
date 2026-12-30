/** A blog in two languages: one blog per language, paired by slug or by
 *  translationKey, with no fallback for a post one language lacks. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { SITE, buildSite, metaOf } from '../helpers.mjs'

const post = (title, date, extra = '') => {
    return `---\ntitle: ${title}\ndate: ${date}\n${extra}---\n\n${title}, the text.\n`
}

/** The hrefs of an index's post titles, in order. */
const listed = (html) => {
    return [...html.matchAll(/class="blog-list-title" href="([^"]+)"/g)].map((match) => {
        return match[1]
    })
}

/** Where the language switcher leads, by language. */
const switcher = (html) => {
    const links = [...html.matchAll(/<a href="([^"]+)" hreflang="([^"]+)" lang=/g)]
    return Object.fromEntries(
        links.map(([, href, language]) => {
            return [language, href]
        }),
    )
}

/** The hreflang of a page's head, by language. */
const alternates = (html) => {
    const links = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
    return Object.fromEntries(
        links.map(([, language, href]) => {
            return [language, href.replace(SITE, '')]
        }),
    )
}

// Three posts in English, three in Italian: two pairs and one of each alone.
const BILINGUAL = {
    'blog/en/index.md': '# Notes\n\nThe English introduction.\n',
    'blog/it/index.md': '# Note\n\nL’introduzione italiana.\n',
    'blog/en/2026-11-20-hello.md': post('Hello', '2026-11-20'),
    'blog/it/2026-11-20-hello.md': post('Ciao', '2026-11-20'),
    'blog/en/2026-11-21-setup.md': post('Setup', '2026-11-21', 'translationKey: setup\n'),
    'blog/it/2026-11-21-installazione.md': post(
        'Installazione',
        '2026-11-21',
        'translationKey: setup\naliases: [vecchio]\n',
    ),
    'blog/en/2026-11-22-only-english.md': post('Only English', '2026-11-22'),
    'blog/it/2026-11-23-solo-italiano.md':
        '---\ntitle: Solo italiano\ndate: 2026-11-23\n---\n\nVedi [hello](../en/2026-11-20-hello.md).\n',
}

// Left out: a language missing from the pinned list, and a hidden draft with no date.
const UNPUBLISHED = {
    'blog/fr/index.md': '# Notes\n',
    'blog/fr/2026-11-20-hello.md': post('Bonjour', '2026-11-20'),
    'blog/en/.drafts/draft.md': '# Draft\n',
}

describe('a blog at /blog, its languages pinned', () => {
    let site

    before(async () => {
        site = await buildSite(
            { ...BILINGUAL, ...UNPUBLISHED },
            { blog: { routeBase: '/blog', perPage: 2, locales: ['en', 'it'] } },
        )
    })

    test('each language has its posts alone, the default one without a prefix', () => {
        assert.deepEqual(site.pages.toSorted(), [
            '404.html',
            'blog/hello/index.html',
            'blog/index.html',
            'blog/it/hello/index.html',
            'blog/it/index.html',
            'blog/it/installazione/index.html',
            'blog/it/page/2/index.html',
            'blog/it/solo-italiano/index.html',
            'blog/it/vecchio/index.html',
            'blog/only-english/index.html',
            'blog/page/2/index.html',
            'blog/setup/index.html',
        ])
        assert.deepEqual(listed(site.read('blog/index.html')), ['/blog/only-english/', '/blog/setup/'])
        assert.deepEqual(listed(site.read('blog/it/index.html')), [
            '/blog/it/solo-italiano/',
            '/blog/it/installazione/',
        ])
        assert.deepEqual(listed(site.read('blog/it/page/2/index.html')), ['/blog/it/hello/'])
        assert.match(site.read('blog/it/index.html'), /L’introduzione italiana\./)
    })

    test('a page is in its own language: lang, dates and the interface', () => {
        const italian = site.read('blog/it/hello/index.html')
        assert.match(italian, /<html lang="it"/)
        assert.equal(metaOf(italian, 'og:locale'), 'it_IT')
        assert.match(italian, />20 nov 2026<\/time>/)
        assert.match(italian, /<a href="\/blog\/it\/">Blog<\/a>/)
        assert.match(italian, /aria-label="Altri post"/)
        assert.match(site.read('blog/hello/index.html'), />Nov 20, 2026<\/time>/)
    })

    test('a post and its translation name each other, by slug or by translationKey', () => {
        const pair = { en: '/blog/hello/', it: '/blog/it/hello/' }
        const hello = site.read('blog/hello/index.html')
        assert.deepEqual(switcher(hello), pair)
        assert.deepEqual(alternates(hello), { ...pair, 'x-default': pair.en })
        assert.equal(metaOf(hello, 'og:locale:alternate'), 'it_IT')

        const keyed = { en: '/blog/setup/', it: '/blog/it/installazione/' }
        assert.deepEqual(switcher(site.read('blog/it/installazione/index.html')), keyed)
    })

    test("without a translation, the switcher leads to the other language's index, and the head is silent", () => {
        const alone = site.read('blog/only-english/index.html')
        assert.deepEqual(switcher(alone), { en: '/blog/only-english/', it: '/blog/it/' })
        assert.equal(alternates(alone).it, undefined)
        assert.equal(alternates(site.read('blog/it/solo-italiano/index.html'))['x-default'], '/blog/')
    })

    test('the indexes are translations of each other, their later pages are not', () => {
        const pair = { en: '/blog/', it: '/blog/it/' }
        assert.deepEqual(alternates(site.read('blog/it/index.html')), { ...pair, 'x-default': pair.en })

        const second = site.read('blog/page/2/index.html')
        assert.deepEqual(switcher(second), pair)
        assert.deepEqual(alternates(second), {})
        assert.match(second, /<link rel="canonical" href="https:\/\/example\.dev\/blog\/page\/2\/">/)
    })

    test('each language has its feed, which its pages link', () => {
        const feed = site.read('blog/it/rss.xml')
        assert.match(feed, /<link>https:\/\/example\.dev\/blog\/it\/<\/link><language>it<\/language>/)
        assert.equal(feed.match(/<item>/g).length, 3)
        assert.match(site.read('blog/rss.xml'), /<language>en<\/language>/)

        const page = site.read('blog/it/hello/index.html')
        assert.match(page, /type="application\/rss\+xml" title="Site" href="\/blog\/it\/rss\.xml">/)
        assert.match(page, /<a href="\/blog\/it\/rss\.xml">Feed RSS<\/a>/)
        assert.doesNotMatch(page, /href="\/blog\/rss\.xml"/)
    })

    test("each language has its llms files, and the default one's names the others", () => {
        const italian = site.read('blog/it/llms.txt')
        assert.match(italian, /\(https:\/\/example\.dev\/blog\/it\/hello\.md\)/)
        assert.doesNotMatch(italian, /Only English|Other languages/)
        assert.match(site.read('blog/it/llms-full.txt'), /^Source: https:\/\/example\.dev\/blog\/it\/hello\.md$/m)
        assert.match(
            site.read('blog/llms.txt'),
            /## Other languages\n\n- \[Italiano\]\(https:\/\/example\.dev\/blog\/it\/llms\.txt\)/,
        )
    })

    test("an alias is in its post's language, and a link crosses into the other", () => {
        assert.match(site.read('blog/it/vecchio/index.html'), /url=\/blog\/it\/installazione\/"/)
        assert.match(site.read('blog/it/solo-italiano/index.html'), /<a href="\/blog\/hello\/">hello<\/a>/)
    })
})

// Astro's base, no trailing slash, and pages built as files.
describe('a blog at the root beside docs in one language, below a base', () => {
    let site

    before(async () => {
        const files = {
            'blog/en/2026-11-20-hello.md': post('Hello', '2026-11-20', 'aliases: [old]\n'),
            'blog/en/2026-11-19-other.md': '---\ndate: 2026-11-19\n---\n\nSee [hello](2026-11-20-hello.md).\n',
            'blog/it/2026-11-20-hello.md': post('Ciao', '2026-11-20', 'aliases: [vecchio]\n'),
            'docs/01-intro.md': '# Intro\n\nThe docs open here.\n',
            'docs/02-guide.md': '# Guide\n\nThe docs.\n',
        }
        site = await buildSite(
            files,
            { docs: { routeBase: '/docs' }, blog: {} },
            { base: '/sub', trailingSlash: 'never', build: { format: 'file' } },
        )
    })

    test('every page is a file, the redirects included, and the docs have their one language', () => {
        assert.deepEqual(site.pages.toSorted(), [
            '404.html',
            'docs.html',
            'docs/guide.html',
            'docs/intro.html',
            'hello.html',
            'index.html',
            'it.html',
            'it/hello.html',
            'it/vecchio.html',
            'old.html',
            'other.html',
        ])
        assert.doesNotMatch(site.read('docs/guide.html'), /site-locale-menu/)
    })

    test('the links have the base and no trailing slash, but for the root', () => {
        assert.deepEqual(switcher(site.read('hello.html')), { en: '/sub/hello', it: '/sub/it/hello' })
        assert.deepEqual(switcher(site.read('it.html')), { en: '/sub/', it: '/sub/it' })
        assert.match(site.read('other.html'), /<a href="\/sub\/hello">hello<\/a>/)
        assert.match(site.read('it/vecchio.html'), /url=\/sub\/it\/hello"/)
        assert.match(site.read('rss.xml'), /<link>https:\/\/example\.dev\/sub\/hello<\/link>/)
    })

    test('a page names itself as its links do, without the file', () => {
        const pages = { 'index.html': '/sub/', 'it.html': '/sub/it', 'it/hello.html': '/sub/it/hello' }
        for (const [file, address] of Object.entries(pages)) {
            assert.match(site.read(file), new RegExp(`<link rel="canonical" href="https://example\\.dev${address}">`))
        }
    })

    test("the site's llms.txt has the docs, then the blog and its other language", () => {
        assert.match(
            site.read('llms.txt'),
            /## Docs\n[\s\S]*## Blog\n[\s\S]*### Other languages\n\n- \[Italiano\]\(https:\/\/example\.dev\/sub\/it\/llms\.txt\)/,
        )
    })
})

describe('docs in English and French, a blog in English and German', () => {
    let site

    before(async () => {
        const files = {
            'blog/en/2026-11-20-hello.md': post('Hello', '2026-11-20'),
            'blog/de/2026-11-20-hello.md': post('Hallo', '2026-11-20'),
            'docs/en/01-intro.md': '# Intro\n\nThe docs.\n',
            'docs/fr/01-intro.md': '# Intro\n\nLes docs.\n',
        }
        site = await buildSite(files, { docs: { routeBase: '/docs' }, blog: {} })
    })

    test('the switcher of each has its own languages', () => {
        assert.deepEqual(Object.keys(switcher(site.read('docs/fr/index.html'))), ['en', 'fr'])
        assert.deepEqual(Object.keys(switcher(site.read('de/hello/index.html'))), ['de', 'en'])
    })

    test("a page in a language the blog lacks links the default language's feed", () => {
        const feedOf = (page) => {
            return site.read(page).match(/type="application\/rss\+xml" title="Site" href="([^"]+)"/)[1]
        }
        assert.equal(feedOf('docs/fr/index.html'), '/rss.xml')
        assert.equal(feedOf('de/hello/index.html'), '/de/rss.xml')
    })
})
