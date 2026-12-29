# Repository guide

The blog here is built with [@jaamd/site](https://docs.jaamd.org/site), an Astro
integration that turns the `blog/` folder into a site. There are no page
components to write: a markdown file in `blog/` is a post.

## Development

Start the dev server in background mode:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.
Build the site with `astro build`.

## Layout

| Path                    | What it is                                      |
| ----------------------- | ----------------------------------------------- |
| `blog/`                 | The posts, and `index.md` above their list      |
| `astro.config.mjs`      | Every option of the site, and Astro's own       |
| `src/content.config.ts` | Declares the content; leave it alone            |
| `src/jaamd.css`         | Colours, fonts and widths (create it if absent) |

The stylesheet is precompiled: it does not bring Tailwind into this project.

`src/pages/` is for pages of your own, which keep their own layout.

## Writing posts

- `npx jaab new "Title of the post"` writes `blog/title-of-the-post.md`, dated
  today. `--dir` makes a directory with an `index.md`, for images beside it.
- The file name is the address: `hello-world.md` is `/hello-world/`. A date in
  front, as in `2026-11-22-hello-world.md`, is left out of it.
- A post is published when it is in `blog/`: there are no drafts. Keep a post
  elsewhere until it is ready.
- Link to another post by its file: `[the first post](hello-world.md)`. It
  becomes the post's address; a link to a missing file stops the build.
- `blog/index.md` is the text above the list: its title heads the index.

`date` is the only field a post needs:

```markdown
---
title: Images & Videos # otherwise the first # heading
date: 2026-11-22 # orders the posts; a day, or a time with its offset
description: Add accessible images. # in the index, the feed and the metadata
tags: [markdown, media] # metadata and the feed only, never shown
authors: [ada] # keys of the site's authors, or names
aliases: [/2026/11/media/] # old addresses, redirected here
lastUpdated: 2026-11-30 # shown as "Updated" at the end
ogImage: /og/media.png # social image for this post
---
```

## The feed

`/rss.xml` carries the newest posts in full, and needs absolute URLs: until
Astro's `site` is set in `astro.config.mjs`, such as `site: "https://example.com"`
beside `integrations`, the build warns and writes no feed.

## Changing the site

Title, logo, navigation, social links, footer and theme are options of `site()`
in `astro.config.mjs`. Colours, fonts and layout widths are CSS custom properties
in `src/jaamd.css`. The structure of the ready-made pages is fixed: when it has to
change, set `pages: false` under `blog` and write the pages with the
functions of the package.

## Documentation

The documentation of the package is installed with it, in
`node_modules/@jaamd/site/docs/`. Read the guide for a task before working on it:

- Posts, their frontmatter, and those of another blog: `node_modules/@jaamd/site/docs/01-getting-started/03-posts.md`
- Markdown syntax: https://docs.jaamd.org/jaamd/getting-started/markdown.md
- Languages: `node_modules/@jaamd/site/docs/02-guides/01-languages.md`
- Feed and metadata: `node_modules/@jaamd/site/docs/02-guides/03-feed.md`
- Options, one page each: `node_modules/@jaamd/site/docs/03-configuration/01-options.md`
- Colours, fonts and widths: `node_modules/@jaamd/site/docs/02-guides/04-styles.md`
- Themes: `node_modules/@jaamd/site/docs/03-configuration/13-theme.md`
- Pages of your own, in your layout: `node_modules/@jaamd/site/docs/02-guides/05-own-pages.md`
- Adding a blog, or docs, to the site: `node_modules/@jaamd/site/docs/01-getting-started/01-installation.md`
- Deployment: `node_modules/@jaamd/site/docs/01-getting-started/05-deployment.md`

The same pages are published at https://docs.jaamd.org/site.
