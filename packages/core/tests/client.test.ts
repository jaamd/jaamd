/** The client script on a DOM, with no framework around it. */

import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { Window } from 'happy-dom'
import rehypeStringify from 'rehype-stringify'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { unifiedPlugins } from '../src/unified/index.ts'

const window = new Window({ url: 'https://example.dev/' })
const { document } = window

for (const name of [
    'window',
    'document',
    'Element',
    'HTMLButtonElement',
    'HTMLDialogElement',
    'IntersectionObserver',
    'getComputedStyle',
    'getSelection',
    'requestAnimationFrame',
] as const) {
    Object.defineProperty(globalThis, name, { value: window[name], configurable: true })
}

// happy-dom has no invoker commands; the browsers JAAMD targets do.
Object.defineProperty(window.HTMLButtonElement.prototype, 'command', { value: '', writable: true, configurable: true })

// After the globals: the module reads `document` when called, not when loaded.
const { enhance, initToc } = await import('../src/client/index.ts')

const tabs = await unified()
    .use(remarkParse)
    .use(unifiedPlugins().remarkPlugins)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(':::code-tabs\n```bash npm\na\n```\n```bash pnpm\nb\n```\n:::')
const MARKDOWN = `
<h2>Setup</h2>
<pre><code>npm install</code></pre>
<table><tbody><tr><td>1</td></tr></tbody></table>
<img src="/a.png" alt="A diagram">
<p>The butler <span class="jaamd-spoiler">did it</span>.</p>
${tabs}
`

/** A wrapper with the Markdown in it, attached to the page. */
function mount(html = MARKDOWN): HTMLElement {
    const root = document.createElement('div')
    root.className = 'jaamd-content'
    root.innerHTML = html
    document.body.append(root)
    return root as unknown as HTMLElement
}

/** `run` with `IntersectionObserver` replaced by `Fake`, restored after. */
function withObserver(Fake: unknown, run: () => void) {
    Object.defineProperty(globalThis, 'IntersectionObserver', { value: Fake, configurable: true })
    try {
        run()
    } finally {
        Object.defineProperty(globalThis, 'IntersectionObserver', {
            value: window.IntersectionObserver,
            configurable: true,
        })
    }
}

type Report = (entries: { target: Element; isIntersecting: boolean }[]) => void

/** An observer that reports what a test tells it to, for `withObserver`. */
class FakeObserver {
    static created: FakeObserver[] = []
    observed: Element[] = []
    disconnected = false
    report: Report
    rootMargin: string

    constructor(report: Report, options: { rootMargin: string }) {
        this.report = report
        this.rootMargin = options.rootMargin
        FakeObserver.created.push(this)
    }

    observe(target: Element) {
        this.observed.push(target)
    }

    disconnect() {
        this.disconnected = true
    }
}

const click = (el: Element | null) => {
    return el?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }) as unknown as Event)
}

const press = (el: Element | null, key: string) => {
    return el?.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }) as unknown as Event)
}

const selected = (root: HTMLElement) => {
    return [...root.querySelectorAll('.jaamd-code-tab-btn')].map((btn) => {
        return btn.getAttribute('aria-selected')
    })
}

/** What releases the calls of a test, run after it: a test that fails leaves nothing to the next. */
let releases: (() => void)[] = []

const enhanced = (...options: Parameters<typeof enhance>) => {
    releases.push(enhance(...options))
}

beforeEach(() => {
    document.body.innerHTML = ''
    FakeObserver.created = []
})

afterEach(() => {
    for (const release of releases) {
        release()
    }
    releases = []
})

test('an element is enhanced: links, buttons, wrappers and roles', () => {
    const root = mount()
    enhanced(root)

    assert.equal(root.querySelector('h2')?.id, 'setup')
    const link = root.querySelector('h2 > a.jaamd-heading-link')
    assert.equal(link?.getAttribute('href'), '#setup')
    assert.equal(link?.getAttribute('aria-label'), 'Link to section: Setup')
    assert.equal(root.querySelectorAll('pre > button.jaamd-copy-btn').length, 3)
    assert.ok(root.querySelector('.jaamd-table-wrapper > table'))
    assert.equal(
        root.querySelector('button.jaamd-lightbox-trigger > img')?.parentElement?.getAttribute('aria-label'),
        'Enlarge image: A diagram',
    )
    assert.equal(root.querySelector('.jaamd-spoiler')?.getAttribute('role'), 'button')
    assert.ok(root.querySelector('.jaamd-code-tabs[data-tabs-init]'))
    assert.ok(document.querySelector('dialog#jaamd-lightbox'))
})

