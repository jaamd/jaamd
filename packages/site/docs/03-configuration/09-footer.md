---
description: The footer of every page, as HTML.
---

# `footer`

The footer, as a line of HTML.

| Type              | Default                  |
| ----------------- | ------------------------ |
| `string \| false` | the credit, then `:feed` |

Two placeholders take the place of a link:

- `:credit` is the "Built with" credit, which names JAAD, JAAB or both;
- `:feed` is the link to the blog's feed, in the page's language or else in the
  default one. It is nothing on a site without a feed.

Unset, the footer is the credit, followed by the feed link when there is one.

## Use cases

### A licence and a credit

```ts
footer: '© 2026 Me · MIT License · :credit',
```

### Links of your own

```ts
footer: '<a href="https://example.dev/privacy">Privacy</a> · :feed · :credit',
```

### No footer

```ts
footer: false,
```
