---
description: Extra tags in the head of every page.
---

# `head`

Tags added to the `<head>` of every page of the docs and of the blog, ready-made
or of your own through [`Meta`](../02-guides/05-own-pages.md#the-head).

| Type                                                  | Default |
| ----------------------------------------------------- | ------- |
| `{ tag: string; attrs?: object; content?: string }[]` | `[]`    |

## Use cases

### Analytics

```ts
head: [{ tag: 'script', attrs: { src: '/analytics.js', defer: true } }],
```

### A verification tag

```ts
head: [{ tag: 'meta', attrs: { name: 'google-site-verification', content: '...' } }],
```

### An inline script

```ts
head: [{ tag: 'script', content: 'window.dataLayer = window.dataLayer || []' }],
```
