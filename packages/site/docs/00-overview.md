---
description: '@jaamd/site turns folders of Markdown files into documentation, a blog, or both.'
---

# Overview

`@jaamd/site` is an Astro integration that turns folders of Markdown files into
a site: documentation, a blog, or both. The docs are **JAAD**, Just Another
Astro Docs; the blog is **JAAB**, Just Another Astro Blog. One package and one
configuration hold them.

```js
// astro.config.mjs
import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [
        site({
            title: 'My Project',
            docs: { routeBase: '/docs' },
            blog: { routeBase: '/blog' },
        }),
    ],
})
```

A site has the parts its options name: leave out `blog` and there is no blog.

## Two ways to use it

- **Ready-made pages.** Write Markdown and set a few options: the pages, the
  header, the search and the themes are there. Their colours, fonts and widths
  are yours to set; their structure is not.
- **Pages of your own.** With [`pages:
  false`](03-configuration/07-docs-and-blog.md#pages), you write the pages, in
  your layout, and call a function for the content of each. The feed, the
  Markdown files, `llms.txt` and the metadata are still written for you. See
  [Pages of your own](02-guides/05-own-pages.md).

The docs and the blog choose separately: ready-made docs can sit beside a blog
in your own layout.

## The docs

The folder is the configuration: there is no sidebar to declare and no route
to write.

| In `docs/`                   | On the site                      |
| ---------------------------- | -------------------------------- |
| `01-introduction.md`         | `/`, the opening page            |
| `02-guides/`                 | Guides, a chapter of the sidebar |
| `02-guides/01-setup.md`      | `/guides/setup/`                 |
| `02-guides/02-deployment.md` | `/guides/deployment/`            |
| `03-reference.md`            | `/reference/`                    |

See [Docs pages](01-getting-started/02-pages.md) and
[Search](02-guides/02-search.md).

## The blog

A post is a file, and it is published when it is in the folder: there are no
drafts to hide and no dates to wait for.

| In `blog/`                       | On the site                           |
| -------------------------------- | ------------------------------------- |
| `index.md`                       | the text above the list of posts      |
| `2026-11-22-introducing-jaab.md` | `/introducing-jaab/`                  |
| `photos/index.md`                | `/photos/`, with its images beside it |
|                                  | `/page/2/`, the older posts           |
|                                  | `/rss.xml`, the newest posts in full  |

See [Posts](01-getting-started/03-posts.md) and
[Feed and metadata](02-guides/03-feed.md).

## Both

- **[Languages](02-guides/01-languages.md)**: one site per language directory,
  with a switcher and `hreflang`.
- **[Themes](03-configuration/05-theme.md)** for the interface and the code,
  light and dark.
- **Metadata** for search engines and social cards, and a sitemap.
- **[Files for language models and agents](02-guides/06-llms.md)**: `llms.txt`,
  `llms-full.txt` and every page as Markdown that reads on its own.

The Markdown is rendered with [JAAMD](../../astro/docs/00-overview.md), so its
syntax and enhancements come with it.

Start with [Installation](01-getting-started/01-installation.md). Every option
is in [Options](03-configuration/01-options.md).

A site on `@jaamd/jaad` or `@jaamd/jaab` moves to this package: the
[notes of 3.0.0](https://github.com/jaamd/jaamd/releases/tag/v3.0.0) say how.