test('only the given root is touched, and a second call adds nothing', () => {
    const first = mount()
    const second = mount()

    enhanced(first)
    assert.equal(second.querySelectorAll('.jaamd-copy-btn').length, 0)

    enhanced(first)
    assert.equal(first.querySelectorAll('.jaamd-copy-btn').length, 3)
    assert.equal(first.querySelectorAll('.jaamd-heading-link').length, 1)
})

test('a selector enhances every wrapper it matches', () => {
    const roots = [mount(), mount()]
    enhanced('.jaamd-content')
    for (const root of roots) {
        assert.equal(root.querySelectorAll('.jaamd-copy-btn').length, 3)
    }
})

test('the frames of Expressive Code keep the copy button they come with', () => {
    const frame =
        '<figure class="frame"><pre><code>a</code></pre><div class="copy"><button>Copy</button></div></figure>'
    const root = mount(`<div class="expressive-code">${frame}</div><pre><code>b</code></pre>`)
    enhanced(root)

    assert.equal(root.querySelectorAll('.expressive-code .jaamd-copy-btn').length, 0)
    assert.equal(root.querySelectorAll('.jaamd-copy-btn').length, 1)
})

test('a feature turned off is left out', () => {
    const root = mount()
    enhanced(root, { features: { copyButtons: false, lightbox: false, headingLinks: false } })

    assert.equal(root.querySelectorAll('.jaamd-copy-btn').length, 0)
    assert.equal(root.querySelectorAll('.jaamd-lightbox-trigger').length, 0)
    assert.equal(root.querySelectorAll('.jaamd-heading-link').length, 0)
    assert.ok(root.querySelector('.jaamd-table-wrapper'))
})

test('labels replace the English ones', () => {
    const root = mount()
    enhanced(root, { labels: { copy: 'Copia il codice', headingLink: 'Vai alla sezione' } })

    assert.equal(root.querySelector('.jaamd-copy-btn')?.getAttribute('aria-label'), 'Copia il codice')
    assert.equal(root.querySelector('.jaamd-heading-link')?.getAttribute('aria-label'), 'Vai alla sezione: Setup')
})

test('a click selects a tab', () => {
    const root = mount()
    enhanced(root)

    click(root.querySelectorAll('.jaamd-code-tab-btn')[1])
    assert.deepEqual(selected(root), ['false', 'true'])
    assert.deepEqual(
        [...root.querySelectorAll('.jaamd-code-tab-panel')].map((panel) => {
            return panel.hasAttribute('data-active')
        }),
        [false, true],
    )
})

test('the first tab opens when the open one is taken away', () => {
    const root = mount()
    enhanced(root)
    click(root.querySelectorAll('.jaamd-code-tab-btn')[1])

    root.querySelectorAll('.jaamd-code-tab-btn')[1].remove()
    root.querySelectorAll('.jaamd-code-tab-panel')[1].remove()
    enhanced(root)
    assert.deepEqual(selected(root), ['true'])
    assert.ok(root.querySelector('.jaamd-code-tab-panel')?.hasAttribute('data-active'))
})

test('a spoiler written by hand keeps its attributes, and opens from the keyboard', () => {
    const root = mount('<p class="jaamd-spoiler" role="note" aria-label="The ending" tabindex="5">Hidden</p>')
    enhanced(root)

    const spoiler = root.querySelector('.jaamd-spoiler')!
    assert.equal(spoiler.getAttribute('role'), 'note')
    assert.equal(spoiler.getAttribute('aria-label'), 'The ending')
    assert.equal(spoiler.getAttribute('tabindex'), '5')

    press(spoiler, 'Enter')
    assert.ok(spoiler.hasAttribute('data-revealed'))
})

test('a revealed spoiler is plain content again, and a click inside keeps it so', () => {
    const root = mount()
    root.insertAdjacentHTML('beforeend', '<div class="jaamd-spoiler"><p>See <a href="#x">this</a>.</p></div>')
    enhanced(root)

    const spoiler = root.querySelector('div.jaamd-spoiler')!
    assert.equal(spoiler.getAttribute('role'), 'button')
    assert.equal(spoiler.getAttribute('aria-expanded'), 'false')

    click(spoiler)
    assert.ok(spoiler.hasAttribute('data-revealed'))
    assert.equal(spoiler.getAttribute('role'), null, 'the content is still read as a button label')
    assert.equal(spoiler.getAttribute('aria-label'), null)
    assert.equal(spoiler.getAttribute('tabindex'), '-1')

    click(spoiler.querySelector('a'))
    assert.ok(spoiler.hasAttribute('data-revealed'), 'a click on a link hid the spoiler again')
})

