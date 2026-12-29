---
description: Override the language directories the site detects.
---

# `locales`

The language directories, when detection guesses wrong. They are found on their
own: see [Languages](../02-guides/01-languages.md).

| Option         | Type                | Default  |
| -------------- | ------------------- | -------- |
| `docs.locales` | `string[] \| false` | detected |
| `blog.locales` | `string[] \| false` | detected |

## Use cases

### Pinning the languages

```ts
docs: { locales: ['en', 'it'] },
```

Only the listed languages are built. A language directory left out, such as a
translation still under way in `fr/`, stays unpublished, with its pages.

### Directories that look like languages

Two chapters, or two folders of posts, named `it/` and `ar/` on a site in one
language would be read as languages. Turn detection off:

```ts
blog: { locales: false },
```
