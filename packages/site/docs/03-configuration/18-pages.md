---
description: Leave out the ready-made pages of the docs or of the blog, and write yours.
---

# `pages`

Whether the docs, or the blog, have their ready-made pages. With `false`, every
page of that part is the project's to write.

| Option       | Type      | Default |
| ------------ | --------- | ------- |
| `docs.pages` | `boolean` | `true`  |
| `blog.pages` | `boolean` | `true`  |

## Use cases

### A blog inside a site with a look of its own

```ts
blog: { routeBase: '/blog', pages: false },
```

Write `src/pages/blog/[...index].astro` and `src/pages/blog/[...slug].astro` with
the functions of `@jaamd/site/blog`: see
[Pages of your own](../02-guides/05-own-pages.md). The feed, the Markdown of each
post, `llms.txt`, the aliases and the sitemap are written all the same.

### Ready-made docs beside it

The two parts choose separately:

```ts
docs: { routeBase: '/docs' },
blog: { routeBase: '/blog', pages: false },
```

## Limits

It is all of a part's pages or none. The build warns when `pages` is `false` and
the project has no page at that address.
