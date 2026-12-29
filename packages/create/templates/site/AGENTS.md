# Repository guide

A website with its own documentation. The documentation is built with
[@jaamd/site](https://docs.jaamd.org/site), an Astro integration that turns the
`docs/` folder into pages mounted at `/docs`; the landing page at `/` is an
ordinary Astro page. No component is needed for a documentation page: a markdown
file in `docs/` is a page.

## Development

Start the dev server in background mode:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.
Build the site with `astro build`.

## Layout

| Path                    | What it is                                        |
| ----------------------- | ------------------------------------------------- |
| `docs/`                 | The markdown of the documentation                 |
| `astro.config.mjs`      | Every option of the site, and Astro's own         |
| `src/content.config.ts` | Declares the content; leave it alone              |
| `src/jaamd.css`         | Colours, fonts and widths (create it if absent)   |
| `src/pages/`            | Pages of your own, starting with the landing page |
| `src/layouts/`          | The layout those pages use                        |

The stylesheet of the docs is precompiled; the landing page uses plain CSS
(`src/styles/site.css`). Pages in `src/pages/` keep their own layout, styles and
metadata. `routeBase: "/docs"` is what keeps `/` free for the landing page.

## Writing pages

- A numeric prefix sets the order and is stripped from the URL:
  `02-guide.md` becomes `/docs/guide/`.
- A folder becomes a chapter. Only one level of nesting is supported,
  per language.
- Link to another page by its file, relative to the one you are writing:
  `[Setup](./02-guides/01-setup.md)`. It becomes the page's URL.
- The first `# Heading` is the page title; `##` and `###` build the table of
  contents.
- The first page in sort order opens at `/docs/`, and its named URL redirects
  there.
- Removing the prefixes must leave every page with a unique path, or the build
  stops and names the conflicting files.

Frontmatter is optional, and each field overrides something the file tree or
the body already supplies:

```markdown
---
title: Images & Videos # page title; the filename still sets the URL
label: Media # shorter name, in navigation only
translationKey: media # pairs this page with its translations
description: Add accessible images. # description metadata
keywords: [markdown, media] # keyword metadata and search weight
authors: [Ada Lovelace] # shown above the title, and in the metadata
ogImage: /og/media.png # social image for this page
lastUpdated: 2026-09-12 # modification date in metadata
order: 5 # replaces the number in the filename
---
```

## More than one language

Name the directories directly under `docs/` after language codes — `docs/en/`,
`docs/it/` — and there is one site per language with a switcher in the
header. The option `lang` names the one that keeps the unprefixed
urls. Two directories are the threshold; a single one counts only when `lang`
names it.

## Changing the site

Title, logo, navigation, social links, footer and theme are options of `site()`
in `astro.config.mjs`. Colours, fonts and layout widths are CSS custom properties
in `src/jaamd.css`. The structure of the ready-made pages is fixed: when it has to
change, set `pages: false` under `docs` and write the pages with the
functions of the package.

The public URL is Astro's own `site`, beside `integrations` in `astro.config.mjs`,
such as `site: "https://example.com"`. Until it is set, the build warns: `llms.txt`
and the Markdown of each page link with relative URLs, and there is no sitemap.

## Documentation

The documentation of the package is installed with it, in
`node_modules/@jaamd/site/docs/`. Read the guide for a task before working on it:

- Pages, links and sections: `node_modules/@jaamd/site/docs/01-getting-started/02-pages.md`
- Frontmatter of a page: `node_modules/@jaamd/site/docs/01-getting-started/04-frontmatter.md`
- Markdown syntax: https://docs.jaamd.org/jaamd/getting-started/markdown.md
- Languages: `node_modules/@jaamd/site/docs/02-guides/01-languages.md`
- Search: `node_modules/@jaamd/site/docs/02-guides/02-search.md`
- Options, one page each: `node_modules/@jaamd/site/docs/03-configuration/01-options.md`
- Colours, fonts and widths: `node_modules/@jaamd/site/docs/02-guides/04-styles.md`
- Themes: `node_modules/@jaamd/site/docs/03-configuration/13-theme.md`
- Pages of your own, in your layout: `node_modules/@jaamd/site/docs/02-guides/05-own-pages.md`
- Adding a blog, or docs, to the site: `node_modules/@jaamd/site/docs/01-getting-started/01-installation.md`
- Deployment: `node_modules/@jaamd/site/docs/01-getting-started/05-deployment.md`

The same pages are published at https://docs.jaamd.org/site.
