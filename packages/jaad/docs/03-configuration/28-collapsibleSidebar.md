---
description: Fold the sidebar's sections, or its chapters, with the current page's open.
---

# `collapsibleSidebar`

Folds the top level of the sidebar: the [sections](11-sections.md) when there
are some, the chapters otherwise. Pages outside every group, and the chapters
inside a section, stay as they are.

| Type      | Default |
| --------- | ------- |
| `boolean` | `false` |

- The group of the current page opens with it; a click on a group's title
  opens or closes the others.
- Groups the reader opens stay open from page to page. A reload, or a new tab,
  opens the current page's group only: nothing is stored in the browser.
- It works without JavaScript, and screen readers announce each group as
  expanded or collapsed.
- The mobile menu folds the same way.

## Use cases

### Several sections

```ts
sections: {
    guide: { dir: './docs/guide', label: 'Guide' },
    api: { dir: '../packages/api/docs', label: 'API' },
},
collapsibleSidebar: true,
```

The reader of the guide sees the API as one line, until they open it.

### A frame of your own

A [frame of your own](../02-guides/05-advanced-layout.md) gets the folded
sidebar in its `sidebar` slot. A frame that builds its own sidebar from
`navigation` folds it as it sees fit.
