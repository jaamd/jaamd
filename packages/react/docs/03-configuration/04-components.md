---
description: Render the elements of the Markdown with components of your own, such as a router's links.
---

# `components`

Your components in place of HTML elements, by tag.

| Type     | Default |
| -------- | ------- |
| `object` | none    |

## Use cases

### The links of Next.js

```tsx
import { Markdown } from '@jaamd/react'
import Link from 'next/link'

const components = { a: Link }

export function Post({ source }: { source: string }) {
    return <Markdown components={components}>{source}</Markdown>
}
```

### The links of TanStack Router

```tsx
import type { Components } from '@jaamd/react'
import { Link } from '@tanstack/react-router'

const components: Components = {
    a({ href, ...props }) {
        if (href.startsWith('/')) {
            return <Link to={href} {...props} />
        }

        return <a href={href} {...props} />
    },
}
```

### Another tag

```tsx
const components: Components = { h1: 'h2' }
```

## Limits

`a` renders every link: those you write, the heading anchors and the entries of
a table of contents, whose address is a `#heading`.
