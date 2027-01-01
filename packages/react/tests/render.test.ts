/** Markdown to HTML: JAAMD's blocks, what the source may not do, and what a project adds. */

import type { Root } from 'hast'
import type { Root as MdastRoot } from 'mdast'
import type { Plugin } from 'unified'
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import rehypeRaw from 'rehype-raw'
import remarkGfm from 'remark-gfm'
import { createHighlighter } from 'shiki'
import { visit } from 'unist-util-visit'
import { renderMarkdown } from '../src/index.ts'

const SOURCE = `## Setup

> [!TIP]
> Heat the water first.

:::code-tabs
\`\`\`bash npm
npm install kettle
\`\`\`
\`\`\`bash pnpm
pnpm add kettle
\`\`\`
:::

:::toc[On this page]
- [Setup](#setup)
:::

| Option | Default |
| ------ | ------- |
| timer  | none    |

![A kettle](kettle.png)

Then :spoiler[pour].
`

test('every block of JAAMD is in the HTML, with nothing left for the browser to wrap', () => {
    const html = renderMarkdown(SOURCE)

    assert.match(html, /<h2 id="setup">Setup<a class="jaamd-heading-link" href="#setup"/)
    assert.match(html, /<div class="markdown-alert markdown-alert-tip"/)
    assert.equal(html.match(/role="tabpanel"/g)?.length, 2)
    assert.match(html, /<nav class="jaamd-toc" aria-label="On this page">/)
    assert.match(html, /<div class="jaamd-table-wrapper"><table>/)
    assert.match(
        html,
        /<button [^>]*class="jaamd-lightbox-trigger"[^>]*><img src="kettle.png" alt="A kettle"><\/button>/,
    )
    assert.match(html, /<span class="jaamd-spoiler">pour<\/span>/)
})

test('an attribute written on a directive stays out of the HTML', () => {
    const html = renderMarkdown(':spoiler[x]{onclick="run()"}\n\n:::other{onclick="run()"}\nx\n:::\n')
    assert.equal(html, '<p><span class="jaamd-spoiler">x</span></p>\n<div><p>x</p></div>')
    assert.doesNotMatch(renderMarkdown(':::note{onclick="run()"}\nx\n:::\n'), /onclick/)
})

test('`features` and `labels` are those of the Astro integration', () => {
    const html = renderMarkdown(SOURCE, {
        features: { alerts: false, tables: false, lightbox: false },
        labels: { headingLink: 'Vai alla sezione' },
    })

    assert.doesNotMatch(html, /markdown-alert|jaamd-table-wrapper|jaamd-lightbox-trigger/)
    assert.match(html, /aria-label="Vai alla sezione: Setup"/)
})

