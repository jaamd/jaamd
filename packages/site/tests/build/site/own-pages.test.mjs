/** Docs and a blog on pages of the project's own: `pages: false`, and the public methods. */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { unified } from '@astrojs/markdown-remark'
import { build } from 'astro'
import { allCss, pageCss } from '../../../../../tests/dist.mjs'
import jaamdSite from '../../../src/index.ts'
import { built, inline, project, removeProjects } from '../projects.mjs'

const SITE = 'https://example.dev'

const page = (body) => {
    return `<html lang={meta.head.language}>
    <head>
        <title>{meta.head.title}</title>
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

${page(`        <main data-page={index.page} data-pages={index.pages} data-newer={index.newerHref} data-older={index.olderHref} data-feed={index.feedHref}>
            {!index.ownHeading && <h1>{index.heading}</h1>}
            {Content && <Content />}
            <ol>{index.posts.map((post) => <li data-day={post.day}><a href={post.href}>{post.title}</a></li>)}</ol>
        </main>`)}`

const BLOG_POST = `---
import { getPost, postPaths } from '@jaamd/site/blog'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = postPaths

const { post, Content, headings, indexHref, alternates, meta } = await getPost(Astro.props.post)
---

${page(`        <main data-day={post.day} data-minutes={post.readingTime} data-older={post.older?.href} data-newer={post.newer?.href} data-index={indexHref}>
            <ul>{headings.map((heading) => <li><a href={'#' + heading.slug}>{heading.text}</a></li>)}</ul>
            <nav>{alternates.map((alternate) => <a data-lang={alternate.locale.code} href={alternate.href} />)}</nav>
            <article><Content /></article>
        </main>`)}`

const DOCS_PAGE = `---
import { docPaths, getDoc } from '@jaamd/site/docs'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = docPaths

const doc = await getDoc(Astro.props.page)
const { Content, meta } = doc
const items = doc.navigation.flatMap((group) => (group.type === 'page' ? [group.item] : group.items))
---

${page(`        <aside>{items.map((item) => <a href={item.href} data-active={String(item.isActive)}>{item.title}</a>)}</aside>
        <main data-minutes={doc.readingTime} data-previous={doc.previous?.href} data-next={doc.next?.href} data-crumbs={doc.breadcrumbs.map((crumb) => crumb.label).join('/')} data-edit={doc.editHref} data-markdown={doc.markdownHref}>
            <nav>{doc.alternates.map((alternate) => <a data-lang={alternate.locale.code} href={alternate.href} />)}</nav>
            <article><Content /></article>
        </main>`)}`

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

const OWN_BLOG = { 'src/pages/blog/[...index].astro': BLOG_INDEX, 'src/pages/blog/[...slug].astro': BLOG_POST }
const OWN_DOCS = { 'src/pages/docs/[...slug].astro': DOCS_PAGE }

const NO_PAGES = { docs: { routeBase: '/docs', pages: false }, blog: { routeBase: '/blog', perPage: 2, pages: false } }

after(() => {
    removeProjects()
})

/** Builds `files` with `options`, on Sätteri unless `astro` names another processor. */
async function buildSite(files, options, astro = {}) {
    const root = project(files)
    await build(inline(root, [jaamdSite({ title: 'Site', ...options })], { site: SITE, ...astro }))
    return { root, site: built(root) }
}

/** Stylesheets and fonts of the shell, which only the ready-made pages load. */
function shellFiles(root, site) {
    const css = allCss(join(root, 'dist')).match(/\.(blog-list|docs-container|site-header)\b/g) ?? []
    const fonts = site.files.filter((file) => {
        return file.endsWith('.woff2')
    })
    return [...css, ...fonts]
}

const PROCESSORS = {
    Sätteri: {},
    unified: { markdown: { processor: unified() } },
}

for (const [processor, astro] of Object.entries(PROCESSORS)) {
    describe(`docs and a blog on the project's own pages, with ${processor}`, () => {
        let root
        let site

        before(async () => {
            const files = { ...POSTS, ...PAGES, ...OWN_BLOG, ...OWN_DOCS }
            ;({ root, site } = await buildSite(files, { ...NO_PAGES, theme: 'dracula' }, astro))
        })

        test('getBlogIndex gives each page of the index, the introduction on the first', () => {
            const index = site.read('blog/index.html')
            assert.match(
                index,
                /data-page="1" data-pages="2" data-older="\/blog\/page\/2\/" data-feed="\/blog\/rss\.xml"/,
            )
            assert.match(index, /<h1 id="notes">Notes[\s\S]*What I write\./)
            assert.match(index, /<li data-day="2026-11-22"><a href="\/blog\/third\/">Third<\/a><\/li>/)

            const second = site.read('blog/page/2/index.html')
            assert.match(second, /data-newer="\/blog\/"[\s\S]*<h1>Notes<\/h1>[\s\S]*First/)
            assert.doesNotMatch(second, /<p>What I write\./)
        })

        test('getPost gives a post, its headings and its neighbours', () => {
            const second = site.read('blog/second/index.html')
            assert.match(
                second,
                /data-day="2026-11-21" data-minutes="1" data-older="\/blog\/first\/" data-newer="\/blog\/third\/" data-index="\/blog\/"/,
            )
            assert.match(second, /<li><a href="#more">More<\/a><\/li>/)
            assert.match(second, /<article><p>Text of Second\.<\/p>/)
        })

        test('getDoc gives a page, its navigation and what is around it', () => {
            const setup = site.read('docs/guides/setup/index.html')
            assert.match(setup, /<a href="\/docs\/" data-active="false">Intro<\/a>/)
            assert.match(setup, /<a href="\/docs\/guides\/setup\/" data-active="true">Setup<\/a>/)
            assert.match(setup, /data-previous="\/docs\/"/)
            assert.match(setup, /data-crumbs="Guides"/)
            assert.match(setup, /data-markdown="\/docs\/guides\/setup\.md"/)
            assert.match(setup, /<a href="\/docs\/intro\/">the intro<\/a>/)
            assert.match(site.read('docs/index.html'), /data-next="\/docs\/guides\/setup\/"/)
        })

        test('Meta writes the metadata of each page', () => {
            const second = site.read('blog/second/index.html')
            assert.match(second, /<title>Second \| Site<\/title>/)
            assert.match(second, /<link rel="canonical" href="https:\/\/example\.dev\/blog\/second\/">/)
            assert.match(second, /<meta property="article:published_time" content="2026-11-21T00:00:00\.000Z">/)
            assert.match(second, /"@type":"BlogPosting"/)
            assert.match(second, /type="application\/rss\+xml" title="Site" href="\/blog\/rss\.xml">/)

            const setup = site.read('docs/guides/setup/index.html')
            assert.match(setup, /<title>Setup \| Site<\/title>/)
            assert.match(setup, /"@type":"TechArticle"/)
            assert.match(site.read('docs/index.html'), /<title>Site<\/title>/)
        })

        test('the shell stays out of the build: its stylesheets, its fonts and its 404', () => {
            assert.deepEqual(shellFiles(root, site), [])
            assert.equal(site.files.includes('/404.html'), false)
        })

        test("each page has the Markdown's stylesheets and the theme's palette", () => {
            for (const path of ['blog/index.html', 'blog/second/index.html', 'docs/guides/setup/index.html']) {
                const css = pageCss(join(root, 'dist'), path)
                assert.match(css, /--jaamd-font-size:/, `${path}: the default values`)
                assert.match(css, /\.markdown-alert/, `${path}: the rules`)
                assert.match(css, /--jaamd-bg:\s*#282a36/, `${path}: the palette`)
            }
        })

        test('the files beside the pages are all there', () => {
            assert.equal(site.read('blog/rss.xml').match(/<item>/g)?.length, 3)
            assert.match(site.read('blog/second.md'), /Text of Second\./)
            assert.match(site.read('docs/guides/setup.md'), /# Setup/)
            assert.equal(JSON.parse(site.read('docs/search-index.json')).pages.length, 2)
            assert.match(
                site.read('llms.txt'),
                /\[Setup\][\s\S]*\[Second\]\(https:\/\/example\.dev\/blog\/second\.md\)/,
            )
            assert.match(site.read('blog/old/index.html'), /url=\/blog\/first\//)
            assert.match(site.read('docs/intro/index.html'), /url=\/docs\//)
        })
    })
}

describe('own pages in two languages', () => {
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
            'docs/it/02-setup.md': '# Installazione\n\nI passi.\n',
            ...OWN_BLOG,
            ...OWN_DOCS,
        }
        ;({ site } = await buildSite(files, NO_PAGES))
    })

    test('two files serve the index and the posts of every language', () => {
        assert.match(site.read('blog/index.html'), /<html lang="en"[\s\S]*href="\/blog\/last\/"/)
        assert.match(site.read('blog/page/2/index.html'), /href="\/blog\/hello\/"/)
        assert.match(site.read('blog/it/index.html'), /<html lang="it"[\s\S]*href="\/blog\/it\/hello\/"/)
        assert.match(site.read('blog/it/hello/index.html'), /<html lang="it"[\s\S]*Text of Ciao\./)
        assert.equal(site.files.includes('/blog/it/page/2/index.html'), false)
    })

    test('one file serves the docs of every language', () => {
        assert.match(site.read('docs/index.html'), /<html lang="en"[\s\S]*The docs\./)
        assert.match(site.read('docs/it/index.html'), /<html lang="it"[\s\S]*La guida\./)
        assert.match(site.read('docs/it/setup/index.html'), /I passi\./)
    })

    test('each page knows its translations, and says so in its head', () => {
        for (const [path, href] of [
            ['blog/hello/index.html', '/blog/it/hello/'],
            ['docs/setup/index.html', '/docs/it/setup/'],
        ]) {
            const html = site.read(path)
            assert.ok(html.includes(`<a data-lang="it" href="${href}">`), path)
            assert.ok(html.includes(`hreflang="it" href="https://example.dev${href}"`), path)
        }
    })
})

describe('ready-made docs beside a blog on its own pages', () => {
    let site

    before(async () => {
        const latest = [
            '---',
            "import { getPosts } from '@jaamd/site/blog'",
            "import { getDocs } from '@jaamd/site/docs'",
            'const [post] = await getPosts()',
            'const { pages, navigation } = await getDocs()',
            '---',
            '<p id="latest"><a href={post.href}>{post.title}</a></p>',
            '<p id="docs" data-groups={navigation.length}><a href={pages[0].href}>{pages[0].title}</a></p>',
            '',
        ].join('\n')
        const files = { ...POSTS, ...PAGES, ...OWN_BLOG, 'src/pages/index.astro': latest }
        const options = { docs: { routeBase: '/docs' }, blog: { routeBase: '/blog', pages: false } }
        ;({ site } = await buildSite(files, options))
    })

    test('the docs have the shell, the blog the pages of the project', () => {
        assert.match(site.read('docs/index.html'), /class="docs-container"/)
        assert.match(site.read('404.html'), /site-not-found/)

        const post = site.read('blog/second/index.html')
        assert.match(post, /<article><p>Text of Second\./)
        assert.doesNotMatch(post, /site-header/)
        assert.doesNotMatch(site.cssOf('blog/second/index.html'), /\.site-header/)
    })

    test('any page of the project reads the posts and the docs', () => {
        const home = site.read('index.html')
        assert.match(home, /<p id="latest"><a href="\/blog\/third\/">Third<\/a><\/p>/)
        assert.match(home, /<p id="docs" data-groups="2"><a href="\/docs\/">Intro<\/a><\/p>/)
    })
})

/** The files the guide has its reader write: each block that opens with its path. */
function guideFiles() {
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

    const { site } = await buildSite({ ...POSTS, ...PAGES, ...files }, NO_PAGES)
    assert.match(site.read('index.html'), /<a href="\/blog\/third\/">Third<\/a>/)
    assert.match(site.read('blog/index.html'), /<title>Notes \| Site<\/title>[\s\S]*Older posts/)
    assert.match(site.read('blog/second/index.html'), /<h1>Second<\/h1>[\s\S]*Text of Second\./)
    assert.match(site.read('docs/guides/setup/index.html'), /aria-current="page"[\s\S]*See <a/)
})

test('pages: false without pages of its own warns, naming where to write them', async (t) => {
    const written = []
    t.mock.method(process.stderr, 'write', (chunk) => {
        written.push(String(chunk))
        return true
    })
    t.mock.method(process.stdout, 'write', (chunk) => {
        written.push(String(chunk))
        return true
    })
    const options = { blog: { routeBase: '/blog', pages: false } }
    await buildSite(POSTS, options, { logLevel: 'warn' })
    t.mock.restoreAll()

    assert.match(
        written.join(''),
        /blog\.pages is false, and the project has no page at \/blog[\s\S]*src\/pages\/blog with @jaamd\/site\/blog/,
    )
})

test('without a theme, the code of its own pages has the colours of the default one', async () => {
    const { root } = await buildSite({ ...POSTS, ...OWN_BLOG }, { blog: { routeBase: '/blog', pages: false } })
    const css = pageCss(join(root, 'dist'), 'blog/second/index.html')
    assert.ok(css.includes('var(--shiki-light)') && css.includes('var(--shiki-dark)'))
})

test('the methods of a part the site does not have say how to add it', async () => {
    const files = {
        ...POSTS,
        'src/pages/index.astro': "---\nimport { getDocs } from '@jaamd/site/docs'\nawait getDocs()\n---\n",
    }
    await assert.rejects(
        buildSite(files, { blog: { routeBase: '/blog' } }),
        /needs the docs\. Add docs: \{\} to site\(\)/,
    )
})
