---
description: Let Expressive Code draw the code blocks of a site that uses JAAMD.
---

# Expressive Code

JAAMD works beside [Expressive Code](https://expressive-code.com), which draws
the code blocks. Add both, in either order:

```ts
// astro.config.mjs
import jaamd from '@jaamd/astro'
import expressiveCode from 'astro-expressive-code'
import { defineConfig } from 'astro/config'

export default defineConfig({
    integrations: [expressiveCode(), jaamd()],
})
```

| Part                              | Comes from                      |
| --------------------------------- | ------------------------------- |
| Colours, titles, marked lines     | Expressive Code                 |
| Copy button                       | Expressive Code                 |
| [Code tabs](#code-tabs)           | JAAMD, with a frame in each tab |
| Inline code, space between blocks | JAAMD                           |

JAAMD's [`theme`](../04-configuration/02-theme.md) option does not reach these
blocks: choose `themes` in Expressive Code's configuration.

## Code tabs

The label of a tab comes first, the options of Expressive Code after it. Write
`wrap=true` rather than `wrap`, which would become part of the label:

````md
:::code-tabs

```bash npm frame="none"
npm install @jaamd/astro
```

```js Config {2} wrap=true
import jaamd from '@jaamd/astro'
export default { integrations: [jaamd()] }
```

:::
````

`frame="none"` takes the bar with the three dots off a terminal block.

## Dark mode

Expressive Code follows the system's preference, JAAMD the `dark` class on
`<html>`. On a site that sets the class, let Expressive Code follow it too. Its
`styleOverrides` accept [JAAMD's variables](../03-styling/01-variables.md):

```js
// ec.config.mjs
import { defineEcConfig } from 'astro-expressive-code'

export default defineEcConfig({
    themes: ['github-light', 'github-dark'],
    useDarkModeMediaQuery: false,
    themeCssSelector: (theme) => {
        return theme.type === 'dark' && '.dark'
    },
    styleOverrides: {
        borderColor: 'var(--jaamd-pre-border)',
        borderRadius: '0.5rem',
    },
})
```
