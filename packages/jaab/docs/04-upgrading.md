---
description: How to upgrade JAAB, and the changes that need action, by the version you upgrade from.
---

# Upgrading

JAAB is released with JAAD and the other JAAMD packages, on one version. Upgrade
it, and JAAD beside it on a site with both:

:::code-tabs

```bash npm
npm install @jaamd/jaab@latest
```

```bash pnpm
pnpm add @jaamd/jaab@latest
```

```bash yarn
yarn add @jaamd/jaab@latest
```

```bash bun
bun add @jaamd/jaab@latest
```

:::

Then run a build and read below the changes since the version you upgrade from.

## From 1.2

### Language directories

Directories named after languages under `blog/` now make one blog per
[language](02-guides/04-languages.md). A blog in one language is affected only
when its posts sit in such directories: two of them, as `it/` and `id/`, or one
that [`lang`](../../jaad/docs/03-configuration/04-lang.md) names, as `en/` on an
English blog. Its posts then move to each language's addresses, or the build
stops with `jaab: mixed blog tree`.

Keep them directories of posts with
[`locales`](03-configuration/11-locales.md):

```ts
locales: false,
```

### A layout of your own

A [layout](02-guides/03-layout.md) gets the page's `locale` and its
`alternates` in each language, for a switcher; `getPosts()` takes a language,
`getPosts('it')`. A blog without language directories has the site's `lang`
and no alternates, so a layout written for 1.2 needs no change.
