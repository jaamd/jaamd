---
title: 'JAAMD 3.0: write your own pages'
date: 2026-12-30
description: Docs and blog are one package with one configuration, and a site that wants another structure writes its pages with functions, not overrides.
---

JAAMD 3.0 takes more away than it adds. JAAD and JAAB, the docs and the blog
built on JAAMD, are now the two parts of one package,
[`@jaamd/site`](https://docs.jaamd.org/site), and their names go. The Markdown
of `@jaamd/astro` and `@jaamd/react` is written as before.

## One package, one configuration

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

A site has docs when `docs` is there, and a blog when `blog` is. The files of
configuration they had of their own are gone, and so are the options that only
repeated Astro's. `npm create @jaamd@latest` still sets up either, or both.

## Pages of your own

Until now, a site that wanted another structure replaced a component of JAAD or
gave JAAB a layout. Either way you had to learn how the package builds its
pages, and to follow it when that changed.

Now there are two ways, and nothing in between. The ready-made pages take your
colours, fonts and widths, and keep their structure. With `pages: false` there
are none, and you write yours as any other page of Astro:

```astro
---
// src/pages/blog/[...slug].astro
import { getPost, postPaths } from '@jaamd/site/blog'
import Layout from '../../layouts/Layout.astro'

export const getStaticPaths = postPaths

const { post, Content, ownHeading, meta } = await getPost(Astro.props.post)
---

<Layout meta={meta}>
    {!ownHeading && <h1>{post.title}</h1>}
    <article class="jaamd-content">
        <Content />
    </article>
    {post.older && <a href={post.older.href}>{post.older.title}</a>}
</Layout>
```

The functions give the content: the posts and their order, the pages of the docs
and their navigation, the metadata for the `<head>`. The feed, the search index,
`llms.txt`, the social cards and the redirects are written all the same. This
blog is made that way, with two pages and a layout.

[Pages of your own](https://docs.jaamd.org/site/guides/own-pages) has the rest,
for the docs too.

## Less to load, less to learn

The ready-made pages are plain CSS, without Tailwind, and move from one to the
next as the browser does, without a script for it. Their
[options](https://docs.jaamd.org/site/configuration/options) are listed on one
page, and the docs of JAAD and JAAB, which said many things twice, are one section.

## Upgrading

A site on `@jaamd/astro` alone rarely needs a change: the `defaultVariables`
option and `@jaamd/astro/frontmatter` are gone.

A site on `@jaamd/jaad` or `@jaamd/jaab` installs `@jaamd/site` and moves its
options to `astro.config.mjs`. If it replaced `DocsFrame` only to change the
footer, the [`footer`](https://docs.jaamd.org/site/configuration/header-and-footer#footer)
option does it, HTML included. The
[release notes](https://github.com/jaamd/jaamd/releases/tag/v3.0.0) list every
change and what takes its place. The two old packages stay on npm at 2.0.0, and
get no new versions.
