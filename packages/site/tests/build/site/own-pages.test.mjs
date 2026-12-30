/** Docs and a blog on pages of the project's own: `pages: false`, and the public functions. */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, describe, test } from 'node:test'
import { unified } from '@astrojs/markdown-remark'
import { SITE, buildSite, metaOf } from '../helpers.mjs'

const document = (body) => {
    return `<html lang={meta.language}>
    <head>
        <title>{meta.title}</title>
        <Meta {...meta} />
    </head>
    <body>
${body}
    </body>
</html>
`
}

const BLOG_INDEX = `---
import { getBlogIndex, indexPagePaths } from '@jaamd/site/blog'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = indexPagePaths

const index = await getBlogIndex(Astro.props)
const { Content, meta } = index
---

${document(`        <main data-page={index.page} data-pages={index.pages} data-newer={index.newerHref} data-older={index.olderHref} data-feed={index.feedHref}>
            {!index.ownHeading && <h1>{index.heading}</h1>}
            {Content && <Content />}
            <ol>{index.posts.map((post) => <li><a href={post.href}>{post.title}</a></li>)}</ol>
        </main>`)}`

const BLOG_POST = `---
import { getPost, postPaths } from '@jaamd/site/blog'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = postPaths

const { post, Content, headings, indexHref, alternates, meta } = await getPost(Astro.props.post)
---

${document(`        <main data-minutes={post.readingTime} data-older={post.older?.href} data-newer={post.newer?.href} data-index={indexHref}>
            <ul>{headings.map((heading) => <li><a href={'#' + heading.slug}>{heading.text}</a></li>)}</ul>
            <nav>{alternates.map((alternate) => <a data-lang={alternate.locale.code} href={alternate.href} />)}</nav>
            <article class="jaamd-content"><Content /></article>
        </main>`)}`

const DOCS_PAGE = `---
import { docPaths, getDoc } from '@jaamd/site/docs'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = docPaths

const { page, Content, navigation, previous, next, alternates, meta } = await getDoc(Astro.props.page)
const items = navigation.flatMap((group) => (group.type === 'page' ? [group.item] : group.items))
---

${document(`        <aside>{items.map((item) => <a href={item.href} data-active={String(item.isActive)}>{item.title}</a>)}</aside>
        <main data-previous={previous?.href} data-next={next?.href} data-crumbs={page.breadcrumbs.map((crumb) => crumb.label).join('/')} data-markdown={page.markdownHref}>
            <nav>{alternates.map((alternate) => <a data-lang={alternate.locale.code} href={alternate.href} />)}</nav>
            <article class="jaamd-content"><Content /></article>
        </main>`)}`

const OWN_BLOG = { 'src/pages/blog/[...index].astro': BLOG_INDEX, 'src/pages/blog/[...slug].astro': BLOG_POST }
const OWN_DOCS = { 'src/pages/docs/[...slug].astro': DOCS_PAGE }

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
        const files = { ...POSTS, ...PAGES, ...OWN_BLOG, ...OWN_DOCS }
        site = await buildSite(files, { ...NO_PAGES, theme: 'dracula' })
    })

    test('getBlogIndex gives each page of the index, the introduction on the first', () => {
        const index = site.read('blog/index.html')
        assert.match(index, /data-page="1" data-pages="2" data-older="\/blog\/page\/2\/" data-feed="\/blog\/rss\.xml"/)
        assert.match(index, /<h1 id="notes">Notes[\s\S]*What I write\./)
        assert.match(index, /<li><a href="\/blog\/third\/">Third<\/a><\/li>/)

        const second = site.read('blog/page/2/index.html')
        assert.match(second, /data-newer="\/blog\/"[\s\S]*<h1>Notes<\/h1>[\s\S]*First/)
        assert.doesNotMatch(second, /<p>What I write\./)
    })

    test('getPost gives a post, its headings and its neighbours', () => {
        const second = site.read('blog/second/index.html')
        assert.match(
            second,
            /data-minutes="1" data-older="\/blog\/first\/" data-newer="\/blog\/third\/" data-index="\/blog\/"/,
        )
        assert.match(second, /<li><a href="#more">More<\/a><\/li>/)
        assert.match(second, /<article class="jaamd-content"><p>Text of Second\.<\/p>/)
    })

    test('getDoc gives a page, its navigation and what is around it', () => {
        const setup = site.read('docs/guides/setup/index.html')
        assert.match(setup, /<a href="\/docs\/" data-active="false">Intro<\/a>/)
        assert.match(setup, /<a href="\/docs\/guides\/setup\/" data-active="true">Setup<\/a>/)
        assert.match(setup, /data-previous="\/docs\/" data-crumbs="Guides" data-markdown="\/docs\/guides\/setup\.md"/)
        assert.match(setup, /<a href="\/docs\/">the intro<\/a>/)
        assert.match(site.read('docs/index.html'), /data-next="\/docs\/guides\/setup\/"/)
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
            ...OWN_BLOG,
            ...OWN_DOCS,
        }
        site = await buildSite(files, NO_PAGES, { markdown: { processor: unified() } })
    })

    test('two files serve the index and the posts of every language', () => {
        assert.match(site.read('blog/index.html'), /<html lang="en"[\s\S]*href="\/blog\/last\/"/)
        assert.match(site.read('blog/page/2/index.html'), /href="\/blog\/hello\/"/)
        assert.match(site.read('blog/it/index.html'), /<html lang="it"[\s\S]*href="\/blog\/it\/hello\/"/)
        assert.ok(!site.files.includes('blog/it/page/2/index.html'))

        const ciao = site.read('blog/it/hello/index.html')
        assert.match(ciao, /<html lang="it"[\s\S]*<li><a href="#more">More<\/a><\/li>[\s\S]*Text of Ciao\./)
        assert.match(ciao, /class="markdown-alert markdown-alert-note"/)
    })

    test('one file serves the docs of every language', () => {
        assert.match(site.read('docs/index.html'), /<html lang="en"[\s\S]*The docs\./)
        assert.match(site.read('docs/it/index.html'), /<html lang="it"[\s\S]*La guida\./)
        assert.match(site.read('docs/it/setup/index.html'), /<a href="\/docs\/it\/">Introduzione<\/a>/)
    })

    test('each page knows its translations, and says so in its head', () => {
        const translations = {
            'blog/hello/index.html': '/blog/it/hello/',
            'docs/setup/index.html': '/docs/it/setup/',
        }
        for (const [page, href] of Object.entries(translations)) {
            const html = site.read(page)
            assert.ok(html.includes(`<a data-lang="it" href="${href}">`), page)
            assert.ok(html.includes(`hreflang="it" href="${SITE}${href}"`), page)
        }
    })
})

