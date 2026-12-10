import assert from 'node:assert/strict'
import { test } from 'node:test'
import jaamd from '../index.ts'

type Hook = (options: unknown) => void

/** The script the integration injects on every page, as Astro gets it. */
function pageScript(): string {
    const scripts: Record<string, string> = {}
    const setup = jaamd().hooks['astro:config:setup'] as Hook

    setup({
        config: {
            markdown: {
                shikiConfig: { theme: 'github-dark', themes: {} },
                processor: { name: 'none', options: {} },
            },
        },
        updateConfig: () => {},
        injectScript: (stage: string, content: string) => {
            scripts[stage] = content
        },
        logger: { info: () => {}, warn: () => {} },
    })

    return scripts.page ?? ''
}

// Dropping the release would leave the previous page's observers running after every navigation.
test('the page script enhances each new body once, releasing the previous run', () => {
    const listeners: (() => void)[] = []
    const document = {
        body: {},
        addEventListener: (type: string, listener: () => void) => {
            if (type === 'astro:page-load') {
                listeners.push(listener)
            }
        },
    }
    const pageLoad = () => {
        for (const listener of listeners) {
            listener()
        }
    }

    let runs = 0
    let released = 0
    const enhance = () => {
        runs += 1
        return () => {
            released += 1
        }
    }

    // The import of `enhance` is the one line a test cannot run: it comes in as an argument instead.
    const body = pageScript().replace(/^import .*\n/, '')
    new Function('enhance', 'document', body)(enhance, document)
    assert.deepEqual([runs, released], [1, 0])

    // With <ClientRouter />, the first load also fires astro:page-load, on the same body.
    pageLoad()
    assert.deepEqual([runs, released], [1, 0])

    document.body = {}
    pageLoad()
    assert.deepEqual([runs, released], [2, 1])

    pageLoad()
    assert.deepEqual([runs, released], [2, 1])
})
