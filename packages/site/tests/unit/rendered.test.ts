import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
    decodeEntities,
    htmlText,
    pageChunks,
    pageDescription,
    pageHeadings,
    pageReadingMinutes,
    readingMinutes,
} from '../../src/content/rendered.ts'
import { renderedAs } from './rendered-html.ts'

// ── Text ─────────────────────────────────────────────────────────────────────

test('text keeps prose and drops code, controls and icons', () => {
    assert.equal(
        htmlText(
            '<p><strong>bold</strong> and <em>it</em> &#x26; <code>code</code></p><pre><code>const secret = 1</code></pre>' +
                '<button>Copy</button><p>Look <img src="/x.png" alt="a diagram"> here.<svg><title>x</title></svg></p>',
        ),
        'bold and it & code Look here.',
    )
})

test('a tag ends at its own `>`, not at one in an attribute', () => {
    assert.equal(
        htmlText('<p><img alt="a > b" src="x.png">Before <a title=\'c > d\' href="/">and after</a></p>'),
        'Before and after',
    )
})

test('entities are decoded, one that names no character stays as written', () => {
    assert.equal(decodeEntities('&lt;p&gt; &#233; &#x1F600;'), '<p> é 😀')
    assert.equal(decodeEntities('&#x110000; &unknown;'), '&#x110000; &unknown;')
})

// ── The table of contents ────────────────────────────────────────────────────

const slugsOf = (html: string) => {
    return pageHeadings(renderedAs(html)).map((heading) => {
        return heading.slug
    })
}

test('only h2 and h3 reach the table of contents, with the ids and the text the renderer gave them', () => {
    const html =
        '<h1 id="one">One</h1><h2 id="two">Two <code>it</code></h2><h3 id="three">Three</h3><h4 id="four">Four</h4>'
    assert.deepEqual(pageHeadings(renderedAs(html)), [
        { depth: 2, slug: 'two', text: 'Two it' },
        { depth: 3, slug: 'three', text: 'Three' },
    ])
})

test('headings inside a data-toc-ignore element stay out of it', () => {
    const html = [
        '<h2 id="setup">Setup</h2>',
        '<div data-toc-ignore class="demo">',
        '<h2 id="setup-1">Setup</h2>',
        '<div><h3 id="nested">Nested</h3></div>',
        '<img src="x.png">',
        '</div>',
        '<h2 id="setup-2">Setup</h2>',
    ]
    assert.deepEqual(slugsOf(html.join('\n')), ['setup', 'setup-2'])
})

// Writing about the attribute is not using it.
test('data-toc-ignore in inline code ignores nothing', () => {
    const html = '<p>Wrap headings in <code>&#x3C;div data-toc-ignore></code>.</p><h2 id="after">After</h2>'
    assert.deepEqual(slugsOf(html), ['after'])
})

// ── Splitting a page at its headings ─────────────────────────────────────────

test('a page is cut at its h2 and h3, the title left out', () => {
    const chunks = pageChunks({
        html:
            '<h1 id="title">Title</h1><p>Intro.</p><h2 id="one">One</h2><p>First.</p>' +
            '<h3 id="two">Two</h3><p>Second.</p><h4 id="deep">Deep</h4><p>Still second.</p>',
    })
    assert.deepEqual(
        chunks.map((chunk) => {
            return [chunk.heading?.slug ?? null, chunk.text]
        }),
        [
            [null, 'Intro.'],
            ['one', 'First.'],
            ['two', 'Second. Deep Still second.'],
        ],
    )
})

test('a stretch of a page keeps the text of its code blocks, apart from its prose', () => {
    const [intro, setup] = pageChunks({
        html:
            '<p>Intro.</p><h2 id="setup">Setup</h2><p>Write it.</p>' +
            '<pre><code><span>defineConfig</span>({ title })</code></pre>',
    })
    assert.equal(intro?.code, '')
    assert.equal(setup?.text, 'Write it.')
    assert.equal(setup?.code, 'defineConfig({ title })')
})

// ── The description ──────────────────────────────────────────────────────────

test('the description is the first paragraph that does not repeat the title', () => {
    const html = '<h1 id="t">Tables</h1><p>Tables</p><p>The real summary sentence.</p>'
    assert.equal(pageDescription(renderedAs(html), 'Tables'), 'The real summary sentence.')
    assert.equal(pageDescription(renderedAs('<h1 id="only">Only</h1>'), 'Only'), null)
    assert.equal(pageDescription(undefined, 'Only'), null)
})

test('an alert title is not a description', () => {
    const html =
        '<blockquote class="markdown-alert"><p class="markdown-alert-title">Note</p><p>Read this.</p></blockquote>'
    assert.equal(pageDescription(renderedAs(html), 'T'), 'Read this.')
})

test('a long description is cut at a word', () => {
    const description = pageDescription(renderedAs(`<p>${'word '.repeat(60)}</p>`), 'T') ?? ''
    assert.ok(description.length <= 156, description)
    assert.match(description, /word…$/)
})

// ── Reading time ─────────────────────────────────────────────────────────────

test('reading time is at least a minute, then one per 200 words', () => {
    assert.equal(readingMinutes(''), 1)
    assert.equal(readingMinutes('word '.repeat(200)), 1)
    assert.equal(readingMinutes('word '.repeat(201)), 2)
    // Punctuation on its own is no word, nor does it make two of one.
    assert.equal(readingMinutes(`${'word '.repeat(200)} — — —`), 1)
    assert.equal(readingMinutes('self-hosted '.repeat(200)), 1)
})

test('reading time counts the words of languages that write no spaces', () => {
    assert.equal(readingMinutes('使用命令安装文档站点。'), 1)
    assert.ok(readingMinutes('使用命令安装文档站点。'.repeat(100)) > 1)
})

test("a page's reading time counts its text, not its markup", () => {
    const html = `<h1 id="t">Title</h1><p>${'<code>word</code> '.repeat(201)}</p>`
    assert.equal(pageReadingMinutes({ html }), 2)
    assert.equal(pageReadingMinutes(undefined), 1)
})
