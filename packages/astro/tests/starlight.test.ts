import type { StarlightPlugin } from '@astrojs/starlight/types'
import type { AstroIntegration } from 'astro'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import jaamd from '../src/starlight.ts'

interface Setup {
    customCss: string[]
    integrations: AstroIntegration[]
}

/** Runs the plugin's setup on a Starlight config, among the project's `integrations`. */
function setUp(plugin: StarlightPlugin, config: object = {}, integrations: { name: string }[] = []): Setup {
    const setup: Setup = { customCss: [], integrations: [] }
    const hook = plugin.hooks['config:setup'] as (options: unknown) => void

    hook({
        config,
        astroConfig: { integrations },
        updateConfig: (update: { customCss: string[] }) => {
            setup.customCss = update.customCss
        },
        addIntegration: (integration: AstroIntegration) => {
            setup.integrations.push(integration)
        },
    })

    return setup
}

/** The names of the plugins the added integration registers on Sätteri, and the script it injects. */
function runIntegration(integration: AstroIntegration) {
    type Plugin = { name: string }
    const options = {
        mdastPlugins: [] as (Plugin | ((document: { source: string }) => Plugin))[],
        hastPlugins: [] as unknown[],
        features: {},
    }
    let script = ''
    const hook = integration.hooks['astro:config:setup'] as (options: unknown) => void

    hook({
        config: { markdown: { processor: { name: 'satteri', options } } },
        injectScript: (_stage: string, content: string) => {
            script = content
        },
        logger: { info: () => {}, warn: () => {} },
    })

    const names = options.mdastPlugins.map((plugin) => {
        return (typeof plugin === 'function' ? plugin({ source: '' }) : plugin).name
    })
    return { names, hastPlugins: options.hastPlugins, script }
}

test("the stylesheet goes ahead of the site's, which can override it", () => {
    const { customCss } = setUp(jaamd(), { customCss: ['./src/site.css'] })

    assert.equal(customCss.length, 2)
    assert.match(customCss[0]!, /starlight\.css$/)
    assert.ok(existsSync(customCss[0]!), `${customCss[0]} was not built`)
    assert.equal(customCss[1], './src/site.css')
})

test('the blocks are registered, and what Starlight has of its own is not', () => {
    const { names, hastPlugins, script } = runIntegration(setUp(jaamd()).integrations[0]!)

    assert.deepEqual(names, [
        'jaamd-alert',
        'jaamd-code-tabs',
        'jaamd-toc',
        'jaamd-spoiler',
        'jaamd-steps',
        'jaamd-file-tree',
    ])
    assert.deepEqual(hastPlugins, [])
    assert.match(script, /enhance\("\.sl-markdown-content"/)
    assert.match(script, /"headingLinks":false,"tables":false,"copyButtons":false/)
})

test('a feature turned off is left out', () => {
    const { names } = runIntegration(setUp(jaamd({ features: { alerts: false, toc: false } })).integrations[0]!)
    assert.deepEqual(names, ['jaamd-code-tabs', 'jaamd-spoiler', 'jaamd-steps', 'jaamd-file-tree'])
})

test('jaamd() among the integrations stops the build, saying what to remove', () => {
    assert.throws(() => {
        return setUp(jaamd(), {}, [{ name: '@jaamd/astro' }])
    }, /Remove jaamd\(\) from the integrations/)
})
