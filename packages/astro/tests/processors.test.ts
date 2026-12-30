import type { AstroConfig } from 'astro'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unified } from '@astrojs/markdown-remark'
import { satteri } from '@astrojs/markdown-satteri'
import { satteriAlert } from '@jaamd/core/satteri'
import { rehypeHeadingLinks, remarkAlert } from '@jaamd/core/unified'
import { registerPlugins, satteriPlugins, unifiedPlugins, type RegisterOptions } from '../src/processors.ts'

type Processor = AstroConfig['markdown']['processor']

/** Sets JAAMD up on a processor, whose package can be another version than the
 *  one Astro has, with types of its own. */
const register = (processor: object, options?: RegisterOptions): boolean => {
    return registerPlugins(processor as Processor, options)
}

/** The names of registered plugins, `[plugin, options]` pairs included. A
 *  Sätteri factory names the plugin it makes for a document. */
const names = (entries: readonly unknown[]): string[] => {
    return entries.map((entry) => {
        const plugin = Array.isArray(entry) ? entry[0] : entry
        if (typeof plugin === 'string') {
            return plugin.split('/').pop()!
        }
        if (typeof plugin === 'function' && plugin.name === '') {
            return plugin({ source: '' }).name
        }
        return plugin.name
    })
}

const SOURCE = `## Setup

> [!NOTE]
> At 10:30.

:::code-tabs
\`\`\`bash npm
npm install
\`\`\`
:::

:::toc
- [Setup](#setup)
:::

The butler :spoiler[did it].

| a |
| - |
| 1 |
`

/** The page a processor writes once JAAMD is set up on it, `times` over. */
const render = async (processor: object, times = 1) => {
    for (let i = 0; i < times; i++) {
        register(processor)
    }
    const renderer = await (processor as Processor).createRenderer({})
    return (await renderer.render(SOURCE)).code
}

test('Sätteri: blocks ahead of the user, the directive fallback last, the hast plugins after the user', () => {
    const user = { name: 'user', text() {} }
    const processor = satteri({ mdastPlugins: [user], hastPlugins: [user] })

    assert.equal(register(processor), true)
    assert.deepEqual(names(processor.options.mdastPlugins), [
        'jaamd-alert',
        'jaamd-code-tabs',
        'jaamd-toc',
        'jaamd-spoiler',
        'user',
        'jaamd-directive-fallback',
    ])
    assert.deepEqual(names(processor.options.hastPlugins), [
        'user',
        'jaamd-table-wrapper',
        'heading-ids',
        'jaamd-heading-links',
    ])
    assert.equal(processor.options.features.directive, true)
})

test('unified: remark ahead of the user, the directive fallback last, Astro ids right before the links', () => {
    const user = function user() {}
    const processor = unified({ remarkPlugins: [user], rehypePlugins: [user] })

    assert.equal(register(processor), true)
    assert.deepEqual(names(processor.options.remarkPlugins), [
        'remarkAlert',
        'remarkDirective',
        'remarkCodeTabs',
        'remarkToc',
        'remarkSpoiler',
        'user',
        'remarkDirectiveFallback',
    ])
    assert.deepEqual(names(processor.options.rehypePlugins), [
        'user',
        'rehypeTableWrapper',
        'rehype-heading-ids.js',
        'rehypeHeadingLinks',
    ])
})

test('the directive fallback can be left to another tool, on either processor', () => {
    const onSatteri = satteri()
    const onUnified = unified()
    register(onSatteri, { directiveFallback: false })
    register(onUnified, { directiveFallback: false })

    assert.equal(names(onSatteri.options.mdastPlugins).at(-1), 'jaamd-spoiler')
    assert.equal(names(onUnified.options.remarkPlugins).at(-1), 'remarkSpoiler')
    // The blocks still need the syntax.
    assert.equal(onSatteri.options.features.directive, true)
})

test('a second run, the manual setup or a single plugin registered by hand give the same page', async () => {
    const onSatteri = await render(satteri())
    assert.match(onSatteri, /class="jaamd-code-tabs"/)
    assert.equal(await render(satteri(), 2), onSatteri)
    assert.equal(await render(satteri(satteriPlugins())), onSatteri)
    assert.equal(await render(satteri({ mdastPlugins: [satteriAlert()] })), onSatteri)

    const onUnified = await render(unified())
    assert.match(onUnified, /class="jaamd-code-tabs"/)
    assert.equal(await render(unified(), 2), onUnified)
    assert.equal(await render(unified(unifiedPlugins())), onUnified)
    assert.equal(await render(unified({ remarkPlugins: [remarkAlert] })), onUnified)
})

test('a plugin registered by hand keeps its options', async () => {
    const label = 'Vai a'
    const processors = [
        satteri(satteriPlugins({ labels: { headingLink: label } })),
        unified(unifiedPlugins({ labels: { headingLink: label } })),
    ]
    for (const processor of processors) {
        assert.match(await render(processor), /aria-label="Vai a: Setup"/)
    }
})

// Astro compares the config as JSON, and renders its content again when it differs.
test('other options change the config, which clears the content Astro has rendered', () => {
    for (const createProcessor of [satteri, unified]) {
        const configWith = (options: RegisterOptions) => {
            const processor = createProcessor()
            register(processor, options)
            return JSON.stringify(processor)
        }

        assert.equal(configWith({}), configWith({}))
        assert.notEqual(configWith({ labels: { headingLink: 'Vai a' } }), configWith({}))
    }
})

test('features turn plugins off on both processors', () => {
    const features = { alerts: false, codeTabs: false, toc: false, spoilers: false, directives: false }

    const onSatteri = satteri()
    register(onSatteri, { features })
    assert.deepEqual(onSatteri.options.mdastPlugins, [])
    assert.equal(onSatteri.options.features.directive, undefined)

    const onUnified = unified()
    register(onUnified, { features })
    assert.deepEqual(onUnified.options.remarkPlugins, [])
})

test('another processor is left alone', () => {
    assert.equal(register({ name: 'mdx', options: {} }), false)
})

test('the plugins for manual setup carry the labels', () => {
    const { rehypePlugins } = unifiedPlugins({ labels: { headingLink: 'Lien' } })
    assert.deepEqual(rehypePlugins.at(-1), [rehypeHeadingLinks, { label: 'Lien' }])
    assert.equal(satteriPlugins().features.directive, true)
})
