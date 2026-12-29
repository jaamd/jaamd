---
description: One site per language, from language directories under docs/ and blog/.
keywords: [i18n, locales, translation, hreflang]
---

# Languages

Name the directories directly under `docs/`, or under `blog/`, after language
codes, and there is one site per language, with a switcher in the header:

```
docs/
  en/
    01-introduction.md      → /
    02-guides/
      01-setup.md           → /guides/setup/
  it/
    01-introduzione.md      → /it/
    02-guide/
      01-installazione.md   → /it/guide/installazione/
```

The posts follow the same rule. With the blog at `routeBase: '/blog'`:

```
blog/
  en/
    index.md                → /blog/
    2026-11-22-hello.md     → /blog/hello/
  it/
    index.md                → /blog/it/
    2026-11-22-hello.md     → /blog/it/hello/
```

Nothing needs configuring. With one language, or with no language directory at
all, nothing changes. The docs and the blog have languages of their own: docs in
English alone keep their pages beside a blog in English and Italian, and neither
gets the other's switcher entries.

## Detection

A directory is a language directory when its name is an ISO 639-1 language,
optionally with a script and a region: `it`, `pt-BR`, `zh-Hans`. A
three-letter directory such as `api` never is.

**Two directories make the tree localised.** A single one counts only when
[`lang`](../03-configuration/04-lang.md) names it: `docs/en/` with `lang: 'en'`
is a first language about to be translated, while on an English site a lone
`docs/it/` stays a chapter, and a lone `blog/it/` a folder of posts.

A language directory with no Markdown in it, as a translation not yet started,
is left out: it has no pages and no entry in the switcher. It still counts
towards the two that make the tree localised, so the other languages keep
their URLs when it gets its first page.

Once the tree is localised, every entry in it has to be a language directory,
the blog's `index.md` included: each language has its own. Hidden entries, such
as `.DS_Store`, do not count. A stray one stops the build and is named:

```
jaamd: mixed documentation tree
  docs/guides is not a locale, but en, it are
Move every page under a locale directory, or set docs.locales: false.
```

When detection guesses wrong, set [`locales`](../03-configuration/19-locales.md).

The nesting limit of the docs applies inside each language, not to the tree as a
whole: `it/guides/setup.md` is a chapter inside Italian, and still only one
level.

## The default language

`lang` names the language that keeps the unprefixed URLs. The others are below
their code, after `routeBase`:

| English         | Italian            |
| --------------- | ------------------ |
| `/guides/`      | `/it/guides/`      |
| `/blog/`        | `/blog/it/`        |
| `/blog/page/2/` | `/blog/it/page/2/` |
| `/blog/rss.xml` | `/blog/it/rss.xml` |

Adding a second language changes none of the URLs. `lang` must match one of the
directories. An alias of a post is below its language: `aliases: [old]` on an
Italian post redirects `/blog/it/old/`.

## Pairing translations

Two pages are translations of each other when their slugs match:
`en/guides/setup.md` and `it/guides/setup.md` are both `guides/setup`, and
`en/2026-11-22-hello.md` and `it/2026-11-22-hello.md` are both `hello`, without
the date.

To translate the URLs too, give both files the same `translationKey`:

```markdown
---
translationKey: setup
---
```

```
docs/en/02-handbook/01-setup.md        → /handbook/setup/
docs/it/02-guida/01-installazione.md   → /it/guida/installazione/
```

With the key the two link to each other in the switcher and in `hreflang`;
without it neither would know the other existed. Two pages of one language
claiming the same key stop the build.

## Untranslated pages

Each language has exactly the pages in its own directory. There is no fallback:
a page that exists only in English is not built under `/it/`, and is not in the
Italian sidebar, index, feed, search or `llms.txt`.

The switcher accounts for this. On a page with no counterpart in a language, it
links to that language's opening page, or to its index of the blog, rather than
to a URL that would 404.

## The switcher

It sits next to the theme switcher, with the current language's flag and code,
and each language's own name in the menu. The flag comes from the region, as in
`pt-BR`, or else from the language's usual one; a language with none shows its
code alone.

## Metadata

| Tag                      | Value                                   |
| ------------------------ | --------------------------------------- |
| `<html lang>`            | The page's language                     |
| `og:locale`              | The page's language                     |
| `og:locale:alternate`    | Every language that has this page       |
| `<link rel="alternate">` | `hreflang` per translation, `x-default` |

`hreflang` links need Astro's [`site`](../01-getting-started/05-deployment.md).
Frontmatter is per file, so it is written in the file's language. Each language
has its own search index, its own feed, which its pages link, and its own
`llms.txt`, as `/it/llms.txt`.

## The interface

The interface of the ready-made pages follows each page's language. For the
languages it has, and to change its strings, see
[`ui`](../03-configuration/15-ui.md).

## Writing in a language

`jaad new` and `jaab new` do not read the config. When the directory holds only
language directories, they need the page's language, and stop without one:

```bash
npx jaad new "Installazione" --lang it
npx jaab new "Ciao" --lang it
```
