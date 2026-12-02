---
description: How the files in docs/ become pages, chapters, sections and URLs.
---

# Pages and structure

Every Markdown file in `docs/` is a page. Its place in the folder sets its URL
and its place in the navigation; nothing else needs configuring.

```
docs/
  01-introduction.md     → /
  02-guides/             → sidebar chapter "Guides"
    01-setup.md          → /guides/setup/
    02-deployment.md     → /guides/deployment/
  03-reference.md        → /reference/
```

The same tree builds the sidebar, the mobile menu, the line above each title and the
previous and next links.

## Rules

- A numeric prefix sets the order and is removed from the URL. Files without
  one sort after the numbered files. Files with the same number sort by name.
- A folder becomes a chapter. Only one folder level is supported. A folder
  without a prefix sorts by the number of its first page: with
  `guides/03-setup.md` first, the chapter sits where a `03-` file would.
- The first `# Heading` is the page title.
- The `##` and `###` headings make the page's table of contents. Wrap headings
  in `<div data-toc-ignore>` to leave them out.
- Removing the prefixes must leave every page and chapter with a unique path.

Invalid nesting and duplicate paths stop the build and name the conflicting
files.

## Adding a page

`jaad new` writes one, numbered after the last page or chapter of its folder,
with its title as the heading:

```bash
npx jaad new "Deployment"
npx jaad new "Themes" --chapter guides
```

`--chapter` finds a chapter by its name in the URL, `guides` for
`02-guides/`, and makes the next one when there is none. It writes in `docs/`
and does not read the config: pass another
[`docsDir`](../03-configuration/09-docsDir.md), or a section's `dir`, as
`--docs-dir`. In docs of several [languages](../02-guides/01-languages.md),
pass the page's as `--lang it`. It refuses a title that would take the URL of
a page already in the folder.

## The opening page

The file that sorts first opens the documentation at
[`routeBase`](../03-configuration/10-routeBase.md), which is `/` by default. Its
browser title is the site name alone, and its own slug redirects to it: with
`routeBase: "/docs"`, `01-introduction.md` opens at `/docs/`, and
`/docs/introduction/` redirects there.

## Linking between pages

Link to another page by its file, relative to the one you are writing:

```markdown
See [Deployment](./02-guides/02-deployment.md#hosting).
```

JAAD turns the link into the page's URL, so it also works on GitHub and in an
editor. A link to a file that does not exist stops the build.

## Sections

A larger site can split its documentation into sections, each from a directory
of its own, with its own chapters and sidebar group. The rules above apply
inside each one. See [`sections`](../03-configuration/11-sections.md).

## Overriding the file tree

[Frontmatter](03-frontmatter.md) renames a page or moves it
without renaming the file:

```markdown
---
title: Images & Videos
label: Media
order: 5
---
```

## More than one language

Directories named after language codes turn the tree into one site per
language, and the rules above then apply inside each of them. With sections,
every section holds the same language directories. See
[Languages](../02-guides/01-languages.md).

## Markdown

Pages are rendered with [JAAMD](../../../astro/docs/00-overview.md): alerts,
code tabs, tables of contents and spoilers are written as described in
[Markdown syntax](../../../astro/docs/01-getting-started/02-markdown.md).
