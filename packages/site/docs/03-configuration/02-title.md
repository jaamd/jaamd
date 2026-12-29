---
description: The site name, in the header, the browser title and the metadata.
---

# `title`

The name of the site. It is the only option of the site that has no default.

| Type     | Default  |
| -------- | -------- |
| `string` | required |

## Use cases

### Naming the site

```ts
site({
    title: 'My Project',
    docs: {},
})
```

The header shows it, unless a [`logo`](05-logo.md) takes its place. Every
browser title ends with it, as `Setup | My Project`; the title of the docs'
opening page is the site name alone. It also names the site in the social metadata and in
`llms.txt`.

The index of the blog is titled after `blog/index.md`, followed by the site name,
or by the site name alone. It is also the title of the feed.
