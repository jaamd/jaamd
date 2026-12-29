---
description: The minutes it takes to read a page or a post, above its text.
---

# `readingTime`

Shows the minutes it takes to read each page of the docs, above its title, or
each post, beside its date, at 200 words a minute.

| Option             | Type      | Default |
| ------------------ | --------- | ------- |
| `docs.readingTime` | `boolean` | `false` |
| `blog.readingTime` | `boolean` | `true`  |

## Use cases

### Long guides

```ts
docs: { readingTime: true },
```

### Short posts

Leave it out where every post reads in a minute or two:

```ts
blog: { readingTime: false },
```

[Pages of your own](../02-guides/05-own-pages.md) get the minutes either way.
