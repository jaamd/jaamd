---
label: Welcome
description: What JAAMD, JAAD and JAAB are, and which one to start with.
---

# Welcome to JAAMD

JAAMD refines Markdown. It is documented here in four parts: JAAMD itself; its
version for React; JAAD, the documentation site built on it; and JAAB, the blog
beside it.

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

## JAAD

[JAAD](../../packages/jaad/docs/00-overview.md) builds a whole documentation
site from a folder of Markdown files: navigation, search, languages and
metadata, with JAAMD rendering every page. This site is built with it.

```bash
npm create @jaamd@latest -- --template docs
```

## JAAB

[JAAB](../../packages/jaab/docs/00-overview.md) builds a blog from a folder of
Markdown posts, with an index, a feed and the same shell as JAAD. A site can
have both, the docs and the blog sharing their options.

```bash
npm create @jaamd@latest -- --template blog
```

## Which one

Start with JAAMD when you have an Astro site, or a React project, and want its
Markdown to do more. Start with JAAD when what you need is documentation, and
with JAAB for a blog: each brings JAAMD with it.
