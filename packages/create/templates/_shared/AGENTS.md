# Repository guide

This site is built with [@jaamd/site](https://docs.jaamd.org/site), an Astro
integration: each Markdown file in `docs/` is a page, each one in `blog/` a post.
`astro.config.mjs` says which of the two the site has, and at which address.

## Development

Start the dev server in background mode:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.
Build the site with `astro build`.

## Layout

| Path                    | What it is                                         |
| ----------------------- | -------------------------------------------------- |
| `docs/`, `blog/`        | The Markdown of the pages, and of the posts        |
| `astro.config.mjs`      | Every option of the site, and Astro's own          |
| `src/content.config.ts` | Declares the content; leave it alone               |
| `src/jaamd.css`         | Colours, fonts and widths (create it when needed)  |
| `src/pages/`            | Pages of the project's own, with their own layout  |

## Writing

- A page of the docs needs no frontmatter: its first `# Heading` is the title.
- A number in front of a file or directory of `docs/` sets the order and stays out
  of the address, which for `02-guide.md` ends in `/guide/`. A directory is a
  chapter, and holds pages alone. The first page opens the docs.
- A post needs a `date`, as `date: 2026-11-22`. The file name is the address,
  without a date in front of it. `blog/index.md` is the text above the list.
- There are no drafts: what is in `docs/` or `blog/` is published.
- Link to another file by its path from the one you are writing, as
  `[Setup](./02-guides/01-setup.md)`. It becomes the address of the page; a link
  to a missing file stops the build.

## Changing the site

Title, logo, navigation, social links, footer and theme are options of `site()`.
Colours, fonts and widths are custom properties in `src/jaamd.css`: restart the dev
server once you create it. The structure of the ready-made pages is fixed: to
change it, set `pages: false` under `docs` or `blog` and write the pages with the
functions of the package.

`site`, in `astro.config.mjs`, is the public address. Until it is set there is no
sitemap and no feed, and `llms.txt` has relative links.

## Documentation

It is installed with the package, in `node_modules/@jaamd/site/docs/`, and
published at https://docs.jaamd.org/site. Read the page for a task before working
on it:

- Pages of the docs: `node_modules/@jaamd/site/docs/01-getting-started/02-pages.md`
- Posts: `node_modules/@jaamd/site/docs/01-getting-started/03-posts.md`
- Frontmatter: `node_modules/@jaamd/site/docs/01-getting-started/04-frontmatter.md`
- Every option: `node_modules/@jaamd/site/docs/03-configuration/01-options.md`
- Languages: `node_modules/@jaamd/site/docs/02-guides/01-languages.md`
- Colours, fonts and widths: `node_modules/@jaamd/site/docs/02-guides/04-styles.md`
- Pages of your own: `node_modules/@jaamd/site/docs/02-guides/05-own-pages.md`
- Deployment: `node_modules/@jaamd/site/docs/01-getting-started/05-deployment.md`
- Markdown syntax: https://docs.jaamd.org/jaamd/getting-started/markdown.md
