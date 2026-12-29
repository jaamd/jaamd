import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeEntities, htmlText, pageReadingMinutes, readingMinutes } from '../../src/content/rendered.ts'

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