describe('HTML in the Markdown', () => {
    const source = 'Press <kbd>Esc</kbd>.\n\n<!-- a note -->\n\n<div onclick="run()">Hi</div>\n'

    test('is shown as text, without its comments', () => {
        const html = renderMarkdown(source)
        assert.match(html, /<p>Press &#x3C;kbd>Esc&#x3C;\/kbd>\.<\/p>/)
        assert.match(html, /&#x3C;div onclick="run\(\)">Hi&#x3C;\/div>/)
        assert.doesNotMatch(html, /a note|<div|<kbd/)
    })

    test('becomes elements with rehype-raw, and gets what the Markdown gets', () => {
        const html = renderMarkdown(`${source}\n<h2>By hand</h2>\n<table><tr><td>1</td></tr></table>\n`, {
            rehypePlugins: [rehypeRaw],
        })
        assert.match(html, /<kbd>Esc<\/kbd>/)
        assert.match(html, /<h2 id="by-hand">By hand<a class="jaamd-heading-link"/)
        assert.match(html, /<div class="jaamd-table-wrapper"><table>/)
    })
})

describe('an address that could run code', () => {
    const unsafe = [
        'javascript:alert(1)',
        'JavaScript:alert(1)',
        'java&Tab;script:alert(1)',
        'java&NewLine;script:alert(1)',
        '&#1;javascript:alert(1)',
        '&#x6A;avascript:alert(1)',
        'javascript&colon;alert(1)',
        'vbscript:run',
        'data:text/html,hi',
        'unknown:x',
    ]
    for (const address of unsafe) {
        test(`${address} goes, and leaves the text`, () => {
            assert.equal(renderMarkdown(`[read **this**](<${address}>)`), '<p>read <strong>this</strong></p>')
            assert.equal(renderMarkdown(`![a kettle](<${address}>)`), '<p>a kettle</p>')
            assert.equal(renderMarkdown(`[this][x]\n\n[x]: <${address}>`), '<p>this</p>')
        })
    }

    test('any other stays as it is', () => {
        const safe = [
            'https://x.dev',
            'HTTP://x.dev',
            'mailto:a@x.dev',
            'tel:+39',
            '//x.dev',
            '/a:b',
            'a/b:c',
            '?a:b',
            '#a:b',
            '',
        ]
        for (const address of safe) {
            assert.equal(renderMarkdown(`[a](<${address}>)`), `<p><a href="${address}">a</a></p>`)
        }
        assert.match(renderMarkdown('![a](data:image/png;base64,AA)'), /<img src="data:image\/png;base64,AA"/)
    })

    test('written by a plugin of the project, is the business of the project', () => {
        const editorLinks: Plugin<[], Root> = () => {
            return (tree) => {
                visit(tree, 'element', (node) => {
                    if (node.tagName === 'a') {
                        node.properties.href = 'vscode:extension/kettle'
                    }
                })
            }
        }
        assert.match(renderMarkdown('[a](b)', { rehypePlugins: [editorLinks] }), /href="vscode:extension\/kettle"/)
    })
})

describe('plugins of the project', () => {
    test('a remark plugin finds the directives, before the fallback takes those left', () => {
        const badges: Plugin<[], MdastRoot> = () => {
            return (tree) => {
                visit(tree, 'textDirective', (node) => {
                    if (node.name === 'badge') {
                        node.data = { hName: 'mark' }
                    }
                })
            }
        }
        const html = renderMarkdown('A :badge[new] and :other[one].', { remarkPlugins: [badges] })
        assert.equal(html, '<p>A <mark>new</mark> and :other[one].</p>')
    })

    test('remark-gfm, already in, changes nothing when added', () => {
        const source = `${SOURCE}\n- [x] Done\n\n~~Old~~ www.x.dev and a note[^1].\n\n[^1]: Here.\n`
        assert.equal(renderMarkdown(source, { remarkPlugins: [remarkGfm] }), renderMarkdown(source))
    })
})

describe('the colours of the code', async () => {
    const highlighter = await createHighlighter({ themes: ['nord', 'github-light'], langs: ['ts'] })
    const source = '```ts {1}\nconst a = 1\n```\n\n```rust\nlet a = 1;\n```\n'

    test('come from the highlighter, in its first theme', () => {
        const html = renderMarkdown(source, { highlighter })
        assert.match(html, /<pre class="shiki nord"/)
        assert.match(html, /<span style="color:#[0-9A-F]{6}">const<\/span>/i)
    })

    test('a language it has not loaded stays plain', () => {
        assert.match(renderMarkdown(source, { highlighter }), /<pre><code class="language-rust">let a = 1;\n/)
    })

    test('`theme` names one, or a light and a dark one', () => {
        assert.match(renderMarkdown(source, { highlighter, theme: 'github-light' }), /<pre class="shiki github-light"/)

        const both = renderMarkdown(source, { highlighter, theme: { light: 'github-light', dark: 'nord' } })
        assert.match(both, /<span style="--shiki-light:#[0-9A-F]{6};--shiki-dark:#[0-9A-F]{6}">const<\/span>/i)
    })

    test('what follows the language reaches the transformers', () => {
        const seen: unknown[] = []
        const recording = {
            ...highlighter,
            codeToHast: (code: string, options: Parameters<typeof highlighter.codeToHast>[1]) => {
                seen.push(options.meta)
                return highlighter.codeToHast(code, options)
            },
        }
        renderMarkdown(source, { highlighter: recording })
        assert.deepEqual(seen, [{ __raw: '{1}' }])
    })
})