test('a picture is wrapped whole, so its sources still apply', () => {
    const root = mount()
    root.insertAdjacentHTML(
        'beforeend',
        '<picture><source srcset="/a.avif" type="image/avif"><img src="/a.png" alt="Photo"></picture>',
    )
    enhanced(root)

    const picture = root.querySelector('picture')!
    assert.equal(picture.parentElement?.className, 'jaamd-lightbox-trigger')
    assert.equal(picture.querySelector('img')?.parentElement, picture, 'the image left its picture')
    assert.equal(picture.querySelector('img')?.title, '', 'the image got a title it did not have')
})

test('a linked image and one that opts out get no button', () => {
    const root = mount('<a href="/"><img src="/a.png" alt=""></a><img data-no-lightbox src="/b.png" alt="">')
    enhanced(root)
    assert.equal(root.querySelectorAll('button').length, 0)
})

const TRIGGER = '<button type="button" class="jaamd-lightbox-trigger"><img src="/b.png" alt="B"></button>'

test('without invoker commands, images are left as they are', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window.HTMLButtonElement.prototype, 'command')!
    delete (window.HTMLButtonElement.prototype as { command?: string }).command
    const root = mount()
    const written = mount(TRIGGER)

    try {
        enhanced('.jaamd-content')
        assert.equal(root.querySelectorAll('.jaamd-lightbox-trigger').length, 0)
        assert.equal(written.querySelector('button')?.disabled, true, 'a button that opens nothing takes the focus')
    } finally {
        Object.defineProperty(window.HTMLButtonElement.prototype, 'command', descriptor)
    }
})

test('with `wrap: false` no node changes place, and the buttons already there open the lightbox', () => {
    const root = mount(MARKDOWN + TRIGGER)
    const [table, image] = [root.querySelector('table')!, root.querySelector('img')!]
    enhanced(root, { wrap: false })

    assert.equal(table.parentElement, root)
    assert.equal(image.parentElement, root)
    assert.equal(root.querySelectorAll('.jaamd-copy-btn').length, 3)

    const triggers = root.querySelectorAll('.jaamd-lightbox-trigger')
    assert.equal(triggers.length, 1)
    assert.equal(triggers[0].getAttribute('commandfor'), 'jaamd-lightbox')
    assert.equal(triggers[0].getAttribute('command'), 'show-modal')
    assert.ok(document.querySelector('dialog#jaamd-lightbox'))
})

test('arrow keys, Home and End move between tabs, wrapping at the ends', () => {
    const root = mount()
    enhanced(root)
    const buttons = () => {
        return root.querySelectorAll('.jaamd-code-tab-btn')
    }

    press(buttons()[0], 'ArrowRight')
    assert.deepEqual(selected(root), ['false', 'true'])
    assert.equal(document.activeElement, buttons()[1], 'the focus stayed on the tab that closed')
    assert.equal(buttons()[0].getAttribute('tabindex'), '-1')
    press(buttons()[1], 'ArrowRight')
    assert.deepEqual(selected(root), ['true', 'false'], 'the last tab does not wrap to the first')
    press(buttons()[0], 'ArrowLeft')
    assert.deepEqual(selected(root), ['false', 'true'], 'the first tab does not wrap to the last')
    press(buttons()[1], 'Home')
    assert.deepEqual(selected(root), ['true', 'false'])
    press(buttons()[0], 'End')
    assert.deepEqual(selected(root), ['false', 'true'])
})

/** A `:::code-tabs` group as the plugins write it, in its own wrapper. */
function mountTabs(labels: string[], sync?: string): HTMLElement {
    const buttons = labels.map((label, i) => {
        return `<button class="jaamd-code-tab-btn" data-tab-index="${i}" aria-selected="${i === 0}">${label}</button>`
    })
    const panels = labels.map((_, i) => {
        return `<div class="jaamd-code-tab-panel" data-tab-index="${i}"></div>`
    })
    const key = sync ? ` data-sync="${sync}"` : ''
    return mount(`<div class="jaamd-code-tabs"${key}>${buttons.join('')}${panels.join('')}</div>`)
}

