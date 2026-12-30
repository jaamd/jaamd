---
description: Where the docs and the blog are read from and served, and what their pages and their files have.
---

# Docs and blog

The options of `docs` and of `blog`: both have those down to
[`llms`](#llms), each with a value of its own. `docs` also has
[`sections`](08-sections.md), and both an [`author`](02-site.md#a-default-author).
Every type and default is in [Options](01-options.md).

## `dir`

The directory of the Markdown files, from the root of the project. Unset, it is
`docs/` and `blog/`:

```ts
docs: { dir: './content' },
blog: { dir: './posts' },
```

## `routeBase`

Where the docs or the blog are served: their pages, and the files beside them.
Both are at `/` unless told otherwise, and need an address each:

```ts
docs: {},
blog: { routeBase: '/blog' },
```

The index of the blog is then at `/blog/`, a post at `/blog/introducing-jaab/` and
the feed at `/blog/rss.xml`.

With the docs at `/docs`, the root is free for a home page of the project's own,
`src/pages/index.astro`. The `site` template of `npm create @jaamd` starts from
there.

Two pages at one address stop the build, as a post and a page of the docs, or a
page of `src/pages/` over a ready-made one.

## `pages`

With `false`, every page of the docs or of the blog is the project's to write:

```ts
docs: { routeBase: '/docs' },
blog: { routeBase: '/blog', pages: false },
```

It is all the pages of a part or none. The feed, the Markdown of each page,
`llms.txt`, the aliases and the sitemap are written all the same. See
[Pages of your own](../02-guides/05-own-pages.md).

## `locales`

The language directories, when [detection](../02-guides/01-languages.md#detection)
guesses wrong. A list publishes those languages alone, leaving out, for instance,
a translation still under way in `fr/`:

```ts
docs: { locales: ['en', 'it'] },
```

`false` turns detection off, for chapters or folders of posts that are named like
languages, as `it/` and `ar/`:

```ts
blog: { locales: false },
```

## `readingTime`

The minutes it takes to read a page of the docs, above its title, or a post,
beside its date, at 200 words a minute. Posts have it unless told otherwise, the
docs do not:

```ts
docs: { readingTime: true },
blog: { readingTime: false },
```

[Pages of your own](../02-guides/05-own-pages.md) get the minutes either way.

## `editLink`

The link to edit a page's file, under its table of contents, or after the text on
narrow screens; `false` removes it.

Unset, it comes from the git remote and the branch checked out, for GitHub,
GitLab, Gitea, Forgejo, Codeberg and Bitbucket. A self-hosted forge counts when
its host has the forge's name in it, as `gitlab.example.dev`. In CI, where the
checkout is often detached, the branch is the one GitHub Actions, GitLab CI,
Cloudflare Pages, Cloudflare Workers Builds, Vercel or Netlify names. When the
remote or the branch cannot be found, there is no link.

For another forge, or another branch, give the URL that edits a file. `:path` is
replaced with the file's path inside [`dir`](#dir), or added at the end when the
URL has none:

```ts
docs: { editLink: 'https://git.example.dev/me/repo/edit/main/docs/:path' },
```

With [sections](08-sections.md), the URL serves all of them, and `:path` is the
file's path inside its section's directory.

## `llms`

`llms.txt` and `llms-full.txt`, and the link in each page's head to its Markdown:
see [LLMs and agents](../02-guides/06-llms.md). `false` leaves the docs, or the
blog, out of them:

```ts
blog: { llms: false },
```

The Markdown of each post is then left out too; that of each page of the docs
stays, for the "Copy page" button.

## `collapsibleSidebar`

For the docs. Folds the top level of the sidebar, which is its
[sections](08-sections.md) when there are some and its chapters otherwise:

```ts
docs: { collapsibleSidebar: true },
```

The group of the current page is open, and the others open with a click on their
title. Groups the reader opens stay open from page to page, until the tab is
closed. It works without JavaScript, in the mobile menu too.

## `perPage`

For the blog. The posts on each page of the index, 10 unless told otherwise; the
older ones follow at `/page/2/` and on:

```ts
blog: { perPage: 25 },
```

## `feed`

For the blog. `rss.xml` has the last 20 posts in full; an object sets how many,
and `false` leaves the feed out, with the links to it:

```ts
blog: { feed: { limit: 50 } },
```

It needs Astro's [`site`](../01-getting-started/05-deployment.md). See
[Feed and metadata](../02-guides/03-feed.md).
