---
description: The image a page shows when it is shared, one for the site or a card for each page.
---

# `ogImage`

The image shown when a page is shared, in its Open Graph tags and its structured
data. Unset, it is `public/og-image.png`, or `.jpg`, `.jpeg` or `.webp`.

Another image, or none:

```ts
ogImage: '/social/card.png',
```

```ts
ogImage: false,
```

A page can have an image of its own, in its
[frontmatter](../01-getting-started/04-frontmatter.md#metadata).

A social card takes absolute URLs: an image of the site, or a card, needs Astro's
[`site`](../01-getting-started/05-deployment.md). An `http(s)` URL needs nothing
else.

## `ogImageRenderer`

A module, from the root of the project, that draws the card of each page at build
time:

```ts
ogImageRenderer: './src/og-image.ts',
```

Its default export takes the page and returns a PNG of 1200×630 pixels:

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
with [sharp](https://sharp.pixelplumbing.com) is a common pair.

The card is beside the page's Markdown, `/docs/guide/setup.png` for
`/docs/guide/setup`, beside each post, and at `index.png` for the index of the
blog. The page's metadata names it, with its size, type and alt text. A page's own
`ogImage` wins over its card, and the site's is left to the pages that have none,
such as a home page of your own.
