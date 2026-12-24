---
description: Where to render the Markdown in Next.js, TanStack Start and Vite, and what the browser downloads.
---

# Rendering

Markdown known ahead of the visit, such as posts and docs, renders best on a
server or at build time: the page arrives written, and the parser stays out of
the browser.

## Next.js

In a server component, such as `app/page.tsx`, `<Markdown>` runs on the server:

```tsx
import { readFile } from 'node:fs/promises'
import { Markdown } from '@jaamd/react'

export default async function Page() {
    const source = await readFile('content/post.md', 'utf8')

    return <Markdown>{source}</Markdown>
}
```

## TanStack Start

A server function returns the HTML, and the route, here `src/routes/post.tsx`,
shows it:

```tsx
import { readFile } from 'node:fs/promises'
import { MarkdownContent, renderMarkdown } from '@jaamd/react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const getPost = createServerFn().handler(async () => {
    return renderMarkdown(await readFile('content/post.md', 'utf8'))
})

export const Route = createFileRoute('/post')({
    loader: () => getPost(),
    component: Post,
})

function Post() {
    return <MarkdownContent html={Route.useLoaderData()} />
}
```

The same split works wherever part of your code runs on a server, as in a loader
or an API route: `renderMarkdown()` there, `<MarkdownContent>` in the page.

## Vite

Without a server, the build can render the files. In `vite.config.ts`, this
plugin turns a Markdown file you import into its HTML:

```ts
import { renderMarkdown } from '@jaamd/react'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const markdown: Plugin = {
    name: 'markdown',
    transform(source, id) {
        if (id.endsWith('.md')) {
            const html = renderMarkdown(source)

            return `export default ${JSON.stringify(html)}`
        }
    },
}

export default defineConfig({ plugins: [react(), markdown] })
```

```tsx
import { MarkdownContent } from '@jaamd/react'
import post from './post.md'

export function Post() {
    return <MarkdownContent html={post} />
}
```

In TypeScript, declare what the files export, for example in `src/env.d.ts`:

```ts
declare module '*.md' {
    const html: string
    export default html
}
```

## In the browser

`<Markdown>` works in any component, for Markdown that exists only there, such as
the preview of an editor or the messages of a chat. The browser then downloads
the parser too.

```tsx
'use client' // in Next.js

import { Markdown } from '@jaamd/react'
import { useState, type ChangeEvent } from 'react'

export function Editor() {
    const [source, setSource] = useState('# Hello')

    function onChange(event: ChangeEvent<HTMLTextAreaElement>) {
        setSource(event.target.value)
    }

    return (
        <>
            <textarea value={source} onChange={onChange} />
            <Markdown>{source}</Markdown>
        </>
    )
}
```
