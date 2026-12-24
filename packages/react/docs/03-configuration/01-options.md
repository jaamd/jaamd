---
description: Every option of JAAMD for React, with its type and default.
---

# Options

The options are props of [`<Markdown>`](../02-usage/01-markdown.md), and the
second argument of [`renderMarkdown()`](../02-usage/03-render-markdown.md). None
is required:

```tsx
<Markdown highlighter={highlighter} components={components}>
    {source}
</Markdown>
```

| Option                                                            | Type                | Default                 | What it does                              |
| ----------------------------------------------------------------- | ------------------- | ----------------------- | ----------------------------------------- |
| [`highlighter`](02-highlighter.md)                                | a Shiki highlighter | none                    | The colours of the code blocks            |
| [`theme`](03-theme.md)                                            | `string \| object`  | the highlighter's first | The Shiki theme of the code blocks        |
| [`components`](04-components.md)                                  | `object`            | none                    | Your components in place of HTML elements |
| [`remarkPlugins`, `rehypePlugins`](05-plugins.md)                 | `array`             | none                    | unified plugins of your own               |
| [`features`](../../../astro/docs/04-configuration/05-features.md) | `object`            | all on                  | The features to turn off                  |
| [`labels`](../../../astro/docs/04-configuration/06-labels.md)     | `object`            | English                 | The text JAAMD writes into the page       |

`features` and `labels` are those of `@jaamd/astro`, documented with it.
[`<MarkdownContent>`](../02-usage/02-markdown-content.md) takes them too, and
`renderMarkdown()` takes everything but `components`.
