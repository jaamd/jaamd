/** A blog in two languages: one blog per language, paired by slug or by
 *  translationKey, with no fallback for a post one language lacks. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { build } from 'astro'
import jaad from '../../../jaad/index.ts'
import jaab from '../../index.ts'
import { BOTH_COLLECTIONS, built, inline, project, removeProjects } from './projects.mjs'

const SITE = 'https://example.dev'

const post = (title, date, extra = '') => {
    return `---\ntitle: ${title}\ndate: ${date}\n${extra}---\n\n${title}, the text.\n`
}

/** Three posts in English, three in Italian: two pairs and one of each alone. */
const BILINGUAL_BLOG = {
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

/** The hrefs of an index's post titles, in order. */
const listed = (html) => {
    return [...html.matchAll(/class="blog-list-title" href="([^"]+)"/g)].map((match) => {
        return match[1]
    })
}

/** The hrefs of the language switcher's entries, by language tag. */
const switcher = (html) => {
    return Object.fromEntries(
        [...html.matchAll(/<a href="([^"]+)" hreflang="([^"]+)" lang="[^"]+"/g)].map((match) => {
            return [match[2], match[1]]
        }),
    )
}

after(() => {
    removeProjects()
})

describe('language directories under blog', () => {
    let site

    before(async () => {
        const root = project(BILINGUAL_BLOG)
        await build(inline(root, jaab({ title: 'Blog', lang: 'en', routeBase: '/blog', perPage: 2 }), { site: SITE }))
        site = built(root)
    })

    test('each language has its index and pages, the default one without a prefix', () => {
        assert.deepEqual(listed(site.read('blog/index.html')), ['/blog/only-english/', '/blog/setup/'])
        assert.deepEqual(listed(site.read('blog/page/2/index.html')), ['/blog/hello/'])
        assert.deepEqual(listed(site.read('blog/it/index.html')), [
            '/blog/it/solo-italiano/',
            '/blog/it/installazione/',
        ])
        assert.deepEqual(listed(site.read('blog/it/page/2/index.html')), ['/blog/it/hello/'])

        assert.match(site.read('blog/index.html'), /The English introduction\./)
        assert.match(site.read('blog/it/index.html'), /L’introduzione italiana\./)
        assert.ok(
            !site.files.some((file) => {
                return file.startsWith('/blog/en/')
            }),
            'the default language was built below a prefix',
        )
    })

    test('a post missing from a language is not built there', () => {
        assert.ok(site.pages.includes('/blog/only-english/index.html'))
        assert.ok(!site.pages.includes('/blog/it/only-english/index.html'))
        assert.ok(site.pages.includes('/blog/it/solo-italiano/index.html'))
        assert.ok(!site.pages.includes('/blog/solo-italiano/index.html'))
    })

    test('a page is in its own language: lang, dates and the interface', () => {
        const italian = site.read('blog/it/hello/index.html')
        assert.match(italian, /<html lang="it"/)
        assert.match(italian, /<meta property="og:locale" content="it_IT">/)
        assert.match(italian, /<time datetime="2026-11-20">20 nov 2026<\/time>/)
        assert.match(italian, /<a href="\/blog\/it\/">Blog<\/a>/)
        assert.match(italian, /aria-label="Altri post"/)

        const english = site.read('blog/hello/index.html')
        assert.match(english, /<html lang="en"/)
        assert.match(english, /<time datetime="2026-11-20">Nov 20, 2026<\/time>/)

        assert.match(site.read('blog/it/index.html'), /Pagina 1 di 2[\s\S]*Post meno recenti/)
    })

    test('translations link each other, by slug or by translationKey', () => {
        const hello = site.read('blog/hello/index.html')
        assert.deepEqual(switcher(hello), { en: '/blog/hello/', it: '/blog/it/hello/' })
        assert.match(hello, /<link rel="alternate" hreflang="it" href="https:\/\/example\.dev\/blog\/it\/hello\/">/)
        assert.match(hello, /<link rel="alternate" hreflang="x-default" href="https:\/\/example\.dev\/blog\/hello\/">/)
        assert.match(hello, /<meta property="og:locale:alternate" content="it_IT">/)

        assert.deepEqual(switcher(site.read('blog/it/installazione/index.html')), {
            en: '/blog/setup/',
            it: '/blog/it/installazione/',
        })
    })

    test("an untranslated post's switcher leads to the other language's index, with no hreflang", () => {
        const alone = site.read('blog/only-english/index.html')
        assert.deepEqual(switcher(alone), { en: '/blog/only-english/', it: '/blog/it/' })
        assert.doesNotMatch(alone, /hreflang="it" href="https/)

        // No English counterpart: x-default lands on the English index.
        const solo = site.read('blog/it/solo-italiano/index.html')
        assert.match(solo, /<link rel="alternate" hreflang="x-default" href="https:\/\/example\.dev\/blog\/">/)
    })

    test("an index's switcher leads to the other language's index", () => {
        assert.deepEqual(switcher(site.read('blog/page/2/index.html')), { en: '/blog/', it: '/blog/it/' })
        assert.match(
            site.read('blog/it/index.html'),
            /<link rel="alternate" hreflang="en" href="https:\/\/example\.dev\/blog\/">/,
        )
    })

    test('a later index page has no translation, so its head names no alternates', () => {
        const second = site.read('blog/page/2/index.html')
        assert.doesNotMatch(second, /<link rel="alternate" hreflang=/)
        assert.match(second, /<link rel="canonical" href="https:\/\/example\.dev\/blog\/page\/2\/">/)
    })

    test('each language has its feed, which its pages link', () => {
        const italian = site.read('blog/it/rss.xml')
        assert.match(italian, /<language>it<\/language>/)
        assert.match(italian, /<link>https:\/\/example\.dev\/blog\/it\/<\/link>/)
        assert.equal(italian.match(/<item>/g)?.length, 3)
        assert.doesNotMatch(italian, /Only English/)
        assert.match(site.read('blog/rss.xml'), /<language>en<\/language>/)

        const page = site.read('blog/it/hello/index.html')
        assert.match(
            page,
            /<link rel="alternate" type="application\/rss\+xml" title="Blog" href="\/blog\/it\/rss\.xml">/,
        )
        assert.doesNotMatch(page, /href="\/blog\/rss\.xml"/)
        assert.match(page, /<a href="\/blog\/it\/rss\.xml">Feed RSS<\/a>/)
    })

    test("each language has its llms files, and the default one's points at the others", () => {
        const italian = site.read('blog/it/llms.txt')
        assert.match(italian, /\(https:\/\/example\.dev\/blog\/it\/hello\.md\)/)
        assert.doesNotMatch(italian, /Only English|Other languages/)
        assert.match(site.read('blog/it/llms-full.txt'), /^Source: https:\/\/example\.dev\/blog\/it\/hello\.md$/m)

        const english = site.read('blog/llms.txt')
        assert.doesNotMatch(english, /Solo italiano/)
        assert.match(english, /## Other languages\n\n- \[Italiano\]\(https:\/\/example\.dev\/blog\/it\/llms\.txt\)/)
        assert.match(site.read('blog/it/hello.md'), /Ciao, the text\./)
    })

    test("an alias redirects below its post's language, and a link crosses into the other", () => {
        assert.match(
            site.read('blog/it/vecchio/index.html'),
            /http-equiv="refresh"[^>]*url=\/blog\/it\/installazione\//,
        )
        assert.match(site.read('blog/it/solo-italiano/index.html'), /<a href="\/blog\/hello\/">hello<\/a>/)
    })
})

// The site's languages are every package's: docs in one language keep theirs.
describe('a language left out of a pinned list', () => {
    let site

    before(async () => {
        const root = project({
            'blog/en/2026-11-20-hello.md': post('Hello', '2026-11-20'),
            'blog/it/2026-11-20-hello.md': post('Ciao', '2026-11-20'),
            // A translation under way: unlisted, so unpublished, its index and posts alike.
            'blog/fr/index.md': '# Notes\n',
            'blog/fr/2026-11-20-hello.md': post('Bonjour', '2026-11-20'),
            // Hidden, as the collections leave it: an undated draft stops nothing.
            'blog/en/.drafts/draft.md': '# Draft\n',
        })
        const options = { title: 'Blog', lang: 'en', routeBase: '/blog', locales: ['en', 'it'] }
        await build(inline(root, jaab(options), { site: SITE }))
        site = built(root)
    })

    test('builds the listed languages only', () => {
        assert.deepEqual(listed(site.read('blog/index.html')), ['/blog/hello/'])
        assert.deepEqual(listed(site.read('blog/it/index.html')), ['/blog/it/hello/'])
        assert.ok(
            !site.files.some((file) => {
                return file.startsWith('/blog/fr/') || file.includes('draft')
            }),
            'an unlisted language or a hidden draft was built',
        )
    })
})

describe('a blog in two languages beside docs in one', () => {
    let site

    before(async () => {
        const root = project({
            ...BILINGUAL_BLOG,
            'src/content.config.ts': BOTH_COLLECTIONS,
            'docs/01-intro.md': '# Intro\n\nThe docs open here.\n',
            'docs/02-guide.md': '# Guide\n\nThe docs.\n',
        })
        const options = { title: 'Both', lang: 'en' }
        await build(
            inline(root, [...jaad({ ...options, routeBase: '/docs' }), ...jaab({ ...options, routeBase: '/blog' })], {
                site: SITE,
            }),
        )
        site = built(root)
    })

    test('the docs are built in their one language, with no switcher', () => {
        const guide = site.read('docs/guide/index.html')
        assert.match(guide, /The docs\./)
        assert.match(guide, /<html lang="en"/)
        assert.doesNotMatch(guide, /site-locale-switcher/)
        assert.ok(
            !site.files.some((file) => {
                return file.startsWith('/docs/it')
            }),
            'the docs were built in the blog’s other language',
        )
    })

    test('the blog keeps its languages and its switcher', () => {
        assert.deepEqual(switcher(site.read('blog/hello/index.html')), { en: '/blog/hello/', it: '/blog/it/hello/' })
        assert.deepEqual(listed(site.read('blog/it/index.html')), [
            '/blog/it/solo-italiano/',
            '/blog/it/installazione/',
            '/blog/it/hello/',
        ])
    })
})

// Astro's base, no trailing slash, and pages built as files.
describe('a blog in two languages at the root, below a base', () => {
    let site

    before(async () => {
        const root = project({
            'blog/en/index.md': '# Notes\n',
            'blog/it/index.md': '# Note\n',
            'blog/en/2026-11-20-hello.md': post('Hello', '2026-11-20', 'aliases: [old]\n'),
            'blog/en/2026-11-19-other.md': '---\ndate: 2026-11-19\n---\n\nSee [hello](2026-11-20-hello.md).\n',
            'blog/it/2026-11-20-hello.md': post('Ciao', '2026-11-20', 'aliases: [vecchio]\n'),
        })
        await build(
            inline(root, jaab({ title: 'Blog', lang: 'en' }), {
                site: SITE,
                base: '/sub',
                trailingSlash: 'never',
                build: { format: 'file' },
            }),
        )
        site = built(root)
    })

    test('each language is built at its address, as files', () => {
        for (const page of [
            '/index.html',
            '/it.html',
            '/hello.html',
            '/it/hello.html',
            '/old.html',
            '/it/vecchio.html',
        ]) {
            assert.ok(site.pages.includes(page), `${page} was not built`)
        }
    })

    test('the links carry the base and no trailing slash', () => {
        assert.deepEqual(switcher(site.read('hello.html')), { en: '/sub/hello', it: '/sub/it/hello' })
        // The site's root below a base keeps its slash, as every package writes it.
        assert.deepEqual(switcher(site.read('it.html')), { en: '/sub/', it: '/sub/it' })
        assert.match(site.read('other.html'), /<a href="\/sub\/hello">hello<\/a>/)
        assert.match(site.read('it/vecchio.html'), /url=\/sub\/it\/hello/)
    })

    test("the blog's llms.txt, the site's at the root, points at the other language's", () => {
        assert.match(
            site.read('llms.txt'),
            /## Other languages\n\n- \[Italiano\]\(https:\/\/example\.dev\/sub\/it\/llms\.txt\)/,
        )
        assert.match(site.read('it/llms.txt'), /\(https:\/\/example\.dev\/sub\/it\/hello\.md\)/)
    })
})

// The docs in English and French, the blog in English and German.
describe('docs and a blog in different languages', () => {
    let site

    before(async () => {
        const root = project({
            'src/content.config.ts': BOTH_COLLECTIONS,
            'blog/en/2026-11-20-hello.md': post('Hello', '2026-11-20'),
            'blog/de/2026-11-20-hello.md': post('Hallo', '2026-11-20'),
            'docs/en/01-intro.md': '# Intro\n\nThe docs.\n',
            'docs/fr/01-intro.md': '# Intro\n\nLes docs.\n',
        })
        const options = { title: 'Both', lang: 'en' }
        await build(
            inline(root, [...jaad({ ...options, routeBase: '/docs' }), ...jaab(options)], {
                site: SITE,
            }),
        )
        site = built(root)
    })

    test("each package's switcher offers its own languages", () => {
        assert.deepEqual(Object.keys(switcher(site.read('docs/fr/index.html'))), ['en', 'fr'])
        assert.deepEqual(Object.keys(switcher(site.read('de/hello/index.html'))), ['de', 'en'])
    })

    test("a page in a language the blog lacks links the default language's feed", () => {
        const french = site.read('docs/fr/index.html')
        assert.match(french, /<link rel="alternate" type="application\/rss\+xml" title="Both" href="\/rss\.xml">/)
        assert.doesNotMatch(french, /\/de\/rss\.xml/)
        assert.match(
            site.read('de/hello/index.html'),
            /type="application\/rss\+xml" title="Both" href="\/de\/rss\.xml"/,
        )
    })

    test("the site's llms.txt points at the blog's other language", () => {
        assert.match(
            site.read('llms.txt'),
            /### Other languages\n\n- \[Deutsch\]\(https:\/\/example\.dev\/de\/llms\.txt\)/,
        )
    })
})
