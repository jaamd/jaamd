/** The blog of the fixture: the index, the posts and the files beside them. */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openBuild } from '../../../../../tests/dist.mjs'
import { jsonLdOf, metaOf } from '../helpers.mjs'

const site = openBuild(fileURLToPath(new URL('../../fixture-blog/dist', import.meta.url)))

const SITE = 'https://blog.example.com'

const index = site.read('index.html')
const jaab = site.read('introducing-jaab/index.html')
const oxlint = site.read('oxlint/index.html')
const feed = site.read('rss.xml')

/** The hrefs of the posts an index lists, in order. */
const listed = (html) => {
    return [...html.matchAll(/class="blog-list-title" href="([^"]+)"/g)].map((match) => {
        return match[1]
    })
}

test('the index lists the posts newest first, then by slug on the same day, a page at a time', () => {
    assert.deepEqual(listed(index), ['/oxlint/', '/introducing-jaab/'])
    assert.deepEqual(listed(site.read('page/2/index.html')), ['/hello/', '/same-day/'])
    assert.ok(!site.files.includes('page/1/index.html'), 'the first page is the index itself')
    assert.ok(!site.files.includes('page/3/index.html'))

    assert.match(index, /Page 1 of 2[\s\S]*href="\/page\/2\/" rel="next">Older posts/)
    assert.match(site.read('page/2/index.html'), /href="\/" rel="prev">[\s\S]*Newer posts[\s\S]*Page 2 of 2/)
})

test('blog/index.md introduces the index, and is no post', () => {
    assert.match(index, /<h1 id="notes">Notes[\s\S]*Release notes, design choices and the occasional guide\./)
    assert.ok(!site.files.includes('index/index.html'))
})

test('a post has its date, its minutes and its authors above, its update below and its neighbours', () => {
    assert.match(jaab, /<time datetime="2026-11-22T00:00:00\.000Z">Nov 22, 2026<\/time>/)
    assert.match(jaab, /<span>1 min read<\/span>/)
    assert.match(jaab, /Updated <time datetime="2026-11-24T00:00:00\.000Z">Nov 24, 2026<\/time>/)
    assert.match(jaab, /href="\/hello\/" rel="prev"[\s\S]*href="\/oxlint\/" rel="next"/)

    // The blog's default author, then the two the post names.
    assert.match(jaab, /<span>Ada Lovelace<\/span><\/p>/)
    assert.match(
        oxlint,
        /<span>Ada Lovelace and <a href="https:\/\/example\.com\/grace" rel="author">Grace Hopper<\/a><\/span><\/p>/,
    )
})

test('a title in the frontmatter becomes the heading; one in the body stays', () => {
    assert.match(site.read('same-day/index.html'), /<h1>Same day<\/h1>/)

    const headings = site.read('hello/index.html').match(/<h1\b[^>]*>/g)
    assert.deepEqual(headings, ['<h1 id="hello-blog">'])
})

test('a link to the file of a post, or of the index, leads to its page', () => {
    const hello = site.read('hello/index.html')
    assert.match(hello, /<a href="\/oxlint\/#why">the move to oxlint<\/a>/)
    assert.match(hello, /<a href="\/">the index<\/a>/)
    assert.deepEqual(site.brokenLinks(), [])
})

