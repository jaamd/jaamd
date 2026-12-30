import type { SiteConfig } from '../../src/config.ts'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { bundledThemes } from 'shiki'
import { resolveStylesheets, shikiTheme } from '../../src/config.ts'
import { PRESETS } from '../../src/shell/themes.ts'
import { projectAt } from '../resolve.ts'

const SHELL = join(dirname(fileURLToPath(import.meta.url)), '../../src/shell')

/** A project with no stylesheet of its own. */
const PROJECT = projectAt('/project')

/** Only the theme matters to the stylesheets and to Shiki. */
const withTheme = (theme: SiteConfig['theme']) => {
    return { theme } as SiteConfig
}

test('every preset resolves to a stylesheet JAAMD actually ships', () => {
    for (const name of Object.keys(PRESETS)) {
        if (PRESETS[name].theme === null) {
            continue
        }
        const { theme } = resolveStylesheets(withTheme(name), PROJECT)
        assert.ok(theme && existsSync(theme), `${name} points at ${String(theme)}`)
    }
})

test('a preset flips the bridge, so the palette travels from JAAMD', () => {
    const withPreset = resolveStylesheets(withTheme('dracula'), PROJECT)
    const without = resolveStylesheets(withTheme('default'), PROJECT)

    assert.match(withPreset.bridge, /jaamd-reverse\.css$/)
    assert.match(without.bridge, /jaamd-forward\.css$/)
    assert.ok(withPreset.theme, 'a preset must resolve a stylesheet')
    assert.equal(without.theme, null)
})

test('two code themes bring the stylesheet that switches between them', () => {
    const pair = resolveStylesheets(withTheme({ light: 'github-light', dark: 'github-dark' }), PROJECT)

    assert.ok(pair.code && existsSync(pair.code), `the pair points at ${String(pair.code)}`)
    assert.equal(resolveStylesheets(withTheme('dracula'), PROJECT).code, null)
})

// The two directions are a cycle if both load, and CSS drops both sides of one.
test('the two bridges never declare the same custom property', () => {
    const declared = (name: string) => {
        return new Set(
            [...readFileSync(join(SHELL, 'styles', name), 'utf8').matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => {
                return m[1]
            }),
        )
    }

    const forward = declared('jaamd-forward.css')
    const reverse = declared('jaamd-reverse.css')
    const both = [...forward].filter((token) => {
        return reverse.has(token)
    })

    assert.deepEqual(both, [], 'a token written by both bridges would cycle')
})

// global.css derives everything else from these with color-mix().
test('the reverse bridge covers every seed global.css expects', () => {
    const css = readFileSync(join(SHELL, 'styles/jaamd-reverse.css'), 'utf8')

    for (const seed of [
        '--color-background',
        '--color-surface',
        '--color-foreground',
        '--color-foreground-bright',
        '--color-primary',
        '--color-info',
        '--color-success',
        '--color-warning',
        '--color-error',
    ]) {
        assert.match(css, new RegExp(`^\\s*${seed}:`, 'm'), `${seed} is missing`)
    }
})

test('a preset name resolves to its shiki theme', () => {
    assert.equal(shikiTheme(withTheme('dracula')), 'dracula')
    assert.deepEqual(shikiTheme(withTheme('default')), {
        light: 'github-light',
        dark: 'github-dark',
    })
})

test('an explicit pair bypasses the presets', () => {
    assert.deepEqual(shikiTheme(withTheme({ light: 'a', dark: 'b' })), {
        light: 'a',
        dark: 'b',
    })
})

test('every preset names shiki themes that shiki actually bundles', () => {
    for (const [name, preset] of Object.entries(PRESETS)) {
        const ids = typeof preset.shiki === 'string' ? [preset.shiki] : [preset.shiki.light, preset.shiki.dark]
        for (const id of ids) {
            assert.ok(Object.hasOwn(bundledThemes, id), `${name} asks for "${id}", which shiki does not have`)
        }
    }
})
