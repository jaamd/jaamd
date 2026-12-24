---
description: The Markdown component, which renders Markdown source, and what it does with HTML and links.
---

# Markdown

`<Markdown>` renders Markdown source inside
[`<MarkdownContent>`](./02-markdown-content.md), on a server or in the browser.

```tsx
import { Markdown } from '@jaamd/react'

export function Post({ source }: { source: string }) {
    return (
        <Markdown as="article" className="post">
            {source}
        </Markdown>
    )
}
```

## Props

| Prop        | Type      | Default | Description                                                                               |
| ----------- | --------- | ------- | ----------------------------------------------------------------------------------------- |
| `children`  | `string`  | -       | The Markdown source, as one string.                                                       |
| `as`        | `HTMLTag` | `"div"` | The HTML element to render as.                                                            |
| `className` | `string`  | -       | Extra CSS classes appended to the wrapper.                                                |
| _options_   | -         | -       | Every [option](../03-configuration/01-options.md), such as `components` and `features`.   |
| _...rest_   | -         | -       | All standard HTML attributes for the chosen `as` element (e.g. `id`, `data-*`, `aria-*`). |

The source is read again when it changes, and when an option does. An object
written inside the JSX is a new one at every render: keep options outside the
component, or in `useMemo`.

## HTML in the Markdown

Markdown written by anyone is safe to render: HTML tags are shown as text, and
comments are left out. To have the tags as elements, add
[`rehype-raw`](https://github.com/rehypejs/rehype-raw):

```tsx
import { Markdown } from '@jaamd/react'
import rehypeRaw from 'rehype-raw'

const rehypePlugins = [rehypeRaw]

export function Post({ source }: { source: string }) {
    return <Markdown rehypePlugins={rehypePlugins}>{source}</Markdown>
}
```

> [!WARNING]
> Only for Markdown you trust: the HTML of anyone else can run scripts in your
> pages.

## Links

A link keeps its address when it is a path, or when it starts with `http`,
`https`, `mailto`, `tel`, `irc`, `ircs` or `xmpp`. With any other, as
`javascript:`, only the text of the link stays. Images follow the same rule, and
can be `data:` images too.
