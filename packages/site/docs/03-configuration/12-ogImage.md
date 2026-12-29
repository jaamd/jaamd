---
description: The image of the social cards of the site.
---

# `ogImage`

The image shown when a page is shared, in its Open Graph tags and its
structured data.

| Option            | Type              | Default             |
| ----------------- | ----------------- | ------------------- |
| `ogImage`         | `string \| false` | `public/og-image.*` |
| `ogImageRenderer` | `string`          | none                |

## Use cases

### The usual file

Leave it unset and add `public/og-image.png`: the site takes the first of
`og-image.png`, `.jpg`, `.jpeg` or `.webp`.

### Another image

```ts
ogImage: '/social/card.png',
```

A page can set an image of its own in its
[frontmatter](../01-getting-started/04-frontmatter.md#metadata).

### No image

```ts
ogImage: false,
```

### A card for each page

`ogImageRenderer` names a module, from the project's root, that draws each
page's card at build time:

```ts
ogImageRenderer: './src/og-image.ts',
```

Its default export takes the page and returns a PNG of 1200×630 pixels. It
is written next to the page's Markdown, `/docs/guide/setup.png` for
`/docs/guide/setup`, next to each post, and at `index.png` for the index of the
blog. The page's metadata then names the card, with its size, type and alt text:

```ts
import type { OgImageRenderer } from '@jaamd/site'

const render: OgImageRenderer = async (page) => {
    // page.title, page.description, page.siteTitle, page.path, page.locale,
    // page.trail (section and chapter), and a post's date and tags.
    return drawCard(page)
}

export default render
```

How to draw it is the module's choice: [satori](https://github.com/vercel/satori)
with [sharp](https://sharp.pixelplumbing.com) is a common pair. A page's own
`ogImage` still wins over its card, and the site's `ogImage` is left to the
pages that have none, such as the home page of a site of your own.

## Limits

A local image or a card needs Astro's [`site`](../01-getting-started/05-deployment.md): a social card takes absolute URLs.
An `http(s)` URL needs nothing else.
