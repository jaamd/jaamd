---
title: 'JAAMD 2.0: the same Markdown in React'
date: 2026-12-24
description: A React package for Next.js, TanStack Start, Vite and more, and a plugin that brings JAAMD's blocks to Starlight.
---

JAAMD 2.0 is no longer for Astro alone:
[`@jaamd/react`](https://docs.jaamd.org/react) brings the same Markdown, styles
and themes to any React project. On the Astro side, a new plugin brings JAAMD's
blocks to [Starlight](https://starlight.astro.build).

## In React

```sh
npm install @jaamd/react
```

```tsx
import { Markdown } from '@jaamd/react'
import '@jaamd/react/default.css'
import '@jaamd/react/styles.css'

export function Post({ source }: { source: string }) {
    return <Markdown>{source}</Markdown>
}
```

The page gets what it would get in Astro: alerts, code tabs, tables of contents,
spoilers, copy buttons and the lightbox, in any of the eight themes.

![A Next.js page in the Catppuccin theme, with an alert, code tabs, a table and a spoiler](./jaamd-react-nextjs.png)

Where the Markdown is rendered decides what the browser downloads:

| Where                                                          | Scripts, gzipped |
| -------------------------------------------------------------- | ---------------- |
| On a server, as in Next.js or TanStack Start, or at build time | about 4 kB       |
| In the browser, as in the preview of an editor                 | about 57 kB      |

[Rendering](https://docs.jaamd.org/react/getting-started/rendering) shows each
way.

- **Markdown from anyone**: HTML tags are shown as text, and a link that would
  run a script loses its address. See
  [Markdown](https://docs.jaamd.org/react/usage/markdown).
- **Your components**:
  [`components`](https://docs.jaamd.org/react/configuration/components) puts them
  in place of the HTML elements, such as Next.js's `Link` for the links.
- **Your colours**:
  [`highlighter`](https://docs.jaamd.org/react/configuration/highlighter) takes
  Shiki, with the languages and themes you choose.

## In Starlight

```ts
import starlight from '@astrojs/starlight'
import jaamd from '@jaamd/astro/starlight'
import { defineConfig } from 'astro/config'

export default defineConfig({
    integrations: [starlight({ title: 'My docs', plugins: [jaamd()] })],
})
```

Alerts, code tabs, tables of contents, spoilers and the lightbox take
Starlight's colours and spacing, and the rest of the page stays Starlight's. See
[Starlight](https://docs.jaamd.org/jaamd/advanced/starlight).

![A Starlight page with an alert and code tabs written by JAAMD](./starlight-alert-tabs.png)

On any Astro site, code blocks drawn by Expressive Code now keep their look and
their copy button, inside code tabs too. See
[Expressive Code](https://docs.jaamd.org/jaamd/advanced/expressive-code).

## Upgrading

A site on 1.4 needs no change, unless its styles or scripts name certain classes
of JAAD and JAAB. The
[release notes](https://github.com/jaamd/jaamd/releases/tag/v2.0.0) have the new
names, with everything else that changed.
