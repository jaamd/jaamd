/** Docs and a blog on pages of the project's own: those the guide has its reader write. */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, describe, test } from 'node:test'
import { unified } from '@astrojs/markdown-remark'
import { SITE, buildSite, metaOf } from '../helpers.mjs'

const guide = readFileSync(new URL('../../../docs/02-guides/05-own-pages.md', import.meta.url), 'utf8')

/** The files of the guide, by path: each block of code that opens with one. */
const OWN_PAGES = Object.fromEntries(
    [...guide.matchAll(/```astro\n(---\n\/\/ (src\/\S+)\n[\s\S]*?)```/g)].map(([, source, path]) => {
        return [path, source]
    }),
)

const post = (title, day, extra = '') => {
    return `---\ntitle: ${title}\ndate: 2026-11-${day}\n${extra}---\n\nText of ${title}.\n\n## More\n\n> [!NOTE]\n> An alert.\n`
}

const POSTS = {
    'blog/index.md': '# Notes\n\nWhat I write.\n',
    'blog/2026-11-20-first.md': post('First', '20', 'aliases: [old]\n'),
    'blog/2026-11-21-second.md': post('Second', '21'),
    'blog/2026-11-22-third.md': post('Third', '22'),
}

const PAGES = {
    'docs/01-intro.md': '# Intro\n\nThe docs open here.\n',
    'docs/02-guides/01-setup.md': '# Setup\n\nSee [the intro](../01-intro.md).\n\n> [!NOTE]\n> An alert.\n',
}

const NO_PAGES = { docs: { routeBase: '/docs', pages: false }, blog: { routeBase: '/blog', perPage: 2, pages: false } }

