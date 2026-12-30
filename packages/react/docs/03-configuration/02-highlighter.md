---
description: Colour the code blocks with a Shiki highlighter, on a server or in the browser.
---

# `highlighter`

A [Shiki](https://shiki.style) highlighter, which colours the code blocks. Shiki
does not come with `@jaamd/react`: install `shiki` beside it.

| Type                | Default                   |
| ------------------- | ------------------------- |
| A Shiki highlighter | none: code has no colours |

## Use cases

### On a server or at build time

```tsx
import { Markdown } from '@jaamd/react'
import { createHighlighter } from 'shiki'

const highlighter = await createHighlighter({
    themes: ['github-light'],
    langs: ['bash', 'ts'],
})

export function Post({ source }: { source: string }) {
    return <Markdown highlighter={highlighter}>{source}</Markdown>
}
```

Create it once, outside the component.

### In the browser

Install `@shikijs/langs` and `@shikijs/themes` too, and import the languages and
themes you use one by one, with Shiki's JavaScript engine. This highlighter adds
about 76 kB to the page, gzipped:

```ts
import bash from '@shikijs/langs/bash'
import ts from '@shikijs/langs/ts'
import light from '@shikijs/themes/github-light'
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'

export const highlighter = createHighlighterCoreSync({
    themes: [light],
    langs: [bash, ts],
    engine: createJavaScriptRegexEngine(),
})
```

### Transformers

Wrap `codeToHast` to add options of Shiki's, such as its
[transformers](https://shiki.style/packages/transformers):

```ts
import { transformerMetaHighlight } from '@shikijs/transformers'

const transformers = [transformerMetaHighlight()]

const highlighter: Highlighter = {
    ...shiki,
    codeToHast(code, options) {
        return shiki.codeToHast(code, { ...options, transformers })
    },
}
```

`shiki` is the highlighter you created, and `Highlighter` a type of
`@jaamd/react`.

## Limits

A block in a language the highlighter has not loaded has no colours.
