---
description: Add JAAMD's alerts, code tabs, steps, file trees, spoilers and table of contents to a Starlight site.
---

# Starlight

`@jaamd/astro/starlight` is a plugin for [Starlight](https://starlight.astro.build).
It adds JAAMD's blocks to your docs, in Starlight's colours and spacing, and
leaves the rest of the page to Starlight.

:::code-tabs

```bash npm
npm install @jaamd/astro
```

```bash pnpm
pnpm add @jaamd/astro
```

```bash yarn
yarn add @jaamd/astro
```

```bash bun
bun add @jaamd/astro
```

:::

```ts
// astro.config.mjs
import starlight from '@astrojs/starlight'
import jaamd from '@jaamd/astro/starlight'
import { defineConfig } from 'astro/config'

export default defineConfig({
    integrations: [
        starlight({
            title: 'My docs',
            plugins: [jaamd()],
        }),
    ],
})
```

The plugin takes the place of the `jaamd()` integration: with both, the build
stops.

## What JAAMD adds

| Feature    | What                                                        |
| ---------- | ----------------------------------------------------------- |
| `alerts`   | `> [!NOTE]` blockquotes, in the shape of Starlight's asides |
| `codeTabs` | `:::code-tabs` blocks                                       |
| `steps`    | `:::steps` blocks, without MDX                              |
| `fileTree` | `:::file-tree` blocks, without MDX                          |
| `toc`      | `:::toc` blocks                                             |
| `spoilers` | `:spoiler[…]` and `:::spoiler`                              |
| `lightbox` | Images open in a dialog                                     |

How to write them is in [Markdown syntax](../01-getting-started/02-markdown.md).

## What is left to Starlight

- Asides, such as `:::note`, and the directives no plugin claims.
- Heading anchors and tables.
- Code blocks and their copy button. In a code tab, the options of the block come
  after its label: see [Expressive Code](./03-expressive-code.md#code-tabs).

## Options

`features` turns off any of the seven above, and
[`labels`](../04-configuration/05-labels.md) replaces the text JAAMD writes:

```ts
jaamd({ features: { lightbox: false } })
```

## Styles

[JAAMD's variables](../03-styling/01-variables.md) take their values from
Starlight's, so a Starlight theme changes these blocks too. To set one yourself,
use a stylesheet of `customCss`, which comes after JAAMD's:

```css
:root {
    --jaamd-alert-note-bg: var(--sl-color-gray-6);
}
```

## Limits

Pages that do not use Starlight's layout get no styles and no client script. Add
them there as in [Manual setup](./01-manual-setup.md).
