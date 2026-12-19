---
description: Put the blog inside a site that already has a look of its own.
---

# Layout

A site with its own header, footer and style can keep them for the blog. Point
`layout` at a component of the site's:

```ts
jaab({
    title: 'My site',
    theme: { light: 'rose-pine-dawn', dark: 'rose-pine' },
    routeBase: '/blog',
    layout: './src/layouts/Blog.astro',
})
```

The path is relative to the project root; a file that is not there stops the
build. JAAB still writes every page of the blog, and each one renders in the
layout: the index, its later pages, and each post.

## What the layout gets

The layout owns the whole document, `<html>` included. Its slot holds the
rendered Markdown: on a post, the post; on the first page of the index,
`blog/index.md`; on the later pages, nothing. The props carry the rest, and
`kind` tells an index from a post:

| Prop                     | On    | What it is                                                        |
| ------------------------ | ----- | ----------------------------------------------------------------- |
| `kind`                   | both  | `'index'` or `'post'`                                             |
| `title`, `description`   | both  | the page's own, without the site's title                          |
| `meta`                   | both  | the page's metadata, for `BlogMeta`                               |
| `locale`                 | both  | the code of the page's language                                   |
| `alternates`             | both  | the page in each language, for a switcher; empty if not localised |
| `indexHref`, `feedHref`  | both  | the index, and `rss.xml` (`null` without a feed)                  |
| `posts`                  | index | the posts on this page, newest first                              |
| `page`, `pages`          | index | this page and the count, from 1                                   |
| `newerHref`, `olderHref` | index | the pages either side, or `null`                                  |
| `heading`                | index | `blog/index.md`'s title, else "Blog" in the site's language       |
| `ownHeading`             | both  | whether the slot opens with its own title                         |
| `post`                   | post  | the post                                                          |
| `headings`               | post  | its headings, for a table of contents                             |

Each post, in `posts` or as `post`, has `slug`, `title`, `description`,
`href`, `day` (as written, `2026-11-22`) and `date`, `updatedDay` and `updated`,
`readingTime` in minutes, `authors` (each a `name` and a `url` or null), `tags`,
`keywords`, `markdownHref`, `editHref`, and its `older` and `newer` posts. In a
blog of several [languages](01-languages.md), `locale` is its language, `path`
its URL below the blog with the language's prefix, and `translationKey`
what pairs it with its translations. The types are `BlogLayoutProps` and `BlogPost`, from `@jaamd/jaab/layout`.

Each entry of `alternates` has the language as `locale` (`code`, `tag`, `name`
and `flag`), its `href`, and `translated`, false when the page has no
counterpart there and `href` is that language's index.

This layout sits inside the site's own `Layout.astro`, which gives its
metadata a `head` slot:

```astro
---
import BlogMeta from '@jaamd/jaab/components/BlogMeta.astro'
import type { BlogLayoutProps } from '@jaamd/jaab/layout'
import Layout from './Layout.astro'

const props = Astro.props as BlogLayoutProps
---

<Layout>
    <Fragment slot="head">
        <title>{props.meta.head.title}</title>
        <BlogMeta {...props.meta} />
    </Fragment>

    {props.kind === 'index' ? (
        <section>
            <div class="jaamd-content">
                <slot />
            </div>
            <ol>
                {props.posts.map((post) => (
                    <li>
                        <time datetime={post.day}>{post.day}</time>
                        <a href={post.href}>{post.title}</a>
                    </li>
                ))}
            </ol>
            {props.olderHref && <a href={props.olderHref}>Older posts</a>}
        </section>
    ) : (
        <article class="jaamd-content">
            <p>
                {props.post.day} · {props.post.readingTime} min
            </p>
            {!props.ownHeading && <h1>{props.post.title}</h1>}
            <slot />
        </article>
    )}
</Layout>
```

In `Layout.astro`, a slot with fallback content keeps the site's own metadata on
every other page:

```astro
<head>
    <slot name="head">
        <title>My site</title>
        <meta name="description" content="…" />
    </slot>
</head>
```

`BlogMeta` writes what search engines, social previews and feed readers look
for: the description, the canonical URL, Open Graph and Twitter, the article's
dates and tags, its `BlogPosting` data, and the links to the feed and to the
post's Markdown. The `<title>` stays the layout's: `props.meta.head.title` holds
the whole one.

A page of the site's own that is no part of the blog gets the same metadata
from `SiteMeta`, given its title and description:

```astro
---
import SiteMeta from '@jaamd/jaab/components/SiteMeta.astro'
---

<head>
    <title>About | My site</title>
    <SiteMeta head={{ title: 'About | My site', description: 'Who we are.' }} />
</head>
```

`head` takes an `image`, with its `imageSize` when it is known, and
`noindex: true` keeps a page such as a 404 out of search results.

## The Markdown

JAAMD styles the Markdown inside an element with the class `jaamd-content`: put
the slot in one, as the example does. Its fonts come from `--jaamd-font-sans`
and `--jaamd-font-mono`; set them to the site's own in its stylesheet:

```css
:root {
    --jaamd-font-sans: 'Poppins', sans-serif;
    --jaamd-font-mono: 'JetBrains Mono', monospace;
}
```

## What stays JAAB's

The feed, each post's Markdown, `llms.txt`, the aliases, the sitemap and the
checks on the posts are the same as with JAAB's own layout. The Markdown keeps
JAAMD's styles in the site's `theme`.

What the layout replaces is the shell: its header, footer, styles and fonts are
not loaded, and JAAB serves no 404 of its own, leaving it to the site's. Beside
JAAD, whose pages use the shell, its fonts stay in the build.

The index is JAAB's: a page of the project's own at the blog's URL stops the
build. Elsewhere, `getPosts()` lists the posts, newest first, for a page such as
the home's latest posts; in a blog of several languages, those of the default
one, and `getPosts('it')` another's:

```astro
---
import { getPosts } from '@jaamd/jaab/posts'

const latest = (await getPosts()).slice(0, 3)
---
```

## JAAMD

JAAB sets up JAAMD for the Markdown: a site that adds `jaamd()` itself would load
its styles and scripts twice, so the build stops. Remove it from
`astro.config`, and give its theme to JAAB as `theme`.
