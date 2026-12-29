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

| Option                                                  | Type               | Default         | What it does                          |
| ------------------------------------------------------- | ------------------ | --------------- | ------------------------------------- |
| [`title`](02-title.md)                                  | `string`           | required        | The site name                         |
| [`description`](03-description.md)                      | `string`           | `package.json`  | The site description                  |
| [`lang`](04-lang.md)                                    | `string`           | `'en'`          | The language, the default one if many |
| [`logo`](05-logo.md)                                    | `string`           | none            | An image in place of the site name    |
| [`homeLink`](06-homeLink.md)                            | `string`           | `'/'`           | Where the site name leads             |
| [`nav`](07-nav.md)                                      | `object[]`         | `[]`            | Text links in the header              |
| [`social`](08-social.md)                                | `object`           | from git        | Icon links in the header              |
| [`footer`](09-footer.md)                                | `string \| false`  | credit, `:feed` | The footer                            |
| [`authors`](10-authors.md)                              | `object`           | `{}`            | The people who write the site         |
| [`head`](11-head.md)                                    | `object[]`         | `[]`            | Extra tags in `<head>`                |
| [`ogImage`](12-ogImage.md)                              | `string \| false`  | detected        | The social image                      |
| [`ogImageRenderer`](12-ogImage.md#a-card-for-each-page) | `string`           | none            | A card drawn for each page            |
| [`theme`](13-theme.md)                                  | `string \| object` | `'default'`     | The colours of the interface and code |
| [`appearance`](14-appearance.md)                        | `string`           | `'auto'`        | Light, dark, or the reader's choice   |
| [`ui`](15-ui.md)                                        | `object`           | `{}`            | The interface strings, per language   |
| `docs`                                                  | `object`           | none            | The documentation, below              |
| `blog`                                                  | `object`           | none            | The blog, below                       |

## `docs`

`docs: {}` takes every default; without `docs`, the site has no documentation.

| Option                                           | Type                | Default    | What it does                         |
| ------------------------------------------------ | ------------------- | ---------- | ------------------------------------ |
| [`dir`](16-dir.md)                               | `string`            | `'./docs'` | The directory of the pages           |
| [`routeBase`](17-routeBase.md)                   | `string`            | `'/'`      | Where the docs are served            |
| [`pages`](18-pages.md)                           | `boolean`           | `true`     | The ready-made pages                 |
| [`locales`](19-locales.md)                       | `string[] \| false` | detected   | The language directories             |
| [`readingTime`](20-readingTime.md)               | `boolean`           | `false`    | The minutes to read a page           |
| [`author`](21-author.md)                         | `string`            | none       | The author of a page that names none |
| [`editLink`](22-editLink.md)                     | `boolean \| string` | `true`     | The "Edit this page" link            |
| [`llms`](23-llms.md)                             | `boolean`           | `true`     | Files for language models            |
| [`sections`](24-sections.md)                     | `object`            | none       | One directory per part of the docs   |
| [`collapsibleSidebar`](25-collapsibleSidebar.md) | `boolean`           | `false`    | Folds the sidebar's top level        |

## `blog`

`blog: {}` takes every default; without `blog`, the site has no blog.

| Option                             | Type                | Default    | What it does                         |
| ---------------------------------- | ------------------- | ---------- | ------------------------------------ |
| [`dir`](16-dir.md)                 | `string`            | `'./blog'` | The directory of the posts           |
| [`routeBase`](17-routeBase.md)     | `string`            | `'/'`      | Where the blog is served             |
| [`pages`](18-pages.md)             | `boolean`           | `true`     | The ready-made pages                 |
| [`locales`](19-locales.md)         | `string[] \| false` | detected   | The language directories             |
| [`readingTime`](20-readingTime.md) | `boolean`           | `true`     | The minutes to read a post           |
| [`author`](21-author.md)           | `string`            | none       | The author of a post that names none |
| [`editLink`](22-editLink.md)       | `boolean \| string` | `true`     | The link to edit a post              |
| [`llms`](23-llms.md)               | `boolean`           | `true`     | Files for language models            |
| [`perPage`](26-perPage.md)         | `number`            | `10`       | Posts on each page of the index      |
| [`feed`](27-feed.md)               | `boolean \| object` | `true`     | The RSS feed                         |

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

An unknown key stops the build at any depth, and names its path and the option
it looks like: `docs.routebase` is answered with `docs.routeBase`. Links in
`nav`, `social` and `homeLink` are paths or `http(s)`, `mailto` and `tel` URLs.
