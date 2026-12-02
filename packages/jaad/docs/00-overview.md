---
description: JAAD turns a folder of Markdown files into a documentation site.
---

# Overview

**Just Another Astro Docs**: JAAD is an Astro integration that turns a folder
of Markdown files into a documentation site. The folder is the configuration:
there is no sidebar to declare and no route to write.

| In `docs/`                   | On the site                      |
| ---------------------------- | -------------------------------- |
| `01-introduction.md`         | `/`, the opening page            |
| `02-guides/`                 | Guides, a chapter of the sidebar |
| `02-guides/01-setup.md`      | `/guides/setup/`                 |
| `02-guides/02-deployment.md` | `/guides/deployment/`            |
| `03-reference.md`            | `/reference/`                    |

Numbers set the order and leave the URLs, a folder becomes a chapter of the
sidebar, and the `##` and `###` headings of a page become its table of
contents.

- **Navigation** from the file tree: sidebar, chapters, previous
  and next links. See [Pages and structure](01-getting-started/02-pages.md).
- **Search** across every page, built at compile time, with no external
  service. See [Search](02-guides/02-search.md).
- **Languages**, one site per language directory, with a switcher and `hreflang`.
  See [Languages](02-guides/01-languages.md).
- **Themes** for the interface and the code, light and dark. See
  [Themes](03-configuration/23-theme.md).
- **Metadata** for search engines and social cards, and a sitemap.
- **Files for language models and agents**: `llms.txt`, `llms-full.txt` and
  every page as Markdown that reads on its own. See
  [LLMs and agents](02-guides/06-llms.md).

Pages are rendered with [JAAMD](https://docs.jaamd.org/jaamd), so its
Markdown syntax and enhancements come with them.

Start with [Installation](01-getting-started/01-installation.md). Every option is
in [Options](03-configuration/01-options.md).
