/** The plugins on a bare processor, with no framework around them. */

import type { Element, Root } from 'hast'
import type { Root as MdastRoot } from 'mdast'
import type { HastPluginDefinition, MdastPluginDefinition } from 'satteri'
import type { Plugin } from 'unified'
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { Window } from 'happy-dom'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { markdownToHtml } from 'satteri'
import { unified } from 'unified'
import { CONTINUE, SKIP, visit } from 'unist-util-visit'
import { hasExpression, splitCodeTabMeta, tocBlock } from '../src/render.ts'
import { satteriPlugins, type SatteriOptions } from '../src/satteri/index.ts'
import { remarkAlert, unifiedPlugins, type UnifiedOptions } from '../src/unified/index.ts'

const SOURCE = `## Setup

> [!WARNING]
> Careful.

:::code-tabs
\`\`\`bash npm
npm install
\`\`\`
\`\`\`bash pnpm
pnpm add
\`\`\`
:::

:::toc[On this page]
- [Setup](#setup)
:::

:::toc
- [Setup](#setup)
:::

The butler :spoiler[did it].

:::spoiler
Hidden block.
:::

:::unknown
Kept.
:::

| a | b |
| - | - |
| 1 | 2 |
`

const slug = (text: string) => {
    return text.toLowerCase().replace(/ /g, '-')
}

/** Stand-ins for the id plugin an adapter supplies. */
const rehypeIds: Plugin<[], Root> = () => {
    return (tree) => {
        for (const node of tree.children) {
            if (node.type !== 'element' || !/^h[1-6]$/.test(node.tagName)) {
                continue
            }
            const text = (node as Element).children
                .map((child) => {
                    return 'value' in child ? child.value : ''
                })
                .join('')
            node.properties.id = slug(text)
        }
    }
}

const satteriIds: HastPluginDefinition = {
    name: 'test-heading-ids',
    element: {
        filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
        visit(node, ctx) {
            ctx.setProperty(node, 'id', slug(ctx.textContent(node)))
        },
    },
}

type Options = Pick<UnifiedOptions & SatteriOptions, 'features' | 'labels'>

const processors = {
    async unified(options: Options = {}, source = SOURCE) {
        const { remarkPlugins, rehypePlugins } = unifiedPlugins({ ...options, headingIds: rehypeIds })
        const file = await unified()
            .use(remarkParse)
            .use(remarkGfm)
            .use(remarkPlugins)
            .use(remarkRehype, { allowDangerousHtml: true })
            .use(rehypePlugins)
            .use(rehypeStringify, { allowDangerousHtml: true })
            .process(source)
        return String(file)
    },
    async satteri(options: Options = {}, source = SOURCE) {
        const result = await markdownToHtml(source, satteriPlugins({ ...options, headingIds: satteriIds }))
        return typeof result === 'string' ? result : result.html
    },
}

const ATTRIBUTE_ENTITIES: Record<string, string> = {
    '&quot;': '"',
    '&#x22;': '"',
    '&amp;': '&',
    '&#x26;': '&',
    '&lt;': '<',
    '&#x3C;': '<',
}

/** An attribute value as written by either serializer, entities decoded. */
const decodeAttribute = (value: string) => {
    return value.replace(/&quot;|&#x22;|&amp;|&#x26;|&lt;|&#x3C;/g, (entity) => {
        return ATTRIBUTE_ENTITIES[entity] ?? entity
    })
}

const count = (html: string, pattern: RegExp) => {
    return (html.match(pattern) ?? []).length
}

