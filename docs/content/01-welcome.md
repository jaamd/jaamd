---
label: Welcome
description: What JAAMD, JAAD and JAAB are, and which one to start with.
---

# Welcome to JAAMD

JAAMD refines Markdown. It is documented here in three parts: JAAMD itself; its
version for React; and JAAD and JAAB, the documentation and the blog built on
it.

## JAAMD

[JAAMD](../../packages/astro/docs/00-overview.md) is an Astro integration for
the site you already have. It adds alerts, code tabs, tables of contents and
spoilers to your Markdown, and heading anchors, copy buttons, a lightbox and
themes to the page that shows it. Your pages, layouts and routes stay yours.

```bash
npx astro add @jaamd/astro
```

## JAAMD for React

[`@jaamd/react`](../../packages/react/docs/00-overview.md) brings the same
Markdown, styles and themes to Next.js, TanStack Start, Vite and any other React
project, as components.

```bash
npm install @jaamd/react
```

## JAAD and JAAB

[`@jaamd/site`](../../packages/site/docs/00-overview.md) builds a whole site
from folders of Markdown files. JAAD is its documentation, with navigation and
search; JAAB its blog, with an index and a feed. A site has either, or both,
with the same header, themes, languages and metadata, and JAAMD rendering every
page. This site is built with it.

```bash
npm create @jaamd@latest
```

The pages come ready-made. When a site has a look of its own, you write them
yourself, with functions for their content.

## Which one

Start with JAAMD when you have an Astro site, or a React project, and want its
Markdown to do more. Start with `@jaamd/site` when what you need is
documentation or a blog: it brings JAAMD with it.
