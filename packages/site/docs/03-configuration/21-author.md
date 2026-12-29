---
description: The author of every page, or post, that names none.
---

# `author`

The key in [`authors`](10-authors.md) of the author of every page, or post, that
names none.

| Option        | Type     | Default |
| ------------- | -------- | ------- |
| `docs.author` | `string` | none    |
| `blog.author` | `string` | none    |

## Use cases

### A blog with one writer

```ts
authors: {
    ada: { name: 'Ada Lovelace', url: 'https://example.dev/ada' },
},
blog: { author: 'ada' },
```

Every post is by Ada Lovelace unless its frontmatter names someone else. One with
`authors: []` names nobody, even then.

## Limits

It has to be a key of `authors`, or the build stops.
