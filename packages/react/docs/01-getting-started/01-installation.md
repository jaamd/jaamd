---
description: Install @jaamd/react, load its styles and render some Markdown.
---

# Installation

:::code-tabs

```bash npm
npm install @jaamd/react
```

```bash pnpm
pnpm add @jaamd/react
```

```bash yarn
yarn add @jaamd/react
```

```bash bun
bun add @jaamd/react
```

:::

Load the styles where your project loads its own, such as the root layout in
Next.js or the entry file in Vite:

```ts
import '@jaamd/react/default.css'
import '@jaamd/react/styles.css'
```

Then render some Markdown:

```tsx
import { Markdown } from '@jaamd/react'

export function Post({ source }: { source: string }) {
    return <Markdown>{source}</Markdown>
}
```

Where that component runs decides how much the browser downloads: see
[Rendering](./02-rendering.md).

## Requirements

| Requirement | Detail                                     |
| ----------- | ------------------------------------------ |
| React       | `>=18`                                     |
| Node        | `>=22.23.4`, on a server or at build time  |
| Modules     | ESM: the package ships no CommonJS version |

## Colours and themes

The CSS variables, the eight themes and the classes are JAAMD's: see
[Variables](../../../astro/docs/03-styling/01-variables.md),
[Themes](../../../astro/docs/03-styling/02-themes.md) and
[Markup and classes](../../../astro/docs/03-styling/03-markup.md). The files have
the same names, so only the package changes. A theme goes after the defaults:

```ts
import '@jaamd/react/default.css'
import '@jaamd/react/themes/nord.css'
import '@jaamd/react/styles.css'
```

The colours of the code are a separate choice: see
[`highlighter`](../03-configuration/02-highlighter.md).
