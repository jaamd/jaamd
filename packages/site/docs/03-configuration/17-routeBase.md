---
description: The path the docs and the blog are served at.
---

# `routeBase`

Where the docs or the blog are, inside the site: their pages, and the files
beside them.

| Option           | Type     | Default |
| ---------------- | -------- | ------- |
| `docs.routeBase` | `string` | `'/'`   |
| `blog.routeBase` | `string` | `'/'`   |

## Use cases

### Docs at `/`, the blog at `/blog`

```ts
docs: {},
blog: { routeBase: '/blog' },
```

The index is at `/blog/`, a post at `/blog/introducing-jaab/` and the feed at
`/blog/rss.xml`. The two cannot be at the same address.

### A home page of your own

```ts
docs: { routeBase: '/docs' },
```

The site's own `src/pages/index.astro` keeps the root. The `site` template of
`npm create @jaamd` sets it up that way.

## Limits

- A page of yours on the address of a ready-made one, as
  `src/pages/docs/[...slug].astro` with the docs at `/docs`, stops the build. To
  write all the pages of a part, see [`pages`](18-pages.md). Over docs at the
  root, an `index` page only warns, and takes the root.
- A page of the docs inside the blog's address, or a post inside the docs',
  stops the build.
