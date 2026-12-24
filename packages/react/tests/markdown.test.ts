/** `<Markdown>` on a server. */

import type { ComponentProps } from 'react'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Markdown, MarkdownContent, renderMarkdown } from '../src/index.ts'

const SOURCE = '## Setup\n\n:::toc\n- [Setup](#setup)\n:::\n\n| A |\n| - |\n| 1 |\n\n![A](a.png) and [home](/)\n'

const render = (props: ComponentProps<typeof Markdown>) => {
    return renderToStaticMarkup(createElement(Markdown, props))
}

/** Without what the two serializers write in their own way, and the preload React adds for an image. */
const normalized = (html: string) => {
    return html
        .replace(/<link rel="preload"[^>]*>/, '')
        .replaceAll('/>', '>')
        .replace(/>\n</g, '><')
}

test('writes what `<MarkdownContent>` shows of `renderMarkdown()`', () => {
    const content = renderToStaticMarkup(createElement(MarkdownContent, { html: renderMarkdown(SOURCE) }))
    assert.equal(normalized(render({ children: SOURCE })), normalized(content))
})

test('the attributes go on the wrapper, with the class the styles need', () => {
    const html = render({ as: 'article', id: 'post', className: 'prose', children: 'Hi' })
    assert.equal(html, '<article id="post" class="jaamd-content prose"><p>Hi</p></article>')
})

test('no source is an empty wrapper', () => {
    for (const children of [undefined, null, '']) {
        assert.equal(render({ children }), '<div class="jaamd-content"></div>')
    }
})

test('text mixed with values is refused, saying how to write it', () => {
    // What JSX makes of `<Markdown># Hi {name}</Markdown>`.
    const children = ['# Hi ', 'Ada'] as unknown as string
    assert.throws(() => {
        render({ children })
    }, /one string/)
})

test('`components` render the elements, those JAAMD writes included', () => {
    const Link = ({ href, ...props }: ComponentProps<'a'> & { href: string }) => {
        return createElement('a', { ...props, href: `/base${href}` })
    }
    const html = render({ components: { a: Link, h2: 'h3' }, children: SOURCE })

    assert.match(html, /<h3 id="setup">Setup<a class="jaamd-heading-link" [^>]*href="\/base#setup"/)
    assert.match(html, /<li><a href="\/base#setup">Setup<\/a>/)
    assert.match(html, /<a href="\/base\/">home<\/a>/)
})
