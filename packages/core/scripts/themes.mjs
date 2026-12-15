/**
 * Themes are generated from `palette.js`. A palette declares fourteen colours;
 * this maps them onto the token set every theme shares.
 *
 * A single-palette theme also gets `dark.css`, the same tokens under `html.dark`.
 * A dual theme covers both modes itself and gets none.
 */

import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const THEMES = fileURLToPath(new URL('../src/themes', import.meta.url))

/** Token to palette role, in output order. Groups are separated by a blank line. */
const GROUPS = [
    [
        ['bg', 'base'],
        ['color-fg', 'text'],
        ['color-fg-bright', 'bright'],
        ['color-primary', 'primary'],
        ['color-primary-light', 'primaryLight'],
        ['color-success', 'alert.tip'],
    ],
    [['heading-border-color', 'primary@0.3']],
    [
        ['code-bg', 'surface'],
        ['code-border', 'overlay'],
        ['code-fg', 'bright'],
    ],
    [
        ['pre-bg', 'surface'],
        ['pre-border', 'overlay'],
        ['pre-fg', 'text'],
    ],
    [
        ['copy-btn-bg', 'base'],
        ['copy-btn-border', 'overlay'],
        ['copy-btn-fg', 'text'],
        ['copy-btn-hover-bg', 'overlay'],
        ['copy-btn-hover-border', 'primary'],
        ['copy-btn-hover-fg', 'bright'],
    ],
    [
        ['blockquote-bg', 'base'],
        ['blockquote-border', 'overlay'],
        ['blockquote-fg', 'primaryLight'],
    ],
    [
        ['em-fg', 'accent'],
        ['hr-color', 'primary@0.3'],
    ],
    [
        ['table-border', 'surface'],
        ['table-header-bg', 'base'],
        ['table-hover-bg', 'surface'],
    ],
    [
        ['tabs-border', 'overlay'],
        ['tabs-header-bg', 'recessed'],
        ['tabs-btn-hover-bg', 'base'],
        ['tabs-btn-active-bg', 'surface'],
    ],
    [
        ['details-bg', 'base'],
        ['details-border', 'overlay'],
    ],
    [
        ['spoiler-hidden-color', 'bright'],
        ['spoiler-revealed-bg', 'surface'],
        ['spoiler-revealed-fg', 'text'],
    ],
    ['note', 'tip', 'important', 'warning', 'caution'].flatMap((kind) => {
        return [
            [`alert-${kind}-color`, `alert.${kind}`],
            [`alert-${kind}-bg`, `alert.${kind}@0.1`],
        ]
    }),
]

const COLUMN = 32

function rgba(hex, alpha) {
    const n = hex.replace('#', '')
    const [r, g, b] = [0, 2, 4].map((i) => {
        return parseInt(n.slice(i, i + 2), 16)
    })
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** "surface", "alert.tip", "primary@0.3". */
function resolve(palette, role) {
    const [path, alpha] = role.split('@')
    const value = path.split('.').reduce((o, k) => {
        return o?.[k]
    }, palette)
    if (value === undefined) {
        throw new Error(`palette is missing "${path}"`)
    }
    return alpha ? rgba(value, alpha) : value
}

function block(palette, selector) {
    const lines = [`${selector} {`]

    GROUPS.forEach((group, i) => {
        if (i > 0) {
            lines.push('')
        }
        for (const [token, role] of group) {
            const value = palette.overrides?.[token] ?? resolve(palette, role)
            lines.push(`  --jaamd-${token}:`.padEnd(COLUMN) + value + ';')
        }
    })

    return [...lines, '}'].join('\n')
}

/** The CSS a theme of the manifest produces from its palette. `dark` is null for a dual theme. */
export async function render(theme) {
    const path = join(THEMES, theme.slug, 'palette.js')
    const { light, dark } = (await import(pathToFileURL(path).href)).default
    const shiki =
        typeof theme.shiki === 'string' ? `"${theme.shiki}"` : `"${theme.shiki.light}" and "${theme.shiki.dark}"`

    const header = (suffix) => {
        return `/* JAAMD theme: ${theme.name}${suffix}. Pairs with Shiki theme ${shiki}. */\n\n`
    }

    if (light && dark) {
        return {
            index: header('') + block(light, ':root') + '\n\n' + block(dark, 'html.dark') + '\n',
            dark: null,
        }
    }

    const only = light ?? dark
    return {
        index: header('') + block(only, ':root') + '\n',
        dark: header(' (dark mode only)') + block(only, 'html.dark') + '\n',
    }
}
