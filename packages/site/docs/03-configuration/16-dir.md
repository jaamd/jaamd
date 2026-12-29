---
description: The directories the docs and the posts are read from.
---

# `dir`

The directory of the Markdown files, from the project root.

| Option     | Type     | Default    |
| ---------- | -------- | ---------- |
| `docs.dir` | `string` | `'./docs'` |
| `blog.dir` | `string` | `'./blog'` |

## Use cases

### Files in another directory

```ts
docs: { dir: './content' },
blog: { dir: './posts' },
```

`jaad new` and `jaab new` do not read the config: pass the directory to them as
well, as `npx jaad new "Setup" --docs-dir content` and
`npx jaab new "Hello" --blog-dir posts`.

### Pages beside sections

With [`sections`](24-sections.md), `docs.dir` is read only when set: its pages
come before every section, and the first one opens the docs.
