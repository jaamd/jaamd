---
title: 'JAAMD 1.2: a blog, and one command to start'
date: 2026-11-28
description: JAAB turns a folder of Markdown into a blog, and npm create @jaamd sets up docs, a blog or both.
---

JAAMD 1.2 brings two new packages: [JAAB](https://docs.jaamd.org/jaab), a blog
from a folder of Markdown, and `npm create @jaamd`, which starts a site with
docs, a blog or both. This blog is built with the first one.

## JAAB

**Just Another Astro Blog** does for posts what JAAD does for pages. A post is
a Markdown file in `blog/` with a `date` in its frontmatter, and it is
published when it is there: no drafts to hide, no dates to wait for. See
[Posts](https://docs.jaamd.org/jaab/getting-started/posts) for the fields a
post can set.

```ts
import jaab from '@jaamd/jaab'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [jaab({ title: 'My blog' })],
})
```

From the folder, JAAB writes the index, ten posts to a page, with the date,
the title and the description of each:

![The index of a JAAB blog, in the Catppuccin theme](./jaab-index-catppuccin.png)

Each post has its reading time and authors above the title, and its table of
contents beside it. Every JAAMD theme works, light and dark:

![A JAAB post in Catppuccin Mocha, with a table, an alert and code](./jaab-post-catppuccin-dark.png)

The blog also gets an RSS feed with the newest posts in full, and the Markdown
and `llms.txt` files for language models: see
[Feed and metadata](https://docs.jaamd.org/jaab/guides/feed).

It shares JAAD's shell: the same header, footer, themes and type, so a site
with docs and a blog looks like one site. A site that already has a look of its
own keeps it: the [`layout`](https://docs.jaamd.org/jaab/guides/layout) option
hands every page of the blog to a component of the site's. This page is drawn
by the layout of jaamd.org.

## One command to start

```sh
npm create @jaamd
```

It asks what to create and where:

| Template    | What you get                    |
| ----------- | ------------------------------- |
| `docs`      | docs at `/`                     |
| `site`      | a landing page, docs at `/docs` |
| `blog`      | a blog at `/`                   |
| `docs-blog` | docs at `/`, a blog at `/blog`  |

Each project comes with an `AGENTS.md` that points coding agents at the guides
they need. `npm create @jaamd/jaad` still works, for the scripts that run it,
until 2.0. See the installation of
[JAAD](https://docs.jaamd.org/jaad/getting-started/installation) and of
[JAAB](https://docs.jaamd.org/jaab/getting-started/installation).

## In JAAD

![A JAAD page in the Gruvbox theme, with its author and reading time](./jaad-docs-gruvbox.png)

- **Authors**: `authors` in the frontmatter names who wrote a page, from the
  [`authors`](https://docs.jaamd.org/jaad/configuration/authors) of the config,
  by name, or with a link. See
  [Frontmatter](https://docs.jaamd.org/jaad/getting-started/frontmatter#authors).
- **Reading time**:
  [`readingTime: true`](https://docs.jaamd.org/jaad/configuration/readingtime)
  shows the minutes above the title.
- **Language models**: the build also writes `llms-full.txt`, and each page's
  Markdown is written to be read on its own. See
  [LLMs and agents](https://docs.jaamd.org/jaad/guides/llms).
- **Drafts are gone**: a page in the docs is published. Keep one that is not
  ready on a branch.

The shell's classes are now `site-*`, with the `jaad-*` ones beside them until
2.0. The [upgrading guide](https://docs.jaamd.org/jaad/upgrading) lists every
change from 1.1.

## Read more

- [JAAB](https://docs.jaamd.org/jaab)
- [JAAD](https://docs.jaamd.org/jaad)
- [Themes](https://docs.jaamd.org/jaad/guides/themes)
