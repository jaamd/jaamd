---
description: Every option of @jaamd/site, with its type and default.
---

# Options

Every option is given to `site()`, in the Astro configuration. `title` is
required, with one of `docs` and `blog`:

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

The public URL, the path the site is served below, the fonts and the other
integrations are Astro's own options, beside `integrations`: see
[Deployment](../01-getting-started/05-deployment.md) for `site` and `base`, and
[Styles](../02-guides/04-styles.md#fonts) for `fonts`.

## The site

| Option                                             | Type               | Default         | What it does                          |
| -------------------------------------------------- | ------------------ | --------------- | ------------------------------------- |
| [`title`](02-site.md#title)                        | `string`           | required        | The site name                         |
| [`description`](02-site.md#description)            | `string`           | `package.json`  | The site description                  |
| [`lang`](02-site.md#lang)                          | `string`           | `'en'`          | The language, the default one if many |
| [`authors`](02-site.md#authors)                    | `object`           | `{}`            | The people who write the site         |
| [`head`](02-site.md#head)                          | `object[]`         | `[]`            | Extra tags in `<head>`                |
| [`logo`](03-header-and-footer.md#logo)             | `string`           | none            | An image in place of the site name    |
| [`homeLink`](03-header-and-footer.md#homelink)     | `string`           | `'/'`           | Where the site name leads             |
| [`nav`](03-header-and-footer.md#nav)               | `object[]`         | `[]`            | Text links in the header              |
| [`social`](03-header-and-footer.md#social)         | `object`           | from git        | Icon links in the header              |
| [`footer`](03-header-and-footer.md#footer)         | `string \| false`  | credit, `:feed` | The footer                            |
| [`ogImage`](04-ogImage.md)                         | `string \| false`  | detected        | The social image                      |
| [`ogImageRenderer`](04-ogImage.md#ogimagerenderer) | `string`           | none            | A card drawn for each page            |
| [`theme`](05-theme.md#theme)                       | `string \| object` | `'default'`     | The colours of the interface and code |
| [`appearance`](05-theme.md#appearance)             | `string`           | `'auto'`        | Light, dark, or the reader's choice   |
| [`ui`](06-ui.md)                                   | `object`           | `{}`            | The interface strings, per language   |
| `docs`                                             | `object`           | none            | The documentation, below              |
| `blog`                                             | `object`           | none            | The blog, below                       |

## `docs`

`docs: {}` takes every default; without `docs`, the site has no documentation.

| Option                                                         | Type                | Default    | What it does                         |
| -------------------------------------------------------------- | ------------------- | ---------- | ------------------------------------ |
| [`dir`](07-docs-and-blog.md#dir)                               | `string`            | `'./docs'` | The directory of the pages           |
| [`routeBase`](07-docs-and-blog.md#routebase)                   | `string`            | `'/'`      | Where the docs are served            |
| [`pages`](07-docs-and-blog.md#pages)                           | `boolean`           | `true`     | The ready-made pages                 |
| [`locales`](07-docs-and-blog.md#locales)                       | `string[] \| false` | detected   | The language directories             |
| [`author`](02-site.md#a-default-author)                        | `string`            | none       | The author of a page that names none |
| [`readingTime`](07-docs-and-blog.md#readingtime)               | `boolean`           | `false`    | The minutes to read a page           |
| [`editLink`](07-docs-and-blog.md#editlink)                     | `boolean \| string` | `true`     | The "Edit this page" link            |
| [`llms`](07-docs-and-blog.md#llms)                             | `boolean`           | `true`     | Files for language models            |
| [`collapsibleSidebar`](07-docs-and-blog.md#collapsiblesidebar) | `boolean`           | `false`    | Folds the sidebar's top level        |
| [`sections`](08-sections.md)                                   | `object`            | none       | One directory per part of the docs   |

## `blog`

`blog: {}` takes every default; without `blog`, the site has no blog.

| Option                                           | Type                | Default    | What it does                         |
| ------------------------------------------------ | ------------------- | ---------- | ------------------------------------ |
| [`dir`](07-docs-and-blog.md#dir)                 | `string`            | `'./blog'` | The directory of the posts           |
| [`routeBase`](07-docs-and-blog.md#routebase)     | `string`            | `'/'`      | Where the blog is served             |
| [`pages`](07-docs-and-blog.md#pages)             | `boolean`           | `true`     | The ready-made pages                 |
| [`locales`](07-docs-and-blog.md#locales)         | `string[] \| false` | detected   | The language directories             |
| [`author`](02-site.md#a-default-author)          | `string`            | none       | The author of a post that names none |
| [`readingTime`](07-docs-and-blog.md#readingtime) | `boolean`           | `true`     | The minutes to read a post           |
| [`editLink`](07-docs-and-blog.md#editlink)       | `boolean \| string` | `true`     | The link to edit a post              |
| [`llms`](07-docs-and-blog.md#llms)               | `boolean`           | `true`     | Files for language models            |
| [`perPage`](07-docs-and-blog.md#perpage)         | `number`            | `10`       | Posts on each page of the index      |
| [`feed`](07-docs-and-blog.md#feed)               | `boolean \| object` | `true`     | The RSS feed                         |

## Found in the project

Some values need no option, and are read from the project:

| Value                        | Read from                                         |
| ---------------------------- | ------------------------------------------------- |
| Repository and edit links    | the git remote and the branch                     |
| Description, when not set    | `package.json`                                    |
| Favicon                      | `public/favicon.svg`, `.ico` or `.png`            |
| Social image, when not set   | `public/og-image.png`, `.jpg`, `.jpeg` or `.webp` |
| Styles of your own           | `src/jaamd.css`                                   |
| Languages                    | the directory names under `docs/` and `blog/`     |
| Trailing slash of page links | Astro's `trailingSlash` and `build.format`        |

## Errors

An option that does not exist, or has a value of the wrong kind, stops the build,
and the error says which one and where:

```
jaamd: invalid configuration
✖ Unrecognized key: "routebase"
  → at docs
```

A link in `nav`, `social` or `homeLink` is a path or an `http(s)`, `mailto` or
`tel` URL.