test('a post has its table of contents and the page actions beside it', () => {
    const [aside] = jaab.match(/<aside class="site-page-aside[\s\S]*?<\/aside>/)
    assert.match(aside, /<a href="#three-ways-in" class="site-toc-link">/)
    assert.match(aside, /data-md-href="\/introducing-jaab\.md"/)
})

test('a post is an article, with its dates, tags and authors', () => {
    assert.equal(metaOf(jaab, 'og:type'), 'article')
    assert.equal(metaOf(jaab, 'article:published_time'), '2026-11-22T00:00:00.000Z')
    assert.equal(metaOf(jaab, 'article:modified_time'), '2026-11-24T00:00:00.000Z')
    assert.equal(metaOf(jaab, 'article:tag'), 'jaab')
    assert.match(
        oxlint,
        /<meta property="article:author" content="Ada Lovelace"><meta property="article:author" content="https:\/\/example\.com\/grace">/,
    )

    const data = jsonLdOf(jaab)
    assert.equal(data['@type'], 'BlogPosting')
    assert.equal(data.datePublished, '2026-11-22T00:00:00.000Z')
    // The site's social image, the one Open Graph has: Google asks an article for one.
    assert.equal(data.image, `${SITE}/og-image.png`)
    assert.equal(metaOf(jaab, 'og:image'), `${SITE}/og-image.png`)
})

test('without a description, a post has the text before <!-- more -->', () => {
    assert.equal(metaOf(jaab, 'description'), 'JAAB is a blog for Astro, on the same shell as JAAD.')
})

test('an alias redirects to its post, and stays out of the sitemap', () => {
    assert.match(site.read('posts/introducing-jaab/index.html'), /url=\/introducing-jaab\/"/)

    const sitemap = site.read('sitemap-0.xml')
    assert.match(sitemap, /<loc>https:\/\/blog\.example\.com\/introducing-jaab\/<\/loc>/)
    assert.doesNotMatch(sitemap, /posts\/introducing-jaab/)
})

test('the feed carries every post in full, with absolute urls, its tags and its authors', () => {
    assert.equal(feed.match(/<item>/g).length, 4)
    assert.match(feed, /<link>https:\/\/blog\.example\.com\/introducing-jaab\/<\/link>/)
    assert.match(feed, /<category>jaab<\/category><category>release<\/category>/)
    assert.match(feed, /<dc:creator>Ada Lovelace<\/dc:creator><dc:creator>Grace Hopper<\/dc:creator>/)
    assert.match(
        feed,
        /<atom:link href="https:\/\/blog\.example\.com\/rss\.xml" rel="self" type="application\/rss\+xml"\/>/,
    )
    // The local image, rendered as on the page and then made absolute.
    assert.match(feed, /src=&quot;https:\/\/blog\.example\.com\/_astro\/index\.[^&]+\.webp&quot;/)
    // Readers show a heading's link as a stray icon, and the marker as text.
    assert.doesNotMatch(feed, /jaamd-heading-link|&lt;!-- more/)
})

test('every page links the feed: in the head, in the header and in the footer', () => {
    for (const page of ['index.html', 'introducing-jaab/index.html', '404.html']) {
        const html = site.read(page)
        assert.match(html, /<link rel="alternate" type="application\/rss\+xml" title="Fixture blog" href="\/rss\.xml">/)
        assert.match(html, /<a href="\/rss\.xml" class="site-icon-button" aria-label="RSS feed"/)
        assert.match(
            html,
            /Built with <a href="https:\/\/docs\.jaamd\.org\/site">JAAB<\/a> · <a href="\/rss\.xml">RSS feed<\/a>/,
        )
    }
})

test('the blog has no search', () => {
    assert.doesNotMatch(index, /<site-search/)
    assert.ok(!site.files.includes('search-index.json'))
})

test('each post has its Markdown, its images where the build put them, and llms.txt lists it', () => {
    const markdown = site.read('introducing-jaab.md')
    assert.match(markdown, /^# Introducing JAAB\n/)
    assert.doesNotMatch(markdown, /<!-- more -->/)

    const [, src] = markdown.match(/!\[The index of a blog\]\(https:\/\/blog\.example\.com\/([^)]+)\)/)
    assert.ok(site.files.includes(src), `${src} was not built`)

    const llms = site.read('llms.txt')
    assert.match(llms, /^# Fixture blog\n\n> Build fixture for the blog of @jaamd\/site\.\n/)
    assert.match(llms, /- \[Moving every site to oxlint\]\(https:\/\/blog\.example\.com\/oxlint\.md\): One linter/)
    assert.match(site.read('llms-full.txt'), /^Source: https:\/\/blog\.example\.com\/introducing-jaab\.md$/m)
})
