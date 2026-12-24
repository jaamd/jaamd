# @jaamd/react

[JAAMD](https://jaamd.org) for React: Markdown with alerts, code tabs, tables of
contents, spoilers, copy buttons, an image lightbox and themes. For Next.js,
TanStack Start, Vite or any other project on React 18 or later.

```bash
npm install @jaamd/react
```

```tsx
import { Markdown } from '@jaamd/react'
import '@jaamd/react/default.css'
import '@jaamd/react/styles.css'

export function Post({ source }: { source: string }) {
    return <Markdown>{source}</Markdown>
}
```

Rendered on a server or at build time, the browser downloads about 4 kB of
scripts. Rendered in the browser, about 57 kB.

## Documentation

The documentation ships with the package, in
[`docs/`](https://github.com/jaamd/jaamd/tree/main/packages/react/docs): once
installed, at `node_modules/@jaamd/react/docs/`. It is also published at
[docs.jaamd.org](https://docs.jaamd.org/react).

| Page                                                         | What                                                  |
| ------------------------------------------------------------ | ----------------------------------------------------- |
| [Installation](./docs/01-getting-started/01-installation.md) | Requirements, styles and themes                       |
| [Rendering](./docs/01-getting-started/02-rendering.md)       | Next.js, TanStack Start, Vite and the browser         |
| [Markdown](./docs/02-usage/01-markdown.md)                   | The component that renders Markdown source            |
| [MarkdownContent](./docs/02-usage/02-markdown-content.md)    | The wrapper of rendered Markdown                      |
| [renderMarkdown](./docs/02-usage/03-render-markdown.md)      | Markdown as HTML, and `unifiedPlugins()`              |
| [Options](./docs/03-configuration/01-options.md)             | `highlighter`, `theme`, `components`, plugins, labels |
