/**
 * `light` and `dark` are single palettes that apply in both modes; `dual` carries
 * both, a `:root` block and an `html.dark` one, and follows whatever decides the
 * mode. A `dual` theme has no `/dark` variant: its own file already does that.
 */
export type JaamdThemeMode = 'light' | 'dark' | 'dual'

/** A Shiki theme name, or one for each colour scheme. */
export type ShikiTheme = string | { light: string; dark: string }

export interface JaamdTheme {
    /** Directory name: the stylesheet is `themes/<slug>.css`. */
    slug: string
    /** Human-readable name, for pickers. */
    name: string
    mode: JaamdThemeMode
    /** Shiki theme that pairs with this palette, or a pair for a `dual` one. */
    shiki: ShikiTheme
}

/** What every theme declares about itself, for building a picker from data. */
export const themes: JaamdTheme[] = [
    {
        slug: 'catppuccin',
        name: 'Catppuccin',
        mode: 'dual',
        shiki: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
    },
    { slug: 'dracula', name: 'Dracula', mode: 'dark', shiki: 'dracula' },
    {
        slug: 'gruvbox',
        name: 'Gruvbox',
        mode: 'dual',
        shiki: { light: 'gruvbox-light-medium', dark: 'gruvbox-dark-medium' },
    },
    { slug: 'nord', name: 'Nord', mode: 'dark', shiki: 'nord' },
    { slug: 'one-dark', name: 'One Dark', mode: 'dark', shiki: 'one-dark-pro' },
    {
        slug: 'rose-pine',
        name: 'Rosé Pine',
        mode: 'dual',
        shiki: { light: 'rose-pine-dawn', dark: 'rose-pine' },
    },
    {
        slug: 'rose-pine-moon',
        name: 'Rosé Pine Moon',
        mode: 'dual',
        shiki: { light: 'rose-pine-dawn', dark: 'rose-pine-moon' },
    },
    { slug: 'tokyo-night', name: 'Tokyo Night', mode: 'dark', shiki: 'tokyo-night' },
]