test('a tab opens the one with its label in the groups with its key, by click or keyboard', () => {
    const first = mountTabs(['npm', 'pnpm'], 'pm')
    const reordered = mountTabs(['yarn', 'pnpm', 'npm'], 'pm')
    const without = mountTabs(['yarn', 'bun'], 'pm')
    const otherKey = mountTabs(['npm', 'pnpm'], 'os')
    const noKey = mountTabs(['npm', 'pnpm'])
    enhanced()

    click(first.querySelectorAll('.jaamd-code-tab-btn')[1])
    assert.deepEqual(selected(first), ['false', 'true'])
    assert.deepEqual(selected(reordered), ['false', 'true', 'false'])
    assert.ok(reordered.querySelectorAll('.jaamd-code-tab-panel')[1].hasAttribute('data-active'))
    assert.deepEqual(selected(without), ['true', 'false'])
    assert.deepEqual(selected(otherKey), ['true', 'false'])
    assert.deepEqual(selected(noKey), ['true', 'false'])

    press(reordered.querySelectorAll('.jaamd-code-tab-btn')[1], 'End')
    assert.deepEqual(selected(first), ['true', 'false'])
    assert.equal(
        document.activeElement,
        reordered.querySelectorAll('.jaamd-code-tab-btn')[2],
        'the focus left the group',
    )
})

test('groups with no key stay apart', () => {
    const first = mountTabs(['npm', 'pnpm'])
    const second = mountTabs(['npm', 'pnpm'])
    enhanced()

    click(first.querySelectorAll('.jaamd-code-tab-btn')[1])
    assert.deepEqual(selected(second), ['true', 'false'])
})

/** Replaces the clipboard for one test; `undefined` leaves none. */
function withClipboard(writeText: ((text: string) => Promise<void>) | undefined) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis.navigator, 'clipboard')
    Object.defineProperty(globalThis.navigator, 'clipboard', {
        value: writeText ? { writeText } : undefined,
        configurable: true,
    })
    return () => {
        if (descriptor) {
            Object.defineProperty(globalThis.navigator, 'clipboard', descriptor)
        } else {
            delete (globalThis.navigator as { clipboard?: unknown }).clipboard
        }
    }
}

/** Lets the awaited clipboard write settle, then the frame that announces it. */
const settle = () => {
    return new Promise((resolve) => {
        setTimeout(() => {
            requestAnimationFrame(resolve)
        }, 0)
    })
}

test('the copy button writes the code, and selects it when there is no clipboard', async () => {
    const root = mount()
    enhanced(root)
    const button = root.querySelector('pre')!.querySelector<HTMLElement>('.jaamd-copy-btn')!

    const written: string[] = []
    let restore = withClipboard(async (text) => {
        written.push(text)
    })
    try {
        click(button)
        await settle()
        assert.deepEqual(written, ['npm install'])
        assert.equal(button.dataset.copied, 'true')
        assert.equal(document.querySelector('[role="status"]')?.textContent, 'Code copied to clipboard')
    } finally {
        restore()
    }

    restore = withClipboard(undefined)
    try {
        click(button)
        await settle()
        assert.equal(button.dataset.copied, 'manual')
        assert.equal(document.getSelection()?.toString(), 'npm install', 'the code was not selected')
    } finally {
        restore()
    }
})

test('the lightbox shows the image of the button that opened it', () => {
    const root = mount()
    enhanced(root)
    const trigger = root.querySelector('.jaamd-lightbox-trigger')!
    const dialog = document.getElementById('jaamd-lightbox')!

    const event = new window.Event('command')
    Object.assign(event, { command: 'show-modal', source: trigger })
    dialog.dispatchEvent(event)

    const preview = dialog.querySelector('img')!
    assert.match(preview.src, /\/a\.png$/)
    assert.equal(preview.alt, 'A diagram')
})

test('headings with the same text get numbered ids, as GitHub gives them', () => {
    const root = mount('<h2>Setup</h2><h2>Setup</h2><h3>Setup</h3>')
    enhanced(root)

    assert.deepEqual(
        [...root.querySelectorAll('h2, h3')].map((heading) => {
            return heading.id
        }),
        ['setup', 'setup-1', 'setup-2'],
    )
})

test('the cleanup releases the listeners once no call is left', () => {
    const first = mount()
    const second = mount()
    const disposeFirst = enhance(first)
    const disposeSecond = enhance(second)

    disposeFirst()
    click(second.querySelectorAll('.jaamd-code-tab-btn')[1])
    assert.deepEqual(selected(second), ['false', 'true'], 'a live call lost its listeners')

    disposeSecond()
    click(second.querySelectorAll('.jaamd-code-tab-btn')[0])
    assert.deepEqual(selected(second), ['false', 'true'], 'the listeners outlived every call')

    // Calling it twice changes nothing.
    disposeSecond()
})

