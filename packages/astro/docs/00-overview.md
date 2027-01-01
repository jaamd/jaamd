---
description: JAAMD refines the Markdown you already write, as one Astro integration.
---

# Overview

**Just Another Astro Markdown**: Markdown plugins, client-side enhancements and
styles as a single Astro integration. Your pages, layouts and routes stay
yours; JAAMD only changes how Markdown looks and behaves.

- **In the Markdown you write:** [alerts](./01-getting-started/02-markdown.md#alerts),
  [asides](./01-getting-started/02-markdown.md#asides),
  [code tabs](./01-getting-started/02-markdown.md#code-tabs),
  [steps](./01-getting-started/02-markdown.md#steps),
  [file trees](./01-getting-started/02-markdown.md#file-trees), a
  [table of contents](./01-getting-started/02-markdown.md#table-of-contents) and
  [spoilers](./01-getting-started/02-markdown.md#spoilers).
- **In the built HTML:** heading anchors and scrollable tables.
- **In the browser:** copy buttons, an image lightbox and keyboard support,
  from a [client script](./02-usage/02-client.md).
- **In the stylesheet:** [CSS variables](./03-styling/01-variables.md) and
  [eight theme presets](./03-styling/02-themes.md).

## Packages

| Package         | What it is                                                                         |
| --------------- | ---------------------------------------------------------------------------------- |
| `@jaamd/astro`  | The Astro integration and the `<MarkdownContent>` component. Install this one.     |
| `@jaamd/react`  | The same Markdown, styles and themes for [React](../../react/docs/00-overview.md). |
| `@jaamd/core`   | The plugins, the client script and the styles, with no framework around them.      |
| `@jaamd/site`   | [Documentation and a blog](../../site/docs/00-overview.md) built on JAAMD.         |
| `@jaamd/create` | Sets up docs, a blog or both: `npm create @jaamd@latest`.                          |

`@jaamd/astro` brings `@jaamd/core` with it: an Astro project never installs
core itself. To use JAAMD with another framework, see
[Other frameworks](./05-advanced/02-other-frameworks.md); on a Starlight site, see
[Starlight](./05-advanced/04-starlight.md).

Start with [Installation](./01-getting-started/01-installation.md).
