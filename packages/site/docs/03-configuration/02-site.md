---
description: The name, the description, the language and the authors of the site, and tags of yours in the head of its pages.
---

# The site

What the docs and the blog share, besides the
[header and the footer](03-header-and-footer.md) and the [theme](05-theme.md).
Every type and default is in [Options](01-options.md).

## `title`

The name of the site, the one option with no default:

```ts
site({
    title: 'My Project',
    docs: {},
})
```

The header shows it, unless a [`logo`](03-header-and-footer.md#logo) takes its
place. Every browser title ends with it, as `Setup | My Project`; that of the
docs' opening page is the site name alone, and so is that of the blog's index
without a `blog/index.md` to give it another. It also names the site in the
social metadata, in `llms.txt` and in the feed.

## `description`

What the site is about, in a sentence:

```ts
description: 'The command line and SDK of Acme, with guides and a reference.',
```

Unset, it is the `description` of `package.json`.

It is the line under the title of `llms.txt`, the description of the feed, and
the description metadata of a page that has none in its
[frontmatter](../01-getting-started/04-frontmatter.md#metadata) and no first
paragraph to take it from.

## `lang`

The language of the pages, as a tag such as `it` or `pt-BR`:

```ts
lang: 'it',
```

It is the `lang` of every page, the `og:locale` of the metadata and the language
of the interface: [`ui`](06-ui.md) has the languages it is written in.

With one directory per language under `docs/` or `blog/`, `lang` names the one
served without a prefix, and has to be one of them: with `lang: 'en'`, `/guide/`
is English and `/it/guide/` Italian. See
[Languages](../02-guides/01-languages.md).

## `authors`

The people who write the site, by key:

```ts
authors: {
    ada: { name: 'Ada Lovelace', url: 'https://example.dev/ada' },
    grace: { name: 'Grace Hopper' },
},
```

A [page](../01-getting-started/04-frontmatter.md#authors) or a
[post](../01-getting-started/03-posts.md#frontmatter) names them in its
frontmatter, as `authors: [ada, grace]`. A name with a `url` is a link, and the
`url` also reaches the page's metadata. A string that is not a key is a name:
`authors: Grace Hopper` needs no entry here.

### A default author

`author`, under `docs` or under `blog`, is the key of whoever wrote the pages
that name nobody:

```ts
blog: { author: 'ada' },
```

Every post is by Ada Lovelace unless its frontmatter names someone else. One with
`authors: []` names nobody, even then.

## `head`

Tags for the `<head>` of every ready-made page:

```ts
head: [
    { tag: 'script', attrs: { src: '/analytics.js', defer: true } },
    { tag: 'meta', attrs: { name: 'google-site-verification', content: '...' } },
    { tag: 'script', content: 'window.dataLayer = window.dataLayer || []' },
],
```

A page of your own has them in its layout.
