---
description: Colours, fonts and widths of the ready-made pages, as CSS custom properties in src/jaamd.css.
---

# Styles

The look of the ready-made pages is a set of CSS custom properties. Override
them in `src/jaamd.css`, which loads after the bundled stylesheet on every page
of the docs and of the blog:

```css
:root {
    --color-primary: #3b5bdb;
    --color-background: #ffffff;
}

html.dark {
    --color-primary: #748ffc;
    --color-background: #0d1117;
}
```

The stylesheet ships compiled and adds nothing to your project. Pages of your
own do not load it, nor `src/jaamd.css`: use any CSS for them.

## Colour tokens

Dark mode works without configuration: the site follows the reader's system,
and a switcher keeps their choice. A named theme, or a code theme alone, is one
option, [`theme`](../03-configuration/13-theme.md); a site that stays light or
dark is [`appearance`](../03-configuration/14-appearance.md). The tokens are
for colours of your own: `:root` sets light mode, `html.dark` dark mode.

| Token                | Purpose                          |
| -------------------- | -------------------------------- |
| `--color-background` | Page background                  |
| `--color-foreground` | Body text                        |
| `--color-primary`    | Links, accents and active states |
| `--color-surface`    | Raised surfaces                  |
| `--color-border`     | Separators and outlines          |

The complete groups are:

- Backgrounds: `--color-background`, `--color-background-secondary`,
  `--color-background-tertiary`, `--color-surface`, `--color-surface-hover`.
- Text: `--color-foreground`, `--color-foreground-secondary`,
  `--color-foreground-muted`, `--color-foreground-bright`.
- Accent: `--color-primary`, `--color-primary-dark`, `--color-primary-light`.
- Borders: `--color-border`, `--color-border-light`, `--color-border-dark`.
- Status: `--color-error`, `--color-warning`, `--color-info`, `--color-success`.

### A palette of your own

Nine of the tokens are seeds, and the others are mixed from them. Set the seeds
for each mode:

```css
:root {
    --color-background: #eff1f5;
    --color-surface: #e6e9ef;
    --color-foreground: #4c4f69;
    --color-foreground-bright: #11111b;
    --color-primary: #1e66f5;
    --color-error: #d20f39;
    --color-warning: #df8e1d;
    --color-info: #04a5e5;
    --color-success: #40a02b;
}

html.dark {
    --color-background: #1e1e2e;
    --color-surface: #313244;
    --color-foreground: #cdd6f4;
    --color-foreground-bright: #f5f5f5;
    --color-primary: #89b4fa;
    --color-error: #f38ba8;
    --color-warning: #f9e2af;
    --color-info: #89dceb;
    --color-success: #a6e3a1;
}
```

Set a token that derives, such as `--color-border`, only when the palette
needs a value the seeds cannot give.

The rendered Markdown follows these colours. To change it alone, set JAAMD's
`--jaamd-*` [variables](../../../astro/docs/03-styling/01-variables.md).
To keep pages of your own in step with the light and dark mode, see
[Pages of your own](05-own-pages.md#light-and-dark).

## Fonts

The pages use self-hosted Inter for the interface and Merriweather for headings.
Three tokens choose the families:

```css
:root {
    --font-sans: 'IBM Plex Sans', system-ui, sans-serif;
    --font-serif: 'IBM Plex Serif', Georgia, serif;
    --font-mono: 'IBM Plex Mono', monospace;
}
```

A token does not load the font. Add the family to Astro's `fonts`, and the
ready-made pages load it; then point the token at its CSS variable:

```ts
// astro.config.mjs
import site from '@jaamd/site'
import { defineConfig, fontProviders } from 'astro/config'

export default defineConfig({
    fonts: [
        {
            provider: fontProviders.google(),
            name: 'IBM Plex Sans',
            cssVariable: '--font-plex',
            weights: [400, 600],
        },
    ],
    integrations: [site({ title: 'My Project', docs: {} })],
})
```

```css
:root {
    --font-sans: var(--font-plex), system-ui, sans-serif;
}
```

For system fonts only, point the tokens at a system stack. The bundled
fonts are still downloaded during the build even when unused.

## Layout tokens

| Token                  | Default                                           |
| ---------------------- | ------------------------------------------------- |
| `--site-chrome-width`  | content, both sidebars and their gaps             |
| `--site-content-width` | `56rem`, the most the page column takes           |
| `--site-sidebar-width` | `16rem`, the navigation and the table of contents |
| `--site-page-padding`  | `2rem`, on each side of the page                  |
| `--site-header-height` | `4.25rem`, the fixed header                       |

`--site-chrome-width` is the column the header, the sidebars and the page share.
The header and the two sidebars are fixed to the window, and only the page
scrolls; raise `--site-header-height` along with a logo taller than the header.
Set it to fit the documentation to the width of the rest of a site; the page
column takes what the sidebars leave, up to `--site-content-width`:

```css
:root {
    --site-chrome-width: 80rem;
    --site-sidebar-width: 14rem;
}
```

When the tokens are not enough, because the structure itself has to change,
write the pages yourself: see [Pages of your own](05-own-pages.md).
