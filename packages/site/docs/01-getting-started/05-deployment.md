---
description: Build the site as static files and publish it on GitHub Pages, Cloudflare Workers or any static host.
---

# Deployment

The build writes a static site in `dist/`:

```bash
npm run build
npm run preview
```

Two of Astro's own options say where the site is served:

```js
// astro.config.mjs
export default defineConfig({
    site: 'https://me.github.io',
    base: '/my-repo/',
    integrations: [site({ title: 'My Project', docs: {} })],
})
```

- **`site`** is the public URL. Set it as soon as it is known: without it the
  build warns, and leaves out what needs an absolute URL, which is the canonical
  and `hreflang` links, the structured data, the sitemap, the blog's feed and
  the social images of local files. The links in `llms.txt` and in the Markdown
  of each page are then relative, and an agent reading them elsewhere cannot
  follow them.
- **`base`** is the path below the domain, as on a project page of GitHub
  Pages. End it with a slash: the sitemap lists the home page as it is written
  here. Every page, asset and link moves below it: links written by file need
  no change, and neither do the paths of `nav`, `logo` and `homeLink`. To move
  only the docs or the blog, use
  [`routeBase`](../03-configuration/07-docs-and-blog.md#routebase) instead.

Links to pages follow Astro's `trailingSlash` and `build.format`.

## GitHub Pages

Select **GitHub Actions** as the Pages source, then add:

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
    push:
        branches: [main]
    workflow_dispatch:

permissions:
    contents: read
    pages: write
    id-token: write

concurrency:
    group: pages
    cancel-in-progress: false

jobs:
    build:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v7
            - uses: withastro/action@v6
              # with:
              #   path: .                     # the Astro project, if not the root
              #   node-version: 24
              #   package-manager: npm@latest

    deploy:
        needs: build
        runs-on: ubuntu-latest
        environment:
            name: github-pages
            url: ${{ steps.deployment.outputs.page_url }}
        steps:
            - id: deployment
              uses: actions/deploy-pages@v5
```

## Cloudflare Workers

A Worker that serves only static assets runs no code, so its requests are free
and unlimited. Add a `wrangler.jsonc` next to `package.json`:

```jsonc
{
    "name": "my-project",
    "compatibility_date": "2026-12-01",
    // not_found_handling serves the site's 404 page for missing pages.
    "assets": { "directory": "./dist", "not_found_handling": "404-page" },
    // A custom domain of your Cloudflare zone, optional.
    "routes": [{ "pattern": "docs.example.dev", "custom_domain": true }],
}
```

Without `main` the Worker has no script: it only serves the files in `dist/`.

To deploy on every push, import the repository in **Workers & Pages › Create**
and let Workers Builds build it:

- **Build command:** `npm run build`;
- **Deploy command:** `npx wrangler deploy`;
- **Root directory:** the project's folder, when it lives in a monorepo. Add
  build watch paths so a change elsewhere doesn't rebuild it.

The Worker's name in the dashboard must match `name` in `wrangler.jsonc`.

## Other hosts

For [Netlify](https://docs.astro.build/en/guides/deploy/netlify/),
[Vercel](https://docs.astro.build/en/guides/deploy/vercel/) or another static
host, use `npm run build` as the build command and `dist` as the publish
directory.

## Generated files

In addition to the pages, the build writes:

- `sitemap-index.xml` when `site` is set;
- `search-index.json`, at the docs' address, for search;
- `rss.xml`, at the blog's address, when `site` is set;
- `llms.txt`, an index of the pages for language models, and `llms-full.txt`,
  every page in one file, at the address of each part and at the site root;
- each page and post as Markdown, at its URL plus `.md`.

See [LLMs and agents](../02-guides/06-llms.md).
