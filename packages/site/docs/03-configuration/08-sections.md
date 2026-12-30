---
description: Split the documentation into parts, each from a directory of its own.
---

# `sections`

An option of `docs`. Splits the documentation into parts, each read from a
directory of its own, with its own chapters and its own group in the sidebar. This
site has one for each package:

```ts
docs: {
    sections: {
        cli: { dir: '../packages/cli/docs', label: 'CLI' },
        sdk: { dir: '../packages/sdk/docs' },
    },
},
```

- The key is the URL segment, in lowercase letters, digits and dashes:
  `sdk/01-client.md` is served at `/sdk/client/`.
- `label` names the section in the sidebar and in its pages' browser titles.
  It defaults to the key, title-cased: `sdk` becomes `Sdk`.
- Sections follow the order they are declared in, and the previous and next
  links run on from one into the next.
- The first page of the first section opens the docs at
  [`routeBase`](07-docs-and-blog.md#routebase); the first page of each other
  section opens at the section's URL.

Inside each section, the [rules of the file
tree](../01-getting-started/02-pages.md) apply as they do in `docs/`. In more
than one [language](../02-guides/01-languages.md), every section has the same
language directories, `en/` and `it/` in each. No section's directory can be
inside another's, or inside `dir`.

## Pages that belong to no section

Set [`dir`](07-docs-and-blog.md#dir) as well: its pages come before every section,
and the first one opens the docs. Without `dir`, `./docs` is not read.

```ts
docs: {
    dir: './content',
    sections: {
        cli: { dir: '../packages/cli/docs' },
        sdk: { dir: '../packages/sdk/docs' },
    },
},
```
