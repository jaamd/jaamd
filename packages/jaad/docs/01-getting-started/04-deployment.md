---
description: Build JAAD as a static site and publish it on GitHub Pages, Cloudflare Workers or any static host.
---

# Deployment

JAAD builds a static site in `dist/`:

```bash
npm run build
npm run preview
```

Set [`site`](../03-configuration/07-site.md) to the public URL, for the
canonical links, the sitemap and the social images, and
[`base`](../03-configuration/08-base.md) when the site is served below a path:

```ts
export default defineJaadConfig({
    site: 'https://me.github.io',
    base: '/my-repo',
    title: 'My Project',
})
```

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

For [Netlify](https://docs.astro.build/en/guides/integrations-guide/netlify/), [Vercel](https://docs.astro.build/en/guides/integrations-guide/vercel/), [Cloudflare Pages](https://docs.astro.build/en/guides/integrations-guide/cloudflare/) or another static host, use
`npm run build` as the build command and `dist` as the publish directory.

## Generated files

In addition to the pages, the build writes:

- `sitemap-index.xml` when `site` is set;
- `<routeBase>/search-index.json` for search;
- `<routeBase>/llms.txt`, an index of the pages for language models, and
  `<routeBase>/llms-full.txt`, every page in one file, both also at the site
  root when `routeBase` is below it;
- `<routeBase>/**.md`, each page as Markdown.

See [LLMs and agents](../02-guides/06-llms.md).
