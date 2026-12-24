import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { themes } from '@jaamd/core/themes'

const require = createRequire(import.meta.url)
const read = (specifier: string) => {
    return readFileSync(require.resolve(specifier), 'utf8')
}

/** What takes a theme of its own: the preview, and the swatches that choose it. */
const THEMED = '.themed'

/**
 * Dual themes the preview always shows dark. Rosé Pine Moon's light side is
 * Dawn, like Rosé Pine's: on a light page the two would look the same.
 */
const SHOWN_DARK = new Set(['rose-pine-moon'])

/** The themes the preview offers: the site's own first. */
export const previewThemes = [
    { slug: 'default', name: 'Default', mode: 'dual' },
    ...themes.map(({ slug, name, mode }) => {
        const shownMode = SHOWN_DARK.has(slug) ? 'dark' : mode
        return { slug, name, mode: shownMode }
    }),
]

/**
 * JAAMD's variables and themes, scoped to each element that takes one. Themes
 * set the seeds and default.css derives the rest from them, so it is scoped too:
 * each derivation then reads the theme of its element, not the page's.
 * A dark theme carries `data-mode="dark"`, which takes default.css's dark
 * derivations, and a dual theme's dark seeds, on a light page.
 */
export function previewCss(): string {
    const defaults = read('@jaamd/core/default.css')
        .replace(/^(\s*):root \{$/m, `$1${THEMED} {`)
        .replace(/^(\s*)html\.dark \{$/m, `$1html.dark ${THEMED}, ${THEMED}[data-mode='dark'] {`)

    const scoped = themes.map(({ slug }) => {
        const selector = `${THEMED}[data-jaamd-theme='${slug}']`
        return read(`@jaamd/core/themes/${slug}.css`)
            .replace(/^:root \{$/m, `${selector} {`)
            .replace(/^html\.dark \{$/m, `html.dark ${selector}, ${selector}[data-mode='dark'] {`)
    })

    return [defaults, ...scoped].join('\n')
}
