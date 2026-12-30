---
description: Write the pages of the docs or of the blog yourself, with functions for their content.
keywords: [layout, custom, getPosts, getPost, getDoc, getDocs, Meta]
---

# Pages of your own

The ready-made pages have a fixed structure: their colours, fonts and widths
are [yours to set](04-styles.md), their layout is not. For any other structure,
write the pages. You call a function for the content and keep the whole
document, `<html>` included.

Turn the ready-made pages off for the part you write, with
[`pages`](../03-configuration/07-docs-and-blog.md#pages):

```js
site({
    title: 'My site',
    theme: 'rose-pine',
    docs: { routeBase: '/docs' },
    blog: { routeBase: '/blog', pages: false },
})
```

Everything that is not a page is still there: the feed, the search index,
`llms.txt`, the Markdown of each page, the social cards, the aliases, the
sitemap and the checks on the files.

## A blog

Two files make a blog, below its `routeBase`. They serve every language, when
there are more than one.

The posts:

```astro
---
// src/pages/blog/[...slug].astro
import { getPost, postPaths } from '@jaamd/site/blog'
import Layout from '../../layouts/Layout.astro'

export const getStaticPaths = postPaths

const { post, Content, ownHeading, meta } = await getPost(Astro.props.post)
---

<Layout meta={meta}>
    <p>
        <time datetime={post.date.toISOString()}>
            {post.date.toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' })}
        </time>
        · {post.readingTime} min
    </p>
    {!ownHeading && <h1>{post.title}</h1>}
    <article class="jaamd-content">
        <Content />
    </article>
    {post.older && <a href={post.older.href}>{post.older.title}</a>}
</Layout>
```

A date in the frontmatter is that day's midnight in UTC: format it in UTC, or a
build west of Greenwich writes the day before.

The index, and its later pages at `/blog/page/2/` and on:

```astro
---
// src/pages/blog/[...index].astro
import { getBlogIndex, indexPagePaths } from '@jaamd/site/blog'
import Layout from '../../layouts/Layout.astro'

export const getStaticPaths = indexPagePaths

const { posts, heading, ownHeading, Content, newerHref, olderHref, meta } = await getBlogIndex(Astro.props)
---

<Layout meta={meta}>
    {!ownHeading && <h1>{heading}</h1>}
    {Content && <Content />}
    <ol>
        {posts.map((post) => (
            <li>
                <a href={post.href}>{post.title}</a>
            </li>
        ))}
    </ol>
    {newerHref && <a href={newerHref}>Newer posts</a>}
    {olderHref && <a href={olderHref}>Older posts</a>}
</Layout>
```

## Docs

One file makes the docs:

```astro
---
// src/pages/docs/[...slug].astro
import { docPaths, getDoc } from '@jaamd/site/docs'
import Layout from '../../layouts/Layout.astro'

export const getStaticPaths = docPaths

const { page, Content, ownHeading, navigation, previous, next, meta } = await getDoc(Astro.props.page)
---

<Layout meta={meta}>
    <nav>
        {navigation.map((group) => {
            if (group.type === 'page') {
                return <a href={group.item.href}>{group.item.title}</a>
            }
            if (group.type === 'chapter') {
                return group.items.map((item) => (
                    <a href={item.href} aria-current={item.isActive ? 'page' : undefined}>
                        {item.title}
                    </a>
                ))
            }
        })}
    </nav>

    {!ownHeading && <h1>{page.title}</h1>}
    <article class="jaamd-content">
        <Content />
    </article>

    {previous && <a href={previous.href}>{previous.label}</a>}
    {next && <a href={next.href}>{next.label}</a>}
</Layout>
```

The search index is written, at `search-index.json`; the search itself belongs
to the ready-made pages.

## The head

`meta` holds what search engines, social previews, feed readers and agents look
for in a page. `Meta` writes it, and nothing else; the `<title>` stays yours:

```astro
---
// src/layouts/Layout.astro
import type { PageMeta } from '@jaamd/site/blog'
import Meta from '@jaamd/site/Meta.astro'

interface Props {
    meta: PageMeta
}

const { meta } = Astro.props
---

<!doctype html>
<html lang={meta.language}>
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width" />
        <title>{meta.title}</title>
        <Meta {...meta} />
    </head>
    <body>
        <slot />
    </body>
</html>
```

A page that is neither a post nor a page of the docs, such as the home page,
gives its own title and description:

```astro
<Meta title="About | My site" description="Who we are." />
```

`Meta` also takes an `image`, with its `imageSize` when it is known, and
`noindex`, which keeps a page such as a 404 out of search results.

## The functions

From `@jaamd/site/blog`:

| Function                         | Gives                                                      |
| -------------------------------- | ---------------------------------------------------------- |
| `getPosts(locale?)`              | the posts, newest first                                    |
| `getPost(post)`                  | a post's page: `Content`, `headings`, `alternates`, `meta` |
| `getBlogIndex({ page, locale })` | a page of the index: `posts`, `page`, `pages`, `heading`   |
| `postPaths()`                    | the paths of the posts, for `getStaticPaths`               |
| `indexPagePaths()`               | the paths of the pages of the index, for `getStaticPaths`  |

From `@jaamd/site/docs`:

| Function           | Gives                                                                   |
| ------------------ | ----------------------------------------------------------------------- |
| `getDocs(locale?)` | every page, in reading order, and the `navigation`                      |
| `getDoc(page)`     | a page: `Content`, `headings`, `navigation`, `previous`, `next`, `meta` |
| `docPaths()`       | the paths of the pages, for `getStaticPaths`                            |

Without a `locale` they answer for the default language. Each function and field
is described in its type, which an editor shows as you write.

- **A page**, of the docs or of the blog, has `title`, `description`, `href`,
  `locale`, `authors`, `readingTime` in minutes, `markdownHref`, `editHref` and
  `entry`, the file as Astro's collection holds it: a field of the frontmatter is
  in `entry.data`.
- **A post** also has its `date`, when it was `updated`, its `tags`, and its
  `older` and `newer` posts.
- **A page of the docs** also has its `label` in the navigation, its
  `breadcrumbs`, its `section` and `chapter`, and its `index` in reading order.
- **`headings`** are the h2 and h3, each a `slug`, a `text` and a `depth`, for a
  table of contents.
- **`alternates`** is the page in each language, for a switcher: the language as
  `locale`, the `href`, and `translated`, false when the page has no counterpart
  there and `href` is that language's opening page. It is empty in one language.
- **`navigation`** is a list of groups, each a `page` with its `item`, a
  `chapter` with a `label` and its `items` or, with
  [sections](../03-configuration/08-sections.md), a `section` with a `label` and
  its `entries`, pages and chapters as well.

### On any page

The functions work beside the ready-made pages too. A home page with the latest
posts:

```astro
---
// src/pages/index.astro
import { getPosts } from '@jaamd/site/blog'

const latest = (await getPosts()).slice(0, 3)
---

<ul>
    {latest.map((post) => (
        <li>
            <a href={post.href}>{post.title}</a>
        </li>
    ))}
</ul>
```

A page for each tag is a `getStaticPaths` of yours over `getPosts()`.

## The Markdown

JAAMD styles what is inside an element with the class `jaamd-content`, in the
site's [`theme`](../03-configuration/05-theme.md). Its fonts come from two
variables, to set in a stylesheet of yours:

```css
:root {
    --jaamd-font-sans: 'Poppins', sans-serif;
    --jaamd-font-mono: 'JetBrains Mono', monospace;
}
```

The other [variables](../../../astro/docs/03-styling/01-variables.md) are JAAMD's.
When neither the docs nor the blog has ready-made pages, their stylesheet, their
fonts and their 404 page stay out of the build: write a `src/pages/404.astro`.

## Light and dark

The ready-made pages and the Markdown are dark when `<html>` has the class
`dark`. Pages of yours keep in step with the reader's choice by reading the same
value, `localStorage['theme']`: `'dark'`, `'light'`, or none to follow the
system. Apply it in the `<head>`, before anything paints:

```astro
<script is:inline>
    ;(function () {
        function applyTheme() {
            var theme = null
            try {
                theme = localStorage.getItem('theme')
            } catch (e) {
                // The browser blocks the site's storage: the system's choice applies.
            }
            var dark = theme === 'dark' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches)
            document.documentElement.classList.toggle('dark', dark)
        }
        applyTheme()
        // Back shows a page as it was left, before a choice made since.
        addEventListener('pageshow', applyTheme)
    })()
</script>
```

Write `'dark'` or `'light'` to that key from a switcher of yours.

## Beside the ready-made pages

Files in `src/pages/` that are not on an address of the docs or of the blog are
regular Astro pages, with their own layout and styles. The `site` template of
`npm create @jaamd` starts from there: a landing page at `/`, in a layout of its
own, and ready-made docs at `/docs`.

A page of yours at the address of a ready-made one stops the build.
