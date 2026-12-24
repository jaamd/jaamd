---
description: Turn Markdown into HTML with renderMarkdown(), or with a unified pipeline of your own.
---

# renderMarkdown

`renderMarkdown()` returns Markdown as HTML, for
[`<MarkdownContent>`](./02-markdown-content.md):

```ts
import { renderMarkdown } from '@jaamd/react'

const html = renderMarkdown('> [!TIP]\n> Heat the water first.')
```

It treats [HTML](./01-markdown.md#html-in-the-markdown) and
[links](./01-markdown.md#links) as `<Markdown>` does, and takes the same
[options](../03-configuration/01-options.md) as its second argument, except
`components`. With `features` or `labels`, pass the same to `<MarkdownContent>`.

## A pipeline of your own

`unifiedPlugins()` returns JAAMD's plugins in the order they have to run. Use it
with a [unified](https://unifiedjs.com) pipeline you already have, or with
plugins that are asynchronous:

```ts
import { unifiedPlugins } from '@jaamd/react'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'

const { remarkPlugins, rehypePlugins } = unifiedPlugins()

const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkPlugins)
    .use(remarkRehype)
    .use(rehypePlugins)
    .use(rehypeStringify)

export async function toHtml(source: string) {
    return String(await processor.process(source))
}
```

It takes `features` and `labels`. The addresses of the links are yours to check
here.
