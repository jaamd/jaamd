# Repository guide

Documentation and a blog in one site, built with
[@jaamd/site](https://docs.jaamd.org/site): the `docs/` folder becomes pages at `/`,
the `blog/` folder posts at `/blog`. They share the header, the footer, the theme
and the fonts. There are no page components to write: a markdown file is a page,
or a post.

## Development

Start the dev server in background mode:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.
Build the site with `astro build`.

## Layout

| Path                    | What it is                                      |
| ----------------------- | ----------------------------------------------- |
| `docs/`                 | The markdown of the documentation               |
| `blog/`                 | The posts, and `index.md` above their list      |
| `astro.config.mjs`      | Every option of the site, and Astro's own       |
| `src/content.config.ts` | Declares the content; leave it alone            |
| `src/jaamd.css`         | Colours, fonts and widths (create it if absent) |

The options under `docs` and `blog` are each part's own; the others are of the
whole site. The build stops when a page of one would be served inside the other.
Search stays on the docs; `/llms.txt` has a section for each.

The stylesheet is precompiled: it does not bring Tailwind into this project.

`src/pages/` is for pages of your own, which keep their own layout.

## Writing pages

- `npx jaad new "Title of the page"` writes the next numbered page in `docs/`;
  `--chapter guides` puts it in that chapter, made when missing.
- A numeric prefix sets the order and is stripped from the URL:
  `02-guide.md` becomes `/guide/`.
- A folder becomes a chapter. Only one level of nesting is supported,
  per language.
- Link to another page by its file, relative to the one you are writing:
  `[Setup](./02-guides/01-setup.md)`. It becomes the page's URL.
- The first `# Heading` is the page title; `##` and `###` build the table of
  contents.
- The first page in sort order opens at `/`, and its named URL redirects there.

## Writing posts

- `npx jaab new "Title of the post"` writes `blog/title-of-the-post.md`, dated
  today. `--dir` makes a directory with an `index.md`, for images beside it.
- The file name is the address: `hello-world.md` is `/blog/hello-world/`. A
  date in front, as in `2026-11-22-hello-world.md`, is left out of it.
- A post is published when it is in `blog/`: there are no drafts. Keep a post
  elsewhere until it is ready.
- `date` is the only field a post needs. `title`, `description`, `tags`,
  `authors`, `aliases`, `lastUpdated` and `ogImage` are optional.
- `blog/index.md` is the text above the list: its title heads the index.

`/blog/rss.xml` carries the newest posts in full, and needs absolute URLs:
until `site` is set in `astro.config.mjs`, such as `site: "https://example.com"`
beside `integrations`, the build warns and writes no feed.

## Changing the site

Title, logo, navigation, social links, footer and theme are options of `site()`
in `astro.config.mjs`. Colours, fonts and layout widths are CSS custom properties
in `src/jaamd.css`. The structure of the ready-made pages is fixed: when it has to
change, set `pages: false` under `docs` or `blog` and write the pages with the
functions of the package.

## Documentation

The documentation of the package is installed with it, in
`node_modules/@jaamd/site/docs/`. Read the guide for a task before working on it:

- Pages, links and sections: `node_modules/@jaamd/site/docs/01-getting-started/02-pages.md`
- Frontmatter of a page: `node_modules/@jaamd/site/docs/01-getting-started/04-frontmatter.md`
- Posts and their frontmatter: `node_modules/@jaamd/site/docs/01-getting-started/03-posts.md`
- Markdown syntax: https://docs.jaamd.org/jaamd/getting-started/markdown.md
- Languages: `node_modules/@jaamd/site/docs/02-guides/01-languages.md`
- Search: `node_modules/@jaamd/site/docs/02-guides/02-search.md`
- Feed and metadata: `node_modules/@jaamd/site/docs/02-guides/03-feed.md`
- Options, one page each: `node_modules/@jaamd/site/docs/03-configuration/01-options.md`
- Colours, fonts and widths: `node_modules/@jaamd/site/docs/02-guides/04-styles.md`
- Themes: `node_modules/@jaamd/site/docs/03-configuration/13-theme.md`
- Pages of your own, in your layout: `node_modules/@jaamd/site/docs/02-guides/05-own-pages.md`
- Deployment: `node_modules/@jaamd/site/docs/01-getting-started/05-deployment.md`

The same pages are published at https://docs.jaamd.org/site.
