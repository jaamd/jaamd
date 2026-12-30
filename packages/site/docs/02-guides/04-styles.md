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

`astro dev` finds the file when it starts: restart it once you create one. The
bundled stylesheet is plain CSS, with no framework to set up. Pages of your own
load neither: use any CSS for them.

## Colour tokens

Dark mode works without configuration: the site follows the reader's system,
and a switcher keeps their choice. A named theme, or a code theme alone, is one
option, [`theme`](../03-configuration/05-theme.md); a site that stays light or
dark is [`appearance`](../03-configuration/05-theme.md#appearance). The tokens are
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
  `--color-surface`, `--color-surface-hover`.
- Text: `--color-foreground`, `--color-foreground-secondary`,
  `--color-foreground-muted`, `--color-foreground-bright`.
- Accent: `--color-primary`, `--color-primary-dark`.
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
`--jaamd-*` [variables](../../../astro/docs/03-styling/01-variables.md). With a
named theme it is the other way round: the palette is JAAMD's, and the interface
follows its variables.

To keep pages of your own in step with the light and dark mode, see
[Pages of your own](05-own-pages.md#light-and-dark).

## Fonts

The pages use self-hosted Inter for the interface and Merriweather for the
headings. To put another in the place of one, add it to Astro's `fonts` under the
same variable, `--font-inter` or `--font-merriweather`:

```js
// astro.config.mjs
import site from '@jaamd/site'
import { defineConfig, fontProviders } from 'astro/config'

export default defineConfig({
    fonts: [
        {
            provider: fontProviders.google(),
            name: 'IBM Plex Sans',
            cssVariable: '--font-inter',
            weights: [400, 600],
        },
    ],
    integrations: [site({ title: 'My Project', docs: {} })],
})
```

The one it replaces stays out of the build.

Three tokens hold the whole families, and take any font there is, a system one
included. A family of Astro's `fonts` under a variable of its own is loaded by
every page too:

```css
:root {
    --font-sans: system-ui, sans-serif;
    --font-serif: Georgia, serif;
    --font-mono: var(--font-plex-mono), monospace;
}
```

A bundled font that no token uses is still copied into the build, and every page
preloads it.

## Layout tokens

| Token                  | Default                                           |
| ---------------------- | ------------------------------------------------- |
| `--site-chrome-width`  | content, both sidebars and their gaps             |
| `--site-content-width` | `56rem`, the most the page column takes           |
| `--site-sidebar-width` | `16rem`, the navigation and the table of contents |
| `--site-header-height` | `4.25rem`, the fixed header                       |

`--site-chrome-width` is the column the header, the sidebars and the page share.
The header and the two sidebars are fixed to the window, and only the page
scrolls; raise `--site-header-height` along with a logo taller than the header.
Set `--site-chrome-width` to fit the documentation to the width of the rest of a
site; the page column takes what the sidebars leave, up to
`--site-content-width`:

```css
:root {
    --site-chrome-width: 80rem;
    --site-sidebar-width: 14rem;
}
```

When the tokens are not enough, because the structure itself has to change,
write the pages yourself: see [Pages of your own](05-own-pages.md).