for (const [name, render] of Object.entries(processors)) {
    describe(name, () => {
        test('alerts, of the five types', async () => {
            for (const type of ['note', 'tip', 'important', 'warning', 'caution']) {
                const html = await render({}, `> [!${type.toUpperCase()}]\n> Body.\n`)
                assert.match(html, new RegExp(`<div class="markdown-alert markdown-alert-${type}" dir="auto">`))
                assert.match(html, /<p class="markdown-alert-title" dir="auto">/)
                assert.doesNotMatch(html, /\[!/)
            }
        })

        // A file saved on Windows, or checked out there with core.autocrlf.
        test('alert in a file with CRLF line endings', async () => {
            const html = await render({}, '> [!NOTE]\r\n> Body.\r\n')
            assert.match(html, /<div class="markdown-alert markdown-alert-note" dir="auto">/)
            assert.doesNotMatch(html, /\[!NOTE\]/)
        })

        test('asides, each in the colours Starlight gives it', async () => {
            const alerts = { note: 'note', tip: 'tip', caution: 'warning', danger: 'caution' }

            for (const [aside, alert] of Object.entries(alerts)) {
                const title = aside.charAt(0).toUpperCase() + aside.slice(1)
                const html = await render({}, `:::${aside}\nBody.\n:::\n`)
                assert.match(html, new RegExp(`<div class="markdown-alert markdown-alert-${alert}" dir="auto">`))
                assert.match(html, new RegExp(`<p class="markdown-alert-title" dir="auto"><svg.*</svg>${title}</p>`))
                assert.match(html, /<p>Body\.<\/p>/)
            }
        })

        test('the title of an aside keeps its formatting and its times, in one element', async () => {
            const html = await render({}, ':::tip[Use `npm` at 10:30]{icon="heart"}\nBody.\n:::\n')
            assert.match(html, /<\/svg><span>Use <code>npm<\/code> at 10:30<\/span><\/p>/)
            assert.doesNotMatch(html, /heart/)
        })

        test('an aside with an empty title takes the name of its type', async () => {
            const html = await render({}, ':::note[]\nBody.\n:::\n')
            assert.match(html, /<\/svg>Note<\/p>/)
        })

        test('an aside can hold another, and the other blocks', async () => {
            const html = await render({}, '::::note\n:::danger\nThe :spoiler[butler].\n:::\n::::\n')
            assert.match(html, /markdown-alert-note[\s\S]*markdown-alert-caution/)
            assert.match(html, /<span class="jaamd-spoiler">butler<\/span>/)
        })

        test('steps, numbered from where the list starts, with blocks in them', async () => {
            const html = await render({}, '::::steps\n3. One\n\n   :::note\n   Inner.\n   :::\n\n4. Two\n::::\n')
            const page = new Window().document
            page.body.innerHTML = html

            const list = page.querySelector('body > ol.jaamd-steps')
            assert.ok(list, html)
            assert.equal(list.getAttribute('role'), 'list')
            assert.equal(list.getAttribute('start'), '3')
            assert.equal(list.children.length, 2)
            assert.ok(list.querySelector('li:first-child > .markdown-alert-note'))
        })

        test('steps keep what is around the list, and need a numbered one', async () => {
            const around = await render({}, ':::steps\nBefore.\n\n1. One\n\nAfter.\n:::\n')
            assert.match(around, /<p>Before\.<\/p>\s*<ol class="jaamd-steps"[\s\S]*<\/ol>\s*<p>After\.<\/p>/)

            const bullets = await render({}, ':::steps\n- One\n:::\n')
            assert.doesNotMatch(bullets, /jaamd-steps/)
            assert.match(bullets, /<div>\s*<ul>/)
        })

        test('a file tree tells files, folders and what is left out', async () => {
            const source = [
                ':::file-tree',
                '',
                '- **astro.config.mjs** the `key` at 10:30',
                '- `my file.TXT`',
                '- LICENSE',
                '',
                '- src',
                '    - pages/',
                '    - ...',
                '- …',
                '',
                ':::',
                '',
            ].join('\n')
            const page = new Window().document
            page.body.innerHTML = await render({}, source)

            const entries = [...page.querySelectorAll('.jaamd-file-tree li')].map((entry) => {
                const line = (entry.textContent ?? '').trim().split('\n')[0]
                return [line, entry.getAttribute('data-type'), entry.getAttribute('data-ext')]
            })
            assert.deepEqual(entries, [
                ['astro.config.mjs the key at 10:30', 'file', 'mjs'],
                ['my file.TXT', 'file', 'txt'],
                ['LICENSE', 'file', null],
                ['src', 'folder', null],
                ['pages/', 'folder', null],
                ['...', 'more', null],
                ['…', 'more', null],
            ])
            assert.equal(page.querySelector('.jaamd-file-tree-comment')?.innerHTML, 'the <code>key</code> at 10:30')
            assert.equal(page.querySelector('.jaamd-file-tree p'), null, 'the blank lines made paragraphs')
        })

        test('a file tree without a list stays a plain block', async () => {
            const html = await render({}, ':::file-tree\nText.\n:::\n')
            assert.match(html, /<div><p>Text\.<\/p><\/div>/)
        })

        test('code tabs', async () => {
            const html = await render()
            assert.match(html, /<div class="jaamd-code-tabs" id="jaamd-tabs-[a-z0-9]+"/)
            assert.equal(count(html, /class="jaamd-code-tab-btn"/g), 2)
            assert.equal(count(html, /class="jaamd-code-tab-panel"/g), 2)
            assert.equal(count(html, /role="tab" aria-selected="true"/g), 1)
            assert.equal(count(html, /class="jaamd-code-tab-panel" data-active/g), 1)
        })

        test('code tabs carry the key that syncs them, and no other attribute', async () => {
            const tabs = '```bash npm\nx\n```\n:::\n'
            const html = await render({}, `:::code-tabs{sync="pm" onclick="x"}\n${tabs}`)
            assert.match(html, /<div class="jaamd-code-tabs" id="[^"]+" data-sync="pm">/)
            assert.doesNotMatch(html, /onclick/)

            for (const empty of ['', '{sync}', '{sync=" "}']) {
                assert.doesNotMatch(await render({}, `:::code-tabs${empty}\n${tabs}`), /data-sync/)
            }
        })

        test('each tab names its panel and each panel its tab, and Tab stops on the open one alone', async () => {
            const page = new Window().document
            page.body.innerHTML = await render()

            const tabs = [...page.querySelectorAll('[role="tab"]')]
            const panels = [...page.querySelectorAll('[role="tabpanel"]')]
            const ids = (elements: typeof tabs) => {
                return elements.map((element) => {
                    return element.id
                })
            }
            const attributes = (elements: typeof tabs, name: string) => {
                return elements.map((element) => {
                    return element.getAttribute(name)
                })
            }

            assert.equal(new Set(ids([...tabs, ...panels])).size, 4)
            assert.deepEqual(attributes(tabs, 'aria-controls'), ids(panels))
            assert.deepEqual(attributes(panels, 'aria-labelledby'), ids(tabs))
            assert.deepEqual(attributes(tabs, 'tabindex'), ['0', '-1'])
        })

        test('table of contents', async () => {
            const html = await render()
            assert.match(html, /<nav class="jaamd-toc" aria-label="On this page">/)
            assert.match(html, /<p class="jaamd-toc-title">On this page<\/p>/)
            assert.match(html, /<nav class="jaamd-toc" aria-label="Table of contents">\s*<ul>/)
        })

        test('the title of a table of contents keeps its times and the text of its images', async () => {
            const html = await render({}, ':::toc[From 10:30 ![to noon](noon.png)]\n- [Setup](#setup)\n:::\n')
            assert.match(html, /<nav class="jaamd-toc" aria-label="From 10:30 to noon">/)
            assert.match(html, /<p class="jaamd-toc-title">From 10:30 to noon<\/p>/)
        })

        test('spoilers, inline and as a block', async () => {
            const html = await render()
            assert.match(html, /The butler <span class="jaamd-spoiler">did it<\/span>\./)
            assert.match(html, /<div class="jaamd-spoiler"><p>Hidden block\.<\/p><\/div>/)
        })

        test('table wrapper', async () => {
            const html = await render()
            assert.match(html, /<div class="jaamd-table-wrapper"><table>/)
        })

        // A logo as a README's title: its slug is empty, and a link to `#` would jump to the top.
        test('a heading with no text gets no link', async () => {
            const html = await render({}, '## ![Logo](logo.png)\n')
            assert.doesNotMatch(html, /jaamd-heading-link/)
        })

        test('a heading ends with its link: the icon, and the id and the text escaped', async () => {
            const html = await render({}, '## Say "hi" & `<x>`\n')
            const link = /<a class="jaamd-heading-link" href="([^"]*)" aria-label="([^"]*)">(.*?)<\/a><\/h2>/.exec(html)

            assert.ok(link, html)
            const [, href = '', label = '', icon = ''] = link
            assert.match(decodeAttribute(href), /^#say-"hi"-&-/)
            assert.equal(decodeAttribute(label), 'Link to section: Say "hi" & <x>')
            assert.match(
                icon,
                /^<svg [^>]*stroke-width="2"[^>]*><path d="M10 13[^"]*"><\/path><path d="M14 11[^"]*"><\/path><\/svg>$/,
            )
        })

        test('labels replace the English ones', async () => {
            const html = await render({ labels: { headingLink: 'Vai alla sezione', toc: 'Indice' } })
            assert.match(html, /aria-label="Vai alla sezione: Setup"/)
            assert.match(html, /<nav class="jaamd-toc" aria-label="Indice">\s*<ul>/)
        })

        test('a tab label and a title are text, whatever they hold', async () => {
            const hostile = `<script>alert('x')</script>&">`
            const html = await render(
                {},
                `:::code-tabs\n\`\`\`js ${hostile}\nx\n\`\`\`\n:::\n\n:::toc[${hostile.replace('<', '\\<')}]\n- [A](#a)\n:::\n`,
            )
            const page = new Window().document
            page.body.innerHTML = html

            assert.equal(page.querySelector('script'), null)
            assert.equal(page.querySelector('.jaamd-code-tab-btn')?.textContent, hostile)
            assert.equal(page.querySelector('.jaamd-toc-title')?.textContent, hostile)
            assert.equal(page.querySelector('.jaamd-toc')?.getAttribute('aria-label'), hostile)
        })

        test('an alert marker with text on its line leaves a plain blockquote', async () => {
            const html = await render({}, '> [!NOTE] Hello world\n')
            assert.doesNotMatch(html, /markdown-alert/)
            assert.match(html, /\[!NOTE\] Hello world/)
        })

        test('an alert marker counts on the first line only', async () => {
            const html = await render({}, '> Intro.\n>\n> [!TIP]\n> Later.\n')
            assert.doesNotMatch(html, /markdown-alert/)
            assert.match(html, /Later\./)
        })

        test('an alert marker alone in its paragraph leaves no empty paragraph', async () => {
            const html = await render({}, '> [!NOTE]\n>\n> Body.\n')
            assert.match(html, /markdown-alert-note/)
            assert.doesNotMatch(html, /<p><\/p>/)
            assert.match(html, /<p>Body\.<\/p>/)
        })

        test('an alert marker ended by a hard break takes the break with it', async () => {
            const html = await render({}, '> [!NOTE]  \n> Body.\n')
            assert.match(html, /markdown-alert-note/)
            assert.doesNotMatch(html, /<br/)
            assert.match(html, /<p>Body\.<\/p>/)
        })

        test('a colon inside a word or a time stays text', async () => {
            const html = await render({}, 'Error:Fatal at 10:30.\n')
            assert.match(html, /<p>Error:Fatal at 10:30\.<\/p>/)
        })

        test('an inline directive no plugin claimed keeps its source', async () => {
            const html = await render({}, 'See :note[this]{#x} here.\n')
            assert.match(html, /<p>See :note\[this\]\{#x\} here\.<\/p>/)
        })

        test('a block directive no plugin claimed keeps its content', async () => {
            assert.match(await render(), /<div><p>Kept\.<\/p><\/div>/)
        })

        test('code tabs keep what surrounds the code blocks', async () => {
            const source = [
                ':::code-tabs',
                'Before.',
                '',
                '```js npm {1}',
                'x',
                '```',
                '',
                'After npm.',
                '',
                '```js pnpm',
                'y',
                '```',
                ':::',
                '',
            ].join('\n')
            const html = await render({}, source)

            assert.ok(html.indexOf('Before.') < html.indexOf('jaamd-code-tabs'), 'leading content moved into the tabs')
            const [, firstPanel] = html.split('role="tabpanel"')
            assert.match(firstPanel, /After npm\./)
            assert.match(html, /tabindex="0">npm<\/button>/)
        })

        test('a feature turned off leaves its Markdown alone', async () => {
            const html = await render({ features: { alerts: false, tables: false, headingLinks: false } })
            assert.doesNotMatch(html, /markdown-alert|jaamd-table-wrapper|jaamd-heading-link/)
            assert.match(html, /<blockquote>/)
            assert.match(html, /jaamd-code-tabs/)
        })

        test('with `asides` off, `:::note` is a directive no plugin claimed', async () => {
            const html = await render({ features: { asides: false } }, ':::note\nPlain.\n:::\n')
            assert.match(html, /<div><p>Plain\.<\/p><\/div>/)
        })

        test('asides, steps and file trees follow `directives`, unless they are turned on by name', async () => {
            const off = { directives: false, codeTabs: false, toc: false, spoilers: false }
            const source = ':::note\nBody.\n:::\n\n:::steps\n1. One\n:::\n\n:::file-tree\n- a.md\n:::\n'

            const asides = await render({ features: { ...off, asides: true } }, source)
            assert.match(asides, /markdown-alert-note/)
            assert.doesNotMatch(asides, /jaamd-steps|jaamd-file-tree/)

            const steps = await render({ features: { ...off, steps: true } }, source)
            assert.match(steps, /jaamd-steps/)
            assert.doesNotMatch(steps, /markdown-alert|jaamd-file-tree/)

            const fileTree = await render({ features: { ...off, fileTree: true } }, source)
            assert.match(fileTree, /jaamd-file-tree/)
            assert.doesNotMatch(fileTree, /markdown-alert|jaamd-steps/)
        })

        test('a block keeps the directive syntax on, whatever `directives` says', async () => {
            const html = await render({ features: { directives: false } })
            assert.match(html, /jaamd-code-tabs/)
        })

        test('without any block, `directives: false` leaves `:::` as text', async () => {
            const html = await render(
                { features: { directives: false, codeTabs: false, toc: false, spoilers: false } },
                ':::note\nPlain.\n:::\n',
            )
            assert.match(html, /:::note/)
        })
    })
}

test('both processors give two code-tabs groups the same two ids', async () => {
    const source = `${SOURCE}\n${SOURCE.replace('## Setup', '## Again')}`
    const ids = (html: string) => {
        return [...html.matchAll(/class="jaamd-code-tabs" id="(jaamd-tabs-[a-z0-9]+)"/g)].map((m) => {
            return m[1]
        })
    }
    const [a, b] = await Promise.all([processors.unified({}, source), processors.satteri({}, source)])
    assert.equal(ids(a).length, 2)
    assert.notEqual(ids(a)[0], ids(a)[1])
    assert.deepEqual(ids(a), ids(b))
})

test("a project's own `:::note` and `:::steps` come before JAAMD's", async () => {
    const source = ':::note\nMine.\n:::\n\n:::steps\n1. Mine.\n:::\n'
    const claimed = { hName: 'section' }

    const remarkNote: Plugin<[], MdastRoot> = () => {
        return (tree) => {
            visit(tree, 'containerDirective', (node) => {
                node.data = claimed
            })
        }
    }
    const { remarkPlugins } = unifiedPlugins({ remarkPlugins: [remarkNote] })
    const viaUnified = await unified()
        .use(remarkParse)
        .use(remarkPlugins)
        .use(remarkRehype)
        .use(rehypeStringify)
        .process(source)
    const sections =
        /^<section><p>Mine\.<\/p><\/section>\s*<section>\s*<ol>\s*<li>Mine\.<\/li>\s*<\/ol>\s*<\/section>\s*$/
    assert.match(String(viaUnified), sections)

    const satteriNote: MdastPluginDefinition = {
        name: 'project-note',
        containerDirective(node, ctx) {
            ctx.setProperty(node, 'data', claimed)
        },
    }
    const viaSatteri = await markdownToHtml(source, satteriPlugins({ mdastPlugins: [satteriNote] }))
    assert.match(viaSatteri.html, sections)
})

test('a code tab label stops where the annotations start', () => {
    assert.deepEqual(splitCodeTabMeta('npm {1,3}'), { label: 'npm', annotations: '{1,3}' })
    assert.deepEqual(splitCodeTabMeta('npm title="a.js"'), { label: 'npm', annotations: 'title="a.js"' })
    assert.deepEqual(splitCodeTabMeta('npm "add" {1}'), { label: 'npm', annotations: '"add" {1}' })
    assert.deepEqual(splitCodeTabMeta("Don't panic"), { label: "Don't panic", annotations: null })
    assert.deepEqual(splitCodeTabMeta('{2}'), { label: '', annotations: '{2}' })
    assert.deepEqual(splitCodeTabMeta('Yarn Berry'), { label: 'Yarn Berry', annotations: null })
    assert.deepEqual(splitCodeTabMeta(null), { label: '', annotations: null })
})

// `## Version {frontmatter.version}`: the source of the expression is not what the page shows.
test('an MDX expression has no text yet: a heading waits for the client, a title leaves it out', () => {
    const inline = [
        { type: 'text', value: 'Version ' },
        { type: 'mdxTextExpression', value: 'frontmatter.version' },
    ]
    assert.equal(hasExpression({ type: 'element', tagName: 'h2', children: inline } as Element), true)

    const label = { type: 'paragraph', data: { directiveLabel: true }, children: inline }
    const list = { type: 'list', children: [] }
    const toc = tocBlock({ children: [label, list] } as Parameters<typeof tocBlock>[0], 'Contents')
    assert.equal(toc?.data?.hProperties?.ariaLabel, 'Version')
})

test('without an id plugin, headings that have no id get no link', async () => {
    const { remarkPlugins, rehypePlugins } = unifiedPlugins()
    const html = String(
        await unified()
            .use(remarkParse)
            .use(remarkPlugins)
            .use(remarkRehype)
            .use(rehypePlugins)
            .use(rehypeStringify)
            .process('## Setup'),
    )
    assert.equal(html, '<h2>Setup</h2>')
})

/** `source` through the preset that wraps images, with a hast plugin of the project's before it. */
const wrapped = async (source: string, options: UnifiedOptions = {}, before: Plugin<[], Root>[] = []) => {
    const { remarkPlugins, rehypePlugins } = unifiedPlugins({ ...options, wrapImages: true })
    const file = await unified()
        .use(remarkParse)
        .use(remarkPlugins)
        .use(remarkRehype)
        .use(before)
        .use(rehypePlugins)
        .use(rehypeStringify)
        .process(source)
    return String(file)
}

test('with `wrapImages`, an image is written inside the button that opens it', async () => {
    assert.equal(
        await wrapped('![A diagram](a.png) and ![](b.png)'),
        '<p><button type="button" class="jaamd-lightbox-trigger" aria-label="Enlarge image: A diagram"><img src="a.png" alt="A diagram"></button>' +
            ' and <button type="button" class="jaamd-lightbox-trigger" aria-label="Enlarge image"><img src="b.png" alt=""></button></p>',
    )
    assert.match(await wrapped('![A](a.png)', { labels: { lightboxOpen: 'Ingrandisci' } }), /"Ingrandisci: A"/)
})

test('a linked image and one that opts out get no button, and a feature turned off writes none', async () => {
    const optOut: Plugin<[], Root> = () => {
        return (tree) => {
            visit(tree, 'element', (node) => {
                if (node.tagName === 'img') {
                    node.properties.dataNoLightbox = ''
                }
            })
        }
    }

    assert.doesNotMatch(await wrapped('[![Build](badge.svg)](https://example.dev)'), /<button/)
    assert.doesNotMatch(await wrapped('![A](a.png)', {}, [optOut]), /<button/)
    assert.doesNotMatch(await wrapped('![A](a.png)', { features: { lightbox: false } }), /<button/)
})

test('a picture goes in the button whole, so its sources still apply', async () => {
    const asPicture: Plugin<[], Root> = () => {
        return (tree) => {
            visit(tree, 'element', (node, index, parent) => {
                if (node.tagName !== 'img' || !parent || index === undefined) {
                    return CONTINUE
                }

                const source: Element = {
                    type: 'element',
                    tagName: 'source',
                    properties: { srcSet: 'a.avif' },
                    children: [],
                }
                parent.children[index] = {
                    type: 'element',
                    tagName: 'picture',
                    properties: {},
                    children: [source, node],
                }
                return SKIP
            })
        }
    }

    assert.match(
        await wrapped('![A](a.png)', {}, [asPicture]),
        /<button [^>]*"Enlarge image: A"><picture><source [^>]*><img [^>]*><\/picture><\/button>/,
    )
})

test('remarkAlert on its own wraps an alert in a div, titled with its type', async () => {
    const html = String(
        await unified()
            .use(remarkParse)
            .use(remarkAlert)
            .use(remarkRehype)
            .use(rehypeStringify)
            .process('> [!TIP]\n> Body.\n'),
    )
    assert.match(html, /<div class="markdown-alert markdown-alert-tip" dir="auto">/)
    assert.match(html, /<p class="markdown-alert-title" dir="auto">.*Tip<\/p>/)
})
