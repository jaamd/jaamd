#!/usr/bin/env node
/**
 * Writes dist/: one stylesheet for each of `@jaamd/core`'s, importing it, at
 * the same path, and the one of the Starlight plugin. The project imports them
 * through `@jaamd/astro`, which a strict layout leaves as the only way to reach
 * core.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { themes } from '@jaamd/core/themes'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))

/** Path under dist/, and the core specifier it imports. */
const stylesheets = [
    ['default.css', '@jaamd/core/default.css'],
    ['styles.css', '@jaamd/core/styles.css'],
    ['shiki-dual.css', '@jaamd/core/shiki-dual.css'],
    ...themes.flatMap(({ slug, mode }) => {
        return [
            [`themes/${slug}/index.css`, `@jaamd/core/themes/${slug}.css`],
            ...(mode === 'dual' ? [] : [[`themes/${slug}/dark.css`, `@jaamd/core/themes/${slug}/dark.css`]]),
        ]
    }),
]

/** Core's parts for JAAMD's own blocks. The others style the Markdown, as Starlight does. */
const STARLIGHT_PARTS = ['code-tabs', 'alerts', 'spoilers', 'steps', 'file-tree', 'toc', 'lightbox']

function read(path) {
    return readFileSync(new URL(path, import.meta.url), 'utf8')
}

/** JAAMD's blocks inside Starlight's wrapper, then what fits them to it. */
function starlightStylesheet() {
    const blocks = STARLIGHT_PARTS.map((part) => {
        return read(`../../core/src/styles/parts/${part}.css`).replaceAll('.jaamd-content', '.sl-markdown-content')
    })

    return ["@import '@jaamd/core/default.css';\n", ...blocks, read('../src/styles/starlight.css')].join('\n')
}

rmSync(DIST, { recursive: true, force: true })

for (const [relative, specifier] of stylesheets) {
    const path = join(DIST, relative)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, `@import '${specifier}';\n`)
}

writeFileSync(join(DIST, 'starlight.css'), starlightStylesheet())