describe("docs and a blog on the project's own pages", () => {
    let site

    before(async () => {
        site = await buildSite({ ...POSTS, ...PAGES, ...OWN_PAGES }, { ...NO_PAGES, theme: 'dracula' })
    })

    test('the index has its posts a page at a time, and its introduction on the first', () => {
        const index = site.read('blog/index.html')
        assert.match(index, /<h1 id="notes">Notes[\s\S]*What I write\./)
        assert.match(index, /<a href="\/blog\/third\/">Third<\/a>[\s\S]*<a href="\/blog\/page\/2\/">Older posts<\/a>/)

        const second = site.read('blog/page/2/index.html')
        assert.match(second, /<h1>Notes<\/h1>[\s\S]*First[\s\S]*<a href="\/blog\/">Newer posts<\/a>/)
        assert.doesNotMatch(second, /<p>What I write\./)
    })

    test('a post has its date, its minutes, its title and the one before it', () => {
        const second = site.read('blog/second/index.html')
        assert.match(second, /Nov 21, 2026\s*<\/time>\s*· 1 min/)
        assert.match(second, /<h1>Second<\/h1>\s*<article class="jaamd-content">\s*<p>Text of Second\.<\/p>/)
        assert.match(second, /<a href="\/blog\/first\/">First<\/a>/)
    })

    test('a page of the docs has its navigation, its links and its neighbours', () => {
        const setup = site.read('docs/guides/setup/index.html')
        assert.match(setup, /<a href="\/docs\/">Intro<\/a>\s*<a href="\/docs\/guides\/setup\/" aria-current="page">/)
        assert.match(setup, /See <a href="\/docs\/">the intro<\/a>/)
        assert.match(setup, /<\/article>\s*<a href="\/docs\/">Intro<\/a>/)
        assert.match(site.read('docs/index.html'), /<\/article>\s*<a href="\/docs\/guides\/setup\/">Setup<\/a>/)
    })

    test('any page reads the posts', () => {
        assert.match(site.read('index.html'), /<a href="\/blog\/third\/">Third<\/a>/)
    })

    test('Meta writes the metadata of each page', () => {
        const second = site.read('blog/second/index.html')
        assert.match(second, /<title>Second \| Site<\/title>/)
        assert.match(second, /<link rel="canonical" href="https:\/\/example\.dev\/blog\/second\/">/)
        assert.equal(metaOf(second, 'article:published_time'), '2026-11-21T00:00:00.000Z')
        assert.match(second, /"@type":"BlogPosting"/)
        assert.match(second, /type="application\/rss\+xml" title="Site" href="\/blog\/rss\.xml">/)

        const setup = site.read('docs/guides/setup/index.html')
        assert.match(setup, /<title>Setup \| Site<\/title>/)
        assert.match(setup, /"@type":"TechArticle"/)
        assert.match(site.read('docs/index.html'), /<title>Site<\/title>/)
    })

    test('the shell stays out of the build: its stylesheets, its fonts and its 404', () => {
        assert.doesNotMatch(site.allCss(), /\.(blog|docs|site)-/)
        const shellFiles = site.files.filter((file) => {
            return file.endsWith('.woff2') || file === '404.html'
        })
        assert.deepEqual(shellFiles, [])
    })

    test("each page has the Markdown's stylesheets and the theme's palette", () => {
        for (const page of ['blog/index.html', 'blog/second/index.html', 'docs/guides/setup/index.html']) {
            const css = site.cssOf(page)
            assert.match(css, /--jaamd-font-size:/, `${page}: the default values`)
            assert.match(css, /\.markdown-alert/, `${page}: the rules`)
            assert.match(css, /--jaamd-bg:\s*#282a36/, `${page}: the palette`)
        }
    })

    test('the files beside the pages are all there', () => {
        for (const file of [
            'blog/rss.xml',
            'blog/second.md',
            'blog/llms.txt',
            'docs/guides/setup.md',
            'docs/search-index.json',
            'docs/llms.txt',
            'llms.txt',
            'sitemap-0.xml',
        ]) {
            assert.ok(site.files.includes(file), `${file} was not built`)
        }
        assert.match(site.read('blog/old/index.html'), /url=\/blog\/first\/"/)
        assert.match(site.read('docs/intro/index.html'), /url=\/docs\/"/)
    })
})

describe('own pages in two languages, on unified', () => {
    let site

    before(async () => {
        const files = {
            'blog/en/2026-11-20-hello.md': post('Hello', '20'),
            'blog/en/2026-11-21-other.md': post('Other', '21'),
            'blog/en/2026-11-22-last.md': post('Last', '22'),
            'blog/it/2026-11-20-hello.md': post('Ciao', '20'),
            'docs/en/01-intro.md': '# Intro\n\nThe docs.\n',
            'docs/en/02-setup.md': '# Setup\n\nThe setup.\n',
            'docs/it/01-intro.md': '# Introduzione\n\nLa guida.\n',
            'docs/it/02-setup.md': '# Installazione\n\n[Introduzione](01-intro.md).\n',
            ...OWN_PAGES,
        }
        site = await buildSite(files, NO_PAGES, { markdown: { processor: unified() } })
    })

    test('two files serve the index and the posts of every language', () => {
        assert.match(site.read('blog/index.html'), /<html lang="en"[\s\S]*href="\/blog\/last\/"/)
        assert.match(site.read('blog/page/2/index.html'), /href="\/blog\/hello\/"/)
        assert.match(site.read('blog/it/index.html'), /<html lang="it"[\s\S]*href="\/blog\/it\/hello\/"/)
        assert.ok(!site.files.includes('blog/it/page/2/index.html'))

        const ciao = site.read('blog/it/hello/index.html')
        assert.match(ciao, /<html lang="it"[\s\S]*Text of Ciao\./)
        assert.match(ciao, /class="markdown-alert markdown-alert-note"/)
    })

    test('one file serves the docs of every language', () => {
        assert.match(site.read('docs/index.html'), /<html lang="en"[\s\S]*The docs\./)
        assert.match(site.read('docs/it/index.html'), /<html lang="it"[\s\S]*La guida\./)
        assert.match(site.read('docs/it/setup/index.html'), /<a href="\/docs\/it\/">Introduzione<\/a>/)
    })

    test('each page names its translations in its head', () => {
        const translations = {
            'blog/hello/index.html': '/blog/it/hello/',
            'docs/setup/index.html': '/docs/it/setup/',
        }
        for (const [page, href] of Object.entries(translations)) {
            assert.ok(site.read(page).includes(`hreflang="it" href="${SITE}${href}"`), page)
        }
    })
})

describe('ready-made docs beside a blog on its own pages', () => {
    let site

    before(async () => {
        const home = `---
import { getBlogIndex } from '@jaamd/site/blog'
import { getDocs } from '@jaamd/site/docs'
import Meta from '@jaamd/site/Meta.astro'

const { posts, feedHref } = await getBlogIndex()
const { pages } = await getDocs()
---

<html lang="en">
    <head>
        <title>Home</title>
        <Meta title="Home" description="Who we are." image="/home.png" imageSize={{ width: 1200, height: 630 }} />
    </head>
    <body>
        <a href={posts[0].href}>{posts[0].title}</a>
        <a href={feedHref}>Feed</a>
        <a href={pages[0].href}>{pages[0].title}</a>
    </body>
</html>
`
        const files = { ...POSTS, ...PAGES, ...OWN_PAGES, 'src/pages/index.astro': home }
        // The docs are the ready-made ones.
        delete files['src/pages/docs/[...slug].astro']

        site = await buildSite(files, { docs: { routeBase: '/docs' }, blog: { routeBase: '/blog', pages: false } })
    })

    test('the docs and the 404 have the shell, the posts the pages of the project', () => {
        assert.match(site.read('docs/index.html'), /<header class="site-header">/)
        assert.match(site.read('404.html'), /<header class="site-header">/)
        assert.doesNotMatch(site.read('blog/second/index.html'), /site-header/)
        assert.doesNotMatch(site.cssOf('blog/second/index.html'), /\.site-header/)
    })

    test('without a theme, their code has the colours of the default one', () => {
        assert.match(site.cssOf('blog/second/index.html'), /var\(--shiki-light\)[\s\S]*var\(--shiki-dark\)/)
    })

    test('any page of the project reads the blog and the docs, and has its metadata', () => {
        const home = site.read('index.html')
        assert.match(home, /<a href="\/blog\/third\/">Third<\/a>/)
        assert.match(home, /<a href="\/blog\/rss\.xml">Feed<\/a>/)
        assert.match(home, /<a href="\/docs\/">Intro<\/a>/)
        assert.match(home, /<link rel="canonical" href="https:\/\/example\.dev\/">/)
        assert.equal(metaOf(home, 'description'), 'Who we are.')
        assert.equal(metaOf(home, 'og:site_name'), 'Site')
        assert.equal(metaOf(home, 'og:image'), `${SITE}/home.png`)
        assert.equal(metaOf(home, 'og:image:width'), '1200')
    })
})

test('the functions of a part the site does not have say how to add it', async () => {
    const files = {
        ...POSTS,
        'src/pages/index.astro': "---\nimport { getDocs } from '@jaamd/site/docs'\nawait getDocs()\n---\n",
    }
    await assert.rejects(
        buildSite(files, { blog: { routeBase: '/blog' } }),
        /needs the docs\. Add docs: \{\} to site\(\)/,
    )
})
