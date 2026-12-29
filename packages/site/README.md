# @jaamd/site

Documentation, a blog, or both, from folders of Markdown files, as an
[Astro](https://astro.build) integration. The docs are **JAAD**, Just Another
Astro Docs; the blog is **JAAB**, Just Another Astro Blog.

```bash
npm create @jaamd@latest
```

Or add it to an Astro project:

```bash
npm install @jaamd/site
```

```js
// astro.config.mjs
import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [
        site({
            title: 'My Project',
            docs: { routeBase: '/docs' },
            blog: { routeBase: '/blog' },
        }),
    ],
})
```

```ts
// src/content.config.ts
export { collections } from '@jaamd/site/collections'
```

The pages come ready-made. For a structure of your own, set `pages: false` and
write them, with functions for their content:

```astro
---
// src/pages/blog/[...slug].astro
import { getPost, postPaths } from '@jaamd/site/blog'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = postPaths

const { post, Content, meta } = await getPost(Astro.props.post)
---
```

The feed, the search index, `llms.txt`, the Markdown of each page and the
metadata are written either way.

## Documentation

The documentation ships with the package, in
[`docs/`](https://github.com/jaamd/jaamd/tree/main/packages/site/docs): once
installed, at `node_modules/@jaamd/site/docs/`. Point an agent's `AGENTS.md`
there; projects made with `npm create @jaamd` already do. It is also published at
[docs.jaamd.org/site](https://docs.jaamd.org/site).

## License

[MIT](https://github.com/jaamd/jaamd/blob/main/packages/site/LICENSE)