describe('ready-made docs beside a blog on its own pages', () => {
    let site

    before(async () => {
        const home = `---
import { getPosts } from '@jaamd/site/blog'
import { getDocs } from '@jaamd/site/docs'
import Meta from '@jaamd/site/Meta.astro'

const [post] = await getPosts()
const { pages } = await getDocs()
---

<html lang="en">
    <head>
        <title>Home</title>
        <Meta title="Home" description="Who we are." image="/home.png" imageSize={{ width: 1200, height: 630 }} />
    </head>
    <body>
        <a href={post.href}>{post.title}</a>
        <a href={pages[0].href}>{pages[0].title}</a>
    </body>
</html>
`
        const files = { ...POSTS, ...PAGES, ...OWN_BLOG, 'src/pages/index.astro': home }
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

    test('any page of the project reads the posts and the docs, and has its metadata', () => {
        const home = site.read('index.html')
        assert.match(home, /<a href="\/blog\/third\/">Third<\/a>/)
        assert.match(home, /<a href="\/docs\/">Intro<\/a>/)
        assert.match(home, /<link rel="canonical" href="https:\/\/example\.dev\/">/)
        assert.equal(metaOf(home, 'description'), 'Who we are.')
        assert.equal(metaOf(home, 'og:site_name'), 'Site')
        assert.equal(metaOf(home, 'og:image'), `${SITE}/home.png`)
        assert.equal(metaOf(home, 'og:image:width'), '1200')
    })
})

/** The files the guide has its reader write: each block that opens with its path. */
const guideFiles = () => {
    const guide = readFileSync(new URL('../../../docs/02-guides/05-own-pages.md', import.meta.url), 'utf8')
    const blocks = [...guide.matchAll(/```astro\n(---\n\/\/ (src\/\S+)\n[\s\S]*?)```/g)]
    return Object.fromEntries(
        blocks.map(([, source, path]) => {
            return [path, source]
        }),
    )
}

test("the guide's examples build as they are written", async () => {
    const files = guideFiles()
    assert.deepEqual(Object.keys(files).toSorted(), [
        'src/layouts/Layout.astro',
        'src/pages/blog/[...index].astro',
        'src/pages/blog/[...slug].astro',
        'src/pages/docs/[...slug].astro',
        'src/pages/index.astro',
    ])

    const site = await buildSite({ ...POSTS, ...PAGES, ...files }, NO_PAGES)
    assert.match(site.read('index.html'), /<a href="\/blog\/third\/">Third<\/a>/)
    assert.match(site.read('blog/index.html'), /<title>Notes \| Site<\/title>[\s\S]*Older posts/)
    assert.match(site.read('blog/second/index.html'), /Nov 21, 2026[\s\S]*<h1>Second<\/h1>[\s\S]*Text of Second\./)
    assert.match(site.read('docs/guides/setup/index.html'), /aria-current="page"[\s\S]*See <a/)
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
