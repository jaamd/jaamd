---
description: Add remark and rehype plugins of your own to JAAMD's.
---

# `remarkPlugins` and `rehypePlugins`

[unified](https://unifiedjs.com) plugins of your own. Yours for remark run after
JAAMD's, all but the [asides](../../../astro/docs/01-getting-started/02-markdown.md#asides),
the [steps](../../../astro/docs/01-getting-started/02-markdown.md#steps) and the
[file trees](../../../astro/docs/01-getting-started/02-markdown.md#file-trees), so a
`:::note` of your own comes first. Yours for rehype run before them.

| Type    | Default |
| ------- | ------- |
| `array` | none    |

GitHub Flavored Markdown is already on: `remark-gfm` is not needed.

## Use cases

### A directive of your own

`:badge[new]`, rendered as `<mark>new</mark>`:

```js
import { visit } from 'unist-util-visit'

function remarkBadge() {
    return (tree) => {
        visit(tree, 'textDirective', (node) => {
            if (node.name === 'badge') {
                node.data = { hName: 'mark' }
            }
        })
    }
}

export const remarkPlugins = [remarkBadge]
```

### HTML in the Markdown

See [HTML in the Markdown](../02-usage/01-markdown.md#html-in-the-markdown).

## Limits

Plugins have to be synchronous. For the others, see
[A pipeline of your own](../02-usage/03-render-markdown.md#a-pipeline-of-your-own).
