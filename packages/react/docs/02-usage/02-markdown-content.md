---
description: The MarkdownContent component, which wraps rendered Markdown and enhances it in the browser.
---

# MarkdownContent

`<MarkdownContent>` wraps Markdown already rendered. In the browser it adds the
copy buttons and makes the code tabs, the spoilers and the lightbox work: see
[Client script](../../../astro/docs/02-usage/02-client.md).

```tsx
import { MarkdownContent } from '@jaamd/react'

export function Post({ html }: { html: string }) {
    return <MarkdownContent as="article" html={html} />
}
```

## Props

| Prop        | Type        | Default | Description                                                                               |
| ----------- | ----------- | ------- | ----------------------------------------------------------------------------------------- |
| `html`      | `string`    | -       | The rendered Markdown. It goes into the page as it is: only HTML you trust.               |
| `children`  | `ReactNode` | -       | Elements, in place of `html`.                                                             |
| `as`        | `HTMLTag`   | `"div"` | The HTML element to render as.                                                            |
| `className` | `string`    | -       | Extra CSS classes appended to the wrapper.                                                |
| `features`  | `object`    | all on  | The [features](../../../astro/docs/04-configuration/05-features.md) to turn off.          |
| `labels`    | `object`    | English | The [text](../../../astro/docs/04-configuration/06-labels.md) JAAMD writes.               |
| _...rest_   | -           | -       | All standard HTML attributes for the chosen `as` element (e.g. `id`, `data-*`, `aria-*`). |

## HTML or children

`html` can come from [`renderMarkdown()`](./03-render-markdown.md) or from
elsewhere, such as a CMS. The heading anchors, the table wrappers and the
lightbox buttons it lacks are added in the browser.

`children` belong to React, which fails to remove an element that has changed
place. A table or an image among them is therefore not wrapped in the browser.
