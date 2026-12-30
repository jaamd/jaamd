---
description: The logo, the links and the icons of the header, and the text of the footer.
---

# Header and footer

What surrounds every ready-made page. The paths of these options get Astro's
`base`, so they keep working below a subpath. Every type and default is in
[Options](01-options.md).

## `logo`

An image in place of the site name, which stays as its alternative text:

```ts
logo: '/logo.svg',
```

It is a file of `public/` or an `http(s)` URL: a path to a source file, such as
`./src/logo.svg`, stops the build. The header keeps its height: for a taller
logo, raise `--site-header-height` in
[`src/jaamd.css`](../02-guides/04-styles.md#layout-tokens).

## `homeLink`

Where the site name, or the logo, leads. It is `/` when unset; for documentation
inside a larger site, point it at the home of that site:

```ts
homeLink: 'https://example.dev',
```

## `nav`

Text links, in order. On narrow screens they move to the menu:

```ts
nav: [
    { label: 'Docs', href: '/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'API', href: 'https://api.example.dev' },
],
```

A link to another site opens in a new tab.

## `social`

Icon links, by name. Unset, the header links the repository, from the git
remote, with its forge's icon.

A URL is enough for the names with an icon of their own: `github`, `gitlab`,
`codeberg`, `gitea`, `forgejo`, `bitbucket` and `sourcehut`. For anything else,
an object gives the label and the icon, as an inline SVG:

```ts
social: {
    github: 'https://github.com/me/repo',
    forum: {
        href: 'https://forum.example.dev',
        label: 'Forum',
        svg: '<svg viewBox="0 0 24 24">...</svg>',
    },
},
```

An entry for the forge replaces the link found in git. Without `svg`, a name with
no icon of its own shows its label as text.

## `footer`

The footer, as a line of HTML; `false` removes it.

```ts
footer: '© 2026 Me · <a href="/privacy/">Privacy</a> · :feed · :credit',
```

Two placeholders stand for a link:

- `:credit` is the "Built with" credit, which names JAAD, JAAB or both;
- `:feed` is the feed of the blog, in the page's language or else in the default
  one. It is nothing on a site without a feed.

Unset, the footer is the credit, followed by the feed when there is one.
