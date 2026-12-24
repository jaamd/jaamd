/** `<MarkdownContent>` in a browser: what the client script does to what React renders. */

import type { ReactNode } from 'react'
import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { Window } from 'happy-dom'

const window = new Window({ url: 'https://example.dev/' })
const { document } = window

for (const name of [
    'window',
    'document',
    'Element',
    'HTMLElement',
    'HTMLIFrameElement',
    'HTMLButtonElement',
    'HTMLDialogElement',
    'IntersectionObserver',
    'MutationObserver',
    'getComputedStyle',
    'getSelection',
    'requestAnimationFrame',
] as const) {
    Object.defineProperty(globalThis, name, { value: window[name], configurable: true })
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true })

// happy-dom has no invoker commands; the browsers JAAMD targets do.
Object.defineProperty(window.HTMLButtonElement.prototype, 'command', { value: '', writable: true, configurable: true })

// After the globals: React looks for a DOM when it loads.
const { act, createElement, StrictMode, useState } = await import('react')
const { createRoot, hydrateRoot } = await import('react-dom/client')
const { renderToString } = await import('react-dom/server')
const { Markdown, MarkdownContent } = await import('../src/index.ts')

const HTML = '<pre><code>a</code></pre><table><tbody><tr><td>1</td></tr></tbody></table><img src="/a.png" alt="A">'
const SOURCE = '## Setup\n\n```bash\na\n```\n\n| A |\n| - |\n| 1 |\n\n![A](/a.png)\n'

let container: Element
let root: ReturnType<typeof createRoot>
let problems: unknown[] = []
const consoleError = console.error

const render = (node: ReactNode) => {
    return act(async () => {
        root.render(node)
    })
}

const count = (selector: string) => {
    return container.querySelectorAll(selector).length
}

beforeEach(() => {
    problems = []
    console.error = (...message) => {
        problems.push(message.join(' '))
    }
    container = document.createElement('div') as unknown as Element
    document.body.replaceChildren(container as never)
    root = createRoot(container)
})

afterEach(async () => {
    await act(async () => {
        root.unmount()
    })
    console.error = consoleError
    assert.deepEqual(problems, [])
})

test('HTML gets all that the client script adds', async () => {
    await render(createElement(MarkdownContent, { html: HTML }))

    assert.equal(count('pre > .jaamd-copy-btn'), 1)
    assert.equal(count('.jaamd-table-wrapper > table'), 1)
    assert.equal(count('.jaamd-lightbox-trigger[commandfor] > img'), 1)
})

test('the elements React rendered stay where it put them', async () => {
    const children = [createElement('table', { key: 1 }), createElement('img', { key: 2, src: '/a.png', alt: '' })]
    await render(createElement(MarkdownContent, null, children))
    assert.equal(count('.jaamd-content > table'), 1)
    assert.equal(count('.jaamd-content > img'), 1)

    // React fails to remove a child that moved.
    await render(createElement(MarkdownContent, null, children[0]))
    assert.equal(count('img'), 0)
})

test('Markdown comes with its wrappers, and its buttons work', async () => {
    await render(createElement(Markdown, null, SOURCE))

    assert.equal(count('pre > .jaamd-copy-btn'), 1)
    assert.equal(count('.jaamd-table-wrapper > table'), 1)
    assert.equal(count('.jaamd-lightbox-trigger[commandfor] > img'), 1)
})

test('a source that changes gets what the first had', async () => {
    await render(createElement(Markdown, null, SOURCE))
    await render(createElement(Markdown, null, `${SOURCE}\n\`\`\`bash\nb\n\`\`\`\n`))
    assert.equal(count('pre'), 2)
    assert.equal(count('pre > .jaamd-copy-btn'), 2)

    await render(createElement(Markdown, null, 'Nothing.'))
    assert.equal(container.innerHTML, '<div class="jaamd-content"><p>Nothing.</p></div>')
})

test('so does HTML that changes', async () => {
    await render(createElement(MarkdownContent, { html: HTML }))
    await render(createElement(MarkdownContent, { html: HTML + HTML }))
    assert.equal(count('pre > .jaamd-copy-btn'), 2)
    assert.equal(count('.jaamd-table-wrapper > table'), 2)
})

test('so does a child that renders on its own', async () => {
    let show: (shown: boolean) => void
    const Late = () => {
        const [shown, setShown] = useState(false)
        show = setShown
        return shown ? createElement('pre', null, createElement('code', null, 'late')) : null
    }

    await render(createElement(MarkdownContent, null, createElement(Late)))
    assert.equal(count('.jaamd-copy-btn'), 0)

    await act(async () => {
        show(true)
    })
    assert.equal(count('pre > .jaamd-copy-btn'), 1)
})

test('mounted twice, as in strict mode, it adds everything once', async () => {
    await render(createElement(StrictMode, null, createElement(Markdown, null, SOURCE)))
    assert.equal(count('.jaamd-copy-btn'), 1)
    assert.equal(count('.jaamd-heading-link'), 1)
})

test('a page from a server is taken over as it is', async () => {
    const page = createElement(Markdown, null, SOURCE)
    container = container.appendChild(container.ownerDocument.createElement('div'))
    container.innerHTML = renderToString(page)
    const heading = container.querySelector('h2')

    await act(async () => {
        root = hydrateRoot(container, page)
    })
    assert.equal(container.querySelector('h2'), heading)
    assert.equal(count('pre > .jaamd-copy-btn'), 1)
})
