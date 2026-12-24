---
description: The Shiki theme of the code blocks, one or a light and dark pair.
---

# `theme`

The [Shiki](https://shiki.style/themes) theme of the code blocks, among those
the [`highlighter`](02-highlighter.md) has loaded.

| Type                                        | Default                                |
| ------------------------------------------- | -------------------------------------- |
| `string \| { light: string; dark: string }` | the first theme the highlighter loaded |

## Use cases

### A light and a dark theme

```tsx
const theme = { light: 'github-light', dark: 'github-dark' }

<Markdown highlighter={highlighter} theme={theme}>{source}</Markdown>
```

The pair needs a stylesheet of its own, beside the other two:

```ts
import '@jaamd/react/shiki-dual.css'
```

The code then follows the `dark` class on `<html>`: see
[Dual-theme Shiki](../../../astro/docs/03-styling/02-themes.md#dual-theme-shiki).
