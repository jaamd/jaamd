---
title: 'JAAMD 1.3: a blog in several languages'
date: 2026-12-02
description: JAAB builds one blog per language from the directories under blog/, and jaad new writes the next page of the docs.
---

JAAMD 1.3 gives [JAAB](https://docs.jaamd.org/jaab) the languages JAAD already
had: name the directories under `blog/` after language codes, and each one
becomes a blog of its own. JAAD gets `jaad new`, to add a page from the
terminal.

## One blog per language

```
blog/
  en/
    index.md                    → /blog/
    2026-11-22-hello.md         → /blog/hello/
  it/
    index.md                    → /blog/it/
    2026-11-22-hello.md         → /blog/it/hello/
```

Nothing needs configuring. Two language directories make the blog localised; a
single one counts only when `lang` names it, as `blog/en/` on an English blog
about to be translated. The language that `lang` names keeps the unprefixed
URLs, and the others are below their code.

Each language has exactly the posts in its own directory, with no fallback: a
post written only in English is not listed, nor built, under `/blog/it/`. Each
language also has its own index and pages, its own `rss.xml`, and its own
`llms.txt` and `llms-full.txt`.

Two posts are translations of each other when their slugs match, the date in
front left out. To translate the URL too, give both the same `translationKey`:

```
blog/en/2026-11-22-setup.md          → /blog/setup/
blog/it/2026-11-22-installazione.md  → /blog/it/installazione/
```

The switcher in the header leads to a post's translation, or to the index of a
language without one, never to a page that would 404. Each page is in its own
language: `<html lang>`, the dates, the interface, the feed it links, and the
`hreflang` links to its real translations. See
[Languages](https://docs.jaamd.org/jaab/guides/languages).

### When detection guesses wrong

Directories of posts named `it/` and `id/` would be read as two languages. The
new [`locales`](https://docs.jaamd.org/jaab/configuration/locales) option turns
detection off:

```ts
jaab({ title: 'My blog', locales: false })
```

or pins the languages, so that a translation still under way stays
unpublished:

```ts
jaab({ title: 'My blog', locales: ['en', 'it'] })
```

`jaab new` tells languages from folders of posts as the build does, and asks
for the post's language when `blog/` holds only language directories:

```sh
npx jaab new "Ciao" --lang it
```

### Beside the docs

The docs and the blog keep languages of their own: docs in English alone sit
beside a blog in English and Italian, and neither gets the other's switcher
entries.

## `jaad new`

```sh
npx jaad new "Deployment"
npx jaad new "Themes" --chapter guides
```

It writes a page numbered after the last page or chapter of its folder, with
its title as the heading. `--chapter` finds a chapter by its name in the URL,
`guides` for `02-guides/`, and makes the next one when there is none; `--lang`
picks the language in docs of several, and `--docs-dir` points it at another
directory. It refuses a title that would take the URL of a page already there.
See [Adding a page](https://docs.jaamd.org/jaad/getting-started/pages#adding-a-page).

## Fixes

- Hidden entries, such as `.DS_Store` or a `.drafts/` directory, no longer
  stop a localised build, and are not read.
- `getPosts()` finds a language's posts whatever the case of its code, as
  `pt-BR` or `pt-br`.
- The structured breadcrumb of a docs page names its section, as the visible
  one does.
- A mixed docs tree's error names the section's own directory, not always
  `docs/`.

## The documentation

The docs are reorganised: the Markdown syntax is under Getting Started, JAAD's
themes are part of [Styles](https://docs.jaamd.org/jaad/guides/styles), and
JAAB's migration guide is part of
[Posts](https://docs.jaamd.org/jaab/getting-started/posts). The old URLs
redirect.

## Upgrading

JAAD needs no change. A blog in one language is affected only when its posts
sit in directories named like languages: keep them folders of posts with
`locales: false`. A [layout](https://docs.jaamd.org/jaab/guides/layout) of your
own now gets the page's `locale` and its `alternates`, and `getPosts()` takes a
language; a layout written for 1.2 works as it is. The upgrading pages of
[JAAB](https://docs.jaamd.org/jaab/upgrading) and
[JAAD](https://docs.jaamd.org/jaad/upgrading) list every change.

## Read more

- [Languages in JAAB](https://docs.jaamd.org/jaab/guides/languages)
- [Languages in JAAD](https://docs.jaamd.org/jaad/guides/languages)
- [`locales`](https://docs.jaamd.org/jaab/configuration/locales)