/** Three headings `tops` px from the top of the view, and a TOC of them. */
function mountToc(tops: number[]) {
    const ids = ['setup', 'usage', 'limits']
    const headings = ids.map((id) => {
        return `<h2 id="${id}">${id}</h2>`
    })
    const links = ids.map((id) => {
        return `<a href="#${id}">${id}</a>`
    })
    const root = mount(`${headings.join('')}<nav class="jaamd-toc">${links.join('')}</nav>`)

    const [setup, usage, limits] = root.querySelectorAll('h2')
    const place = (positions: number[]) => {
        ;[setup, usage, limits].forEach((heading, i) => {
            heading.getBoundingClientRect = () => {
                return { top: positions[i] } as DOMRect
            }
        })
    }
    place(tops)

    const current = () => {
        return [...root.querySelectorAll('[aria-current="location"]')].map((link) => {
            return link.textContent
        })
    }

    return { root, setup, usage, limits, place, current }
}

/** The page's own height; the view of happy-dom is 768 px high. */
function pageHeight(height: number) {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
}

test('the TOC lights the topmost heading of the band, which starts where an anchor comes to rest', () => {
    const { root, setup, usage, current } = mountToc([100, 200, 900])
    setup.style.scrollMarginTop = '80px'
    document.documentElement.style.scrollPaddingTop = '20px'
    pageHeight(5000)

    withObserver(FakeObserver, () => {
        const stop = initToc(root)
        const [observer] = FakeObserver.created
        assert.equal(observer.rootMargin, '-100px 0px -70% 0px')

        observer.report([
            { target: setup, isIntersecting: true },
            { target: usage, isIntersecting: true },
        ])
        assert.deepEqual(current(), ['setup'])
        stop()
    })
    document.documentElement.style.scrollPaddingTop = ''
})

test('with no heading in the band, the TOC lights the one whose text fills it, and none above them all', () => {
    const { root, usage, place, current } = mountToc([-900, 60, 1400])
    usage.style.scrollMarginTop = '80px'
    pageHeight(5000)

    withObserver(FakeObserver, () => {
        const stop = initToc(root)
        const [observer] = FakeObserver.created
        observer.report([{ target: usage, isIntersecting: true }])
        assert.deepEqual(current(), ['usage'])

        // Back up, into the text of the section before.
        place([-300, 700, 2000])
        observer.report([{ target: usage, isIntersecting: false }])
        assert.deepEqual(current(), ['setup'])

        place([400, 1400, 2700])
        observer.report([])
        assert.deepEqual(current(), [], 'an entry stayed lit above the first heading')
        stop()
    })
})

test('at the end of the page, the TOC lights the heading the address names', () => {
    const { root, limits, current } = mountToc([-200, 90, 500])
    window.location.hash = '#limits'
    pageHeight(768)

    withObserver(FakeObserver, () => {
        const stop = initToc(root)
        const [observer] = FakeObserver.created
        observer.report([])
        assert.deepEqual(current(), ['limits'])

        // The page cannot scroll any further: only the address changes.
        window.location.hash = '#usage'
        window.dispatchEvent(new window.PopStateEvent('popstate'))
        assert.deepEqual(current(), ['usage'])

        // Scrolled away from the end, the heading in the band is the one.
        pageHeight(5000)
        window.location.hash = '#limits'
        observer.report([{ target: limits, isIntersecting: false }])
        assert.deepEqual(current(), ['setup'])
        stop()
    })
    window.location.hash = ''
})

test('a TOC run replaces the one before it, whose cleanup leaves the new one alone', () => {
    const root = mount('<h2 id="setup">Setup</h2><nav class="jaamd-toc"><a href="#setup">Setup</a></nav>')

    withObserver(FakeObserver, () => {
        const stopFirst = initToc(root)
        const stopSecond = initToc(root)
        const [first, second] = FakeObserver.created
        assert.equal(first.disconnected, true, 'the second run did not replace the first')

        stopFirst()
        assert.equal(second.disconnected, false, "the first cleanup stopped the second run's observer")

        stopSecond()
        assert.equal(second.disconnected, true)
    })
})

test('a selector points the TOC watching at navs of another markup', () => {
    const root = mount('<h2 id="setup">Setup</h2><nav id="side"><a href="#setup">Setup</a></nav>')

    withObserver(FakeObserver, () => {
        initToc(root)()
        assert.equal(FakeObserver.created.length, 0, 'a nav without the JAAMD class was watched by default')

        initToc(root, { selector: '#side' })()
        const [observer] = FakeObserver.created
        assert.deepEqual(observer.observed, [root.querySelector('h2')])
    })
})

test("a link to another page's heading of the same name is not this page's", () => {
    const root = mount('<h2 id="setup">Setup</h2><nav id="side"><a href="/other/#setup">Setup</a></nav>')

    withObserver(FakeObserver, () => {
        initToc(root, { selector: '#side' })()
    })

    assert.equal(FakeObserver.created.length, 0)
})
