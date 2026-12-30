import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markdownPathFor, prefersMarkdown } from '../../src/content/negotiation.ts'

const asks = (accept: string) => {
    return prefersMarkdown(new Request('https://d.dev/', { headers: { Accept: accept } }))
}

test('Markdown is preferred only when asked for above HTML', () => {
    assert.equal(asks('text/markdown, text/html;q=0.5'), true)
    assert.equal(asks('text/markdown;q=0.5, text/html'), false)
    assert.equal(asks('text/html,application/xhtml+xml,*/*;q=0.8'), false)
    assert.equal(asks('*/*'), false)
})

test('a quality is read in any case and with spaces, one that is no number is none', () => {
    assert.equal(asks('text/markdown;Q=0.2, text/html;q=0.1'), true)
    assert.equal(asks('Text/Markdown; q = 0.3, text/html;q=0.1'), true)
    assert.equal(asks('text/markdown;q=nope, text/html;q=0.1'), false)
})

test('a page path gets its Markdown path, a file and an opener their own', () => {
    assert.equal(markdownPathFor('/guides/setup/'), '/guides/setup.md')
    assert.equal(markdownPathFor('/guides/setup'), '/guides/setup.md')
    assert.equal(markdownPathFor('/search-index.json'), null)
    assert.equal(markdownPathFor('/', { '/': '/introduction.md' }), '/introduction.md')
    assert.equal(markdownPathFor('/docs/', { '/docs': '/docs/welcome.md' }), '/docs/welcome.md')
})
