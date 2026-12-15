---
description: Every option of jaad.config.ts, with its type and default.
---

# Options

Every option lives in `jaad.config.ts`, at the project root. Only `title` is
required:

```ts
import { defineJaadConfig } from '@jaamd/jaad'

export default defineJaadConfig({
    title: 'My Project',
    site: 'https://example.dev',
})
```

## The docs' own

| Option                                           | Type                | Default    | What it does                         |
| ------------------------------------------------ | ------------------- | ---------- | ------------------------------------ |
| [`docsDir`](09-docsDir.md)                       | `string`            | `"./docs"` | The directory of the pages           |
| [`routeBase`](10-routeBase.md)                   | `string`            | `"/"`      | Where the docs are served            |
| [`sections`](11-sections.md)                     | `object`            | none       | One directory per part of the docs   |
| [`locales`](12-locales.md)                       | `string[] \| false` | detected   | The language directories             |
| [`readingTime`](13-readingTime.md)               | `boolean`           | `false`    | The minutes to read a page           |
| [`collapsibleSidebar`](28-collapsibleSidebar.md) | `boolean`           | `false`    | Folds the sidebar's top level        |
| [`editLink`](17-editLink.md)                     | `boolean \| string` | `true`     | The "Edit this page" link            |
| [`author`](19-author.md)                         | `string`            | none       | The author of a page that names none |
| [`llms`](22-llms.md)                             | `boolean`           | `true`     | Files for language models            |

## Site options

[JAAB](https://docs.jaamd.org/jaab) reads these too. Beside it, they go in
`site.config.ts`, shared by both: see
[Docs and a blog](https://docs.jaamd.org/jaab/getting-started/installation#docs-and-a-blog).

| Option                                                  | Type               | Default         | What it does                          |
| ------------------------------------------------------- | ------------------ | --------------- | ------------------------------------- |
| [`title`](02-title.md)                                  | `string`           | required        | The site name                         |
| [`description`](03-description.md)                      | `string`           | `package.json`  | The site description                  |
| [`lang`](04-lang.md)                                    | `string`           | `"en"`          | The language, the default one if many |
| [`logo`](05-logo.md)                                    | `string`           | none            | An image in place of the site name    |
| [`homeLink`](06-homeLink.md)                            | `string`           | `"/"`           | Where the site name leads             |
| [`nav`](14-nav.md)                                      | `object[]`         | `[]`            | Text links in the header              |
| [`social`](15-social.md)                                | `object`           | from git        | Icon links in the header              |
| [`footer`](16-footer.md)                                | `string \| false`  | credit, `:feed` | The footer                            |
| [`authors`](18-authors.md)                              | `object`           | `{}`            | The people who write the site         |
| [`head`](20-head.md)                                    | `object[]`         | `[]`            | Extra tags in `<head>`                |
| [`ogImage`](21-ogImage.md)                              | `string \| false`  | detected        | The social image                      |
| [`ogImageRenderer`](21-ogImage.md#a-card-for-each-page) | `string`           | none            | A card drawn for each page            |
| [`theme`](23-theme.md)                                  | `string \| object` | `"default"`     | The colours of the interface and code |
| [`appearance`](24-appearance.md)                        | `string`           | `"auto"`        | Light, dark, or the reader's choice   |
| [`tailwind`](25-tailwind.md)                            | `boolean`          | `false`         | Tailwind in your pages and styles     |
| [`ui`](26-ui.md)                                        | `object`           | `{}`            | The interface strings, per language   |

## Astro options

[`site`](07-site.md), the public URL, [`base`](08-base.md), the path the site
is served below, and [`astro`](27-astro.md), Astro options of your own, set up
Astro. With `@jaamd/jaad/site`, they go in `jaad.config.ts`. In an
`astro.config` of your own, as beside JAAB, `site` and `base` go in its
`defineConfig`, with the rest of Astro's own options, and of `astro` only
`fonts` is read: see
[Existing Astro project](../01-getting-started/01-installation.md#existing-astro-project).

## Found in the project

Some values need no option. JAAD reads them from the project:

| Value                        | Read from                                         |
| ---------------------------- | ------------------------------------------------- |
| Repository and edit links    | the git remote and the branch                     |
| Description, when not set    | `package.json`                                    |
| Favicon                      | `public/favicon.svg`, `.ico` or `.png`            |
| Social image, when not set   | `public/og-image.png`, `.jpg`, `.jpeg` or `.webp` |
| Styles of your own           | `src/jaamd.css`                                   |
| Languages                    | the directory names under `docsDir`               |
| Trailing slash of page links | Astro's `trailingSlash` and `build.format`        |

## Errors

An unknown key stops the build at any depth, and names its path: a misspelt
`attributes` in a `head` entry is caught like a misspelt `titel`. Links in
`nav`, `social` and `homeLink` are paths or `http(s)`, `mailto` and `tel` URLs.
