---
description: Create a site with docs, a blog or both, or add them to an existing repository or Astro project.
---

# Installation

`npm create @jaamd` sets up a project in one command. To add the package to an
Astro project you have, see [Manual installation](#manual-installation).

## Create a project

:::code-tabs{sync="pm"}

```bash npm
npm create @jaamd@latest
```

```bash pnpm
pnpm create @jaamd@latest
```

```bash yarn
yarn create @jaamd
```

```bash bun
bunx @jaamd/create@latest
```

:::

The CLI asks for a template, destination, title and whether to install
dependencies:

| Template    | What you get                                    |
| ----------- | ----------------------------------------------- |
| `docs`      | Documentation at `/`                            |
| `site`      | A landing page at `/`, documentation at `/docs` |
| `blog`      | A blog at `/`                                   |
| `docs-blog` | Documentation at `/`, a blog at `/blog`         |

To give every answer as an option, or to set up the current directory with
`--here`:

```bash
npm create @jaamd@latest my-docs -- --template docs --title "My Docs" --install
npm create @jaamd@latest -- --here --template docs
```

npm passes the options on after `--`; pnpm, yarn and bun need no `--`. Without
a terminal, as in CI, nothing is asked: give a directory or `--here`, and
`--template`. The title is then the name of the directory, and the dependencies
are installed, unless `--title` and `--no-install` say otherwise.

`--here` keeps every file the project has, and adds to its `package.json` only
what it lacks. It writes nothing when the project has an Astro or content
configuration of its own, or a home page where the template has one: add the
package by hand, as below.

## Run locally

```bash
npm run dev
```

The development server starts at `http://localhost:4321`. Add pages to `docs/`,
following [Docs pages](02-pages.md), and posts to `blog/`, following
[Posts](03-posts.md).

## Manual installation

Install the package in a project on Astro 7, from 7.3.1, with Node.js 22.23.4 or
later:

:::code-tabs{sync="pm"}

```bash npm
npm install @jaamd/site
```

```bash pnpm
pnpm add @jaamd/site
```

```bash yarn
yarn add @jaamd/site
```

```bash bun
bun add @jaamd/site
```

:::

Add it to the Astro configuration:

```js
// astro.config.mjs
import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [
        site({
            title: 'My Project',
            docs: {},
        }),
    ],
})
```

Only `title` is required, with one of `docs` and `blog`; `{}` takes every
default. The rest is in [Options](../03-configuration/01-options.md).

Then declare the content:

```ts
// src/content.config.ts
export { collections } from '@jaamd/site/collections'
```

A project with collections of its own keeps them:

```ts
// src/content.config.ts
import { collections as site } from '@jaamd/site/collections'
import { defineCollection } from 'astro:content'

const recipes = defineCollection({/* existing loader and schema */})

export const collections = { recipes, ...site }
```

The names `docsPages` and `blogPosts` are reserved and, with
[sections](../03-configuration/08-sections.md), `docsPages-<key>`.

Create `docs/` or `blog/`, add a Markdown file, and start the development
server.

### Beside what the project has

- **A home page of its own.** Both parts are served at `/` unless told
  otherwise: move them with
  [`routeBase`](../03-configuration/07-docs-and-blog.md#routebase).
- **`jaamd()` among the integrations.** Remove it, and give its theme to
  `site()` as [`theme`](../03-configuration/05-theme.md): the package sets up
  JAAMD itself, and a second one would load its styles and scripts twice. The
  build stops when both are there.
- **`@astrojs/sitemap`.** It stays, and the package adds no sitemap of its own.
- **A look of its own.** See [Pages of your own](../02-guides/05-own-pages.md).

## Docs and a blog

Name both, each at an address of its own, and link one from the other:

```js
site({
    title: 'My Project',
    nav: [
        { label: 'Docs', href: '/' },
        { label: 'Blog', href: '/blog/' },
    ],
    docs: {},
    blog: { routeBase: '/blog' },
})
```

They share the header, the footer, the theme and the
[`authors`](../03-configuration/02-site.md#authors). Search stays on the docs;
the feed is linked from every page; `/llms.txt` has a section for each. Two pages
at one address stop the build.
