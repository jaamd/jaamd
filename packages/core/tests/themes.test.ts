/** The theme contract. A theme that omits a token still builds; the defect only
 *  shows up on screen. */

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { bundledThemes } from 'shiki'
import { render } from '../scripts/themes.mjs'
import { themes } from '../src/themes/index.ts'

/** Seeds a theme must declare; everything else derives from them in variables.css. */
const REQUIRED_TOKENS: string[] = [
    '--jaamd-bg',
    '--jaamd-color-fg',
    '--jaamd-color-fg-bright',
    '--jaamd-color-primary',
    '--jaamd-alert-note-color',
    '--jaamd-alert-tip-color',
    '--jaamd-alert-important-color',
    '--jaamd-alert-warning-color',
    '--jaamd-alert-caution-color',
]

const THEMES = fileURLToPath(new URL('../src/themes', import.meta.url))

/** The light defaults: every variable JAAMD reads, and how it gets its value. */
const DEFAULTS = (() => {
    const css = readFileSync(fileURLToPath(new URL('../src/styles/variables.css', import.meta.url)), 'utf8')
    const light = css.slice(0, css.indexOf('html.dark'))
    const declarations = [...light.matchAll(/^\s*(--jaamd-[a-z0-9-]+)\s*:\s*([^;]+);/gm)].map((match) => {
        return [match[1], match[2].trim()] as const
    })
    return new Map(declarations)
})()

/** The custom properties a block declares. */
const declared = (block: string) => {
    return [...block.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((match) => {
        return match[1]
    })
}

test('the tokens a theme must declare are the seeds the defaults derive from', () => {
    const notSeeds = REQUIRED_TOKENS.filter((token) => {
        const value = DEFAULTS.get(token)
        return value === undefined || /var\(|color-mix\(/.test(value)
    })
    assert.deepEqual(notSeeds, [])
})

const directories = readdirSync(THEMES, { withFileTypes: true })
    .filter((entry) => {
        return entry.isDirectory()
    })
    .map((entry) => {
        return entry.name
    })
    .toSorted()

test('every directory is declared in the manifest, and every entry has a directory', () => {
    assert.deepEqual(
        themes
            .map((theme) => {
                return theme.slug
            })
            .toSorted(),
        directories,
    )
})

for (const theme of themes) {
    describe(theme.slug, () => {
        const dual = theme.mode === 'dual'

        test('pairs with Shiki themes that exist, two for a dual palette', () => {
            const shiki = typeof theme.shiki === 'string' ? [theme.shiki] : Object.values(theme.shiki)
            assert.deepEqual(
                shiki.filter((name) => {
                    return !Object.hasOwn(bundledThemes, name)
                }),
                [],
            )
            assert.equal(shiki.length, dual ? 2 : 1)
        })

        test('its stylesheet declares the whole token set in every block', async () => {
            const { index, dark } = await render(theme)
            // A dual theme carries the seeds in both blocks; otherwise one mode
            // borrows the other's background.
            const blocks = dual ? index.split(/^html\.dark \{$/m) : [index]
            assert.equal(blocks.length, dual ? 2 : 1)

            const missing = blocks.flatMap((block) => {
                return REQUIRED_TOKENS.filter((token) => {
                    return !declared(block).includes(token)
                })
            })
            assert.deepEqual([...new Set(missing)], [])

            // A misspelt or retired name would build, and change nothing on screen.
            const unknown = blocks.flatMap((block) => {
                return declared(block).filter((token) => {
                    return !DEFAULTS.has(token)
                })
            })
            assert.deepEqual([...new Set(unknown)], [])

            // A dual theme already covers dark mode: it has no /dark variant.
            assert.equal(dark === null, dual)
        })
    })
}
