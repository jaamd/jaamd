---
description: JAAMD in a React project, rendered on a server, at build time or in the browser.
---

# Overview

JAAMD for React: the Markdown, the styles and the themes of
[`@jaamd/astro`](../../astro/docs/00-overview.md) as components, for Next.js,
TanStack Start, Vite or any other project on React 18 or later.

- [`<Markdown>`](./02-usage/01-markdown.md) renders Markdown source.
- [`renderMarkdown()`](./02-usage/03-render-markdown.md) returns it as HTML, and
  [`<MarkdownContent>`](./02-usage/02-markdown-content.md) shows that HTML.

What you can write, from alerts to spoilers, is in
[Markdown syntax](../../astro/docs/01-getting-started/02-markdown.md).

## What the browser downloads

Reading Markdown takes a parser. Rendered on a server or at build time, a page
leaves it there, and downloads only the script of the copy buttons, the code
tabs, the spoilers and the lightbox.

| Where the Markdown is rendered                                        | Scripts, gzipped |
| --------------------------------------------------------------------- | ---------------- |
| [On a server or at build time](./01-getting-started/02-rendering.md)  | about 4 kB       |
| [In the browser](./01-getting-started/02-rendering.md#in-the-browser) | about 57 kB      |

Start with [Installation](./01-getting-started/01-installation.md).
