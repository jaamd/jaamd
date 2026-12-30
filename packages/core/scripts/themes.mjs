/**
 * Themes are generated from `palette.js`. A palette declares fourteen colours;
 * this maps them onto the token set every theme shares.
 *
 * A single-palette theme also gets `dark.css`, the same tokens under `html.dark`.
 * A dual theme covers both modes itself and gets none.
 */

function tint(colour, share) {
    return `color-mix(in srgb, ${colour} ${share}, transparent)`
}

/** Every token of a theme, in output order. */
function tokens({ recessed, base, surface, overlay, text, bright, primary, primaryLight, accent, alert, overrides }) {
    return {
        bg: base,
        'color-fg': text,
        'color-fg-bright': bright,
        'color-primary': primary,
        'color-primary-light': primaryLight,
        'color-success': alert.tip,
        'heading-border-color': tint(primary, '30%'),
        'code-bg': surface,
        'code-border': overlay,
        'code-fg': bright,
        'pre-bg': surface,
        'pre-border': overlay,
        'pre-fg': text,
        'copy-btn-bg': base,
        'copy-btn-border': overlay,
        'copy-btn-fg': text,
        'copy-btn-hover-bg': overlay,
        'copy-btn-hover-border': primary,
        'copy-btn-hover-fg': bright,
        'blockquote-bg': base,
        'blockquote-border': overlay,
        'blockquote-fg': primaryLight,
        'em-fg': accent,
        'hr-color': tint(primary, '30%'),
        'table-border': surface,
        'table-header-bg': base,
        'table-hover-bg': surface,
        'tabs-border': overlay,
        'tabs-header-bg': recessed,
        'tabs-btn-hover-bg': base,
        'tabs-btn-active-bg': surface,
        'details-bg': base,
        'details-border': overlay,
        'spoiler-hidden-color': bright,
        'spoiler-revealed-bg': surface,
        'spoiler-revealed-fg': text,
        'alert-note-color': alert.note,
        'alert-note-bg': tint(alert.note, '10%'),
        'alert-tip-color': alert.tip,
        'alert-tip-bg': tint(alert.tip, '10%'),
        'alert-important-color': alert.important,
        'alert-important-bg': tint(alert.important, '10%'),
        'alert-warning-color': alert.warning,
        'alert-warning-bg': tint(alert.warning, '10%'),
        'alert-caution-color': alert.caution,
        'alert-caution-bg': tint(alert.caution, '10%'),
        ...overrides,
    }
}

function block(palette, selector) {
    const declarations = Object.entries(tokens(palette)).map(([token, value]) => {
        if (value === undefined) {
            throw new Error(`palette has no colour for "${token}"`)
        }
        return `    --jaamd-${token}: ${value};\n`
    })
    return `${selector} {\n${declarations.join('')}}\n`
}

/** The CSS a theme of the manifest produces from its palette. `dark` is null for a dual theme. */
export async function render({ slug, name, shiki }) {
    const { light, dark } = (await import(`../src/themes/${slug}/palette.js`)).default
    const pair = typeof shiki === 'string' ? `"${shiki}"` : `"${shiki.light}" and "${shiki.dark}"`
    const header = `/* JAAMD theme: ${name}. Pairs with Shiki theme ${pair}. */\n\n`

    if (light && dark) {
        return { index: `${header}${block(light, ':root')}\n${block(dark, 'html.dark')}`, dark: null }
    }
    const palette = light ?? dark
    return { index: header + block(palette, ':root'), dark: header + block(palette, 'html.dark') }
}
