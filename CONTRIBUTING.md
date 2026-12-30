# Contributing

Install [Node.js 24.12 or newer](https://nodejs.org/) and [pnpm 12](https://pnpm.io/), then:

```bash
pnpm install
```

`pnpm install` builds `@jaamd/core`, which the other packages read compiled,
and what `@jaamd/astro` and `@jaamd/react` serve from it. After changing core's
sources, build again with `pnpm build`.

Before opening a pull request, run the same checks as CI:

```bash
pnpm format:check && pnpm lint && pnpm check
pnpm test
pnpm test:build      # builds each fixture, the site and the docs, and asserts on their output
pnpm test:consumer   # installs the packed tarballs into throwaway projects
```

Each check runs per package as well, for example `pnpm --filter @jaamd/site test`.

A test goes in the cheapest tier that can see the bug:

- A unit test for logic: `tests/unit` in `@jaamd/site`, `tests/*.test.ts` in the others.
- `tests/build` for what a build writes. A project needing its own configuration is built from inline config, with `tests/build/helpers.mjs` in `@jaamd/site`.
- `tests/consumer` only for what shows up when the packed tarball is installed: resolution, the files shipped, the conventions read from a project.

What the tests of several packages use is in `tests/`, at the root.

## Documentation

Each package's documentation is the Markdown in its `docs/` folder, published
with it: `packages/astro/docs/` for JAAMD, `packages/react/docs/` for JAAMD in
React, `packages/site/docs/` for JAAD and JAAB. The
`docs/` project renders them as docs.jaamd.org, one section each: preview it
with `pnpm --filter docs dev`. What React shares with Astro is documented once,
in JAAMD's.
Link between pages by file, relative to the page you are writing, even across
packages; the build fails on a link to a file that does not exist.

An option has a row in the first page of its package's `configuration` chapter,
with its type and default, and its examples in a page of that chapter: one for
each option, or in `@jaamd/site` one for each subject. A page that moves gets an
entry in `MOVED`, in `docs/worker.ts`, so its old address redirects.

The `site/` project is jaamd.org, the landing page with the live editor: preview
it with `pnpm --filter site dev`. Its `public/_redirects` sends the old
`jaamd.org/docs/...` addresses to docs.jaamd.org. jaamd.org deploys from `main`; docs.jaamd.org
documents what is on npm, so it deploys from the release tags. To ship a fix to
the documentation alone, run the `Deploy docs` workflow by hand on `main`.

## The layers of `@jaamd/site`

Three layers, each knowing only the ones below it:

1. **Markdown**: `core`, `astro` and `react`. Plugins, styles and themes, with no
   notion of docs or of a blog.
2. **Content**: `packages/site/src/content/`. The collections, the functions a
   project writes its own pages with, and every file that is not a page: the
   feed, the search index, `llms.txt`, the Markdown, the cards. No components but
   `Meta.astro`, no styles, no fonts. The linter refuses an import from the
   layer above.
3. **The ready-made site**: `packages/site/src/shell/`. Pages, header, footer,
   search and themes, written with the same functions a project uses. A site sets
   its colours, fonts and widths; it does not replace its parts. A request for
   another structure is a page of the project's own, with `pages: false`.

The integration, in `packages/site/src/setup/` and beside it, puts them together.
What a project may import is the `exports` of the package: nothing else is public.

## Themes

A theme is a directory under `packages/core/src/themes/<slug>/` plus one entry in
`packages/core/src/themes/index.ts`. Themes are welcome as pull requests.

The CSS is generated. You write a palette; the build of `@jaamd/core` writes
`index.css` and, for a single-palette theme, `dark.css` under `dist/`. The
build of `@jaamd/astro` writes a stylesheet importing each of them into its own
`dist/`, and the build of `@jaamd/react` copies them. Nothing under `dist/` is
committed.

### 1. Write `palette.js`

Fourteen colours per palette. A `dual` theme has both `light` and `dark`, the
others one of the two.

```js
export default {
    dark: {
        recessed: '#21222c', // below the background: code-tab header
        base: '#282a36', // the background itself
        surface: '#44475a', // raised: code, table rows, spoilers
        overlay: '#6272a4', // borders and rules
        text: '#f8f8f2',
        bright: '#ffffff', // headings, strong

        primary: '#bd93f9',
        primaryLight: '#ff79c6',
        accent: '#8be9fd', // emphasis

        alert: { note: '#8be9fd', tip: '#50fa7b', important: '#bd93f9', warning: '#f1fa8c', caution: '#ff5555' },
    },
}
```

Most palettes document these levels already: Catppuccin has
`mantle/base/surface0/overlay0/text`, Gruvbox the `bg0_h/bg0/bg1/bg2`, Rosé Pine
`base/surface/muted`, Tokyo Night `bg_dark/bg/bg_highlight/comment`.

Where a palette wants a token off the recipe, add it under `overrides`:

```js
    overrides: { 'blockquote-fg': '#6272a4' },
```

### 2. Declare it

Add an entry to `packages/core/src/themes/index.ts` with the directory name as `slug` and a
readable `name`, plus:

| `mode`               | The palette is                        | `shiki`           |
| -------------------- | ------------------------------------- | ----------------- |
| `"light"` / `"dark"` | one palette, applying in both modes   | one theme name    |
| `"dual"`             | two palettes, `:root` and `html.dark` | `{ light, dark }` |

### 3. Generate and check

```bash
pnpm build
pnpm --filter @jaamd/core --filter @jaamd/astro test
```

The build stops at a colour the palette lacks, naming the variable that needs it.
The tests name a Shiki theme that does not exist, and a variable no theme can set.

## Translating the interface

The ready-made pages of `@jaamd/site` have interface strings of their own, separately from
the Markdown written by its users. English is the canonical catalogue; every other catalogue must
contain exactly the same keys.

To contribute another language:

1. Copy `packages/site/contributing/ui-locale.template.ts` to
   `packages/site/src/content/ui/<language>.ts`, using a lowercase ISO 639-1 language
   code for the filename, and import `UiCatalog` from `'../ui.ts'` in the copy.
2. Rename `UI_LOCALE` to a language-specific constant and translate every
   value. Do not leave empty strings.
3. Import the catalogue in `packages/site/src/content/ui.ts` and add its language code
   to `UI_CATALOGS`.
4. Add the language to the list in `packages/site/docs/03-configuration/06-ui.md`.
   The tests check every registered catalogue for missing or empty strings.
5. Run the checks above.

Translate meaning rather than individual words. Keep labels concise, preserve
punctuation where it carries meaning, and remember that keys such as
`breadcrumb.label`, `nav.*`, `search.label`, and `theme.toggle` are also read
by assistive technology. Keyboard hints such as `search.open` and
`search.navigate` should remain short verbs.

Regional locales automatically inherit their base language. A catalogue for
`pt`, for example, also supplies the defaults for `pt-BR`; users can still
override either locale with the `ui` option.

## Releasing

Every package is released together, at one version, from a clean `main`:

```bash
node scripts/release.mjs 1.0.0
git push origin HEAD v1.0.0
```

- The script stops unless `main` is checked out, clean and level with
  `origin/main`, and the tag exists neither locally nor on `origin`. It sets the
  version of every package, commits, and creates the `v<version>` tag.
- The tag deploys docs.jaamd.org and runs
  [`publish.yml`](/.github/workflows/publish.yml), which tests the whole
  workspace and publishes with provenance, in dependency order: core, astro,
  react, site, create.
- A private package gets the version but is not published, and a public
  package that depends on a private one stops the release before anything is
  published.
- A package already on npm at that version is skipped, so running the workflow
  again from the tag finishes a release that failed halfway.
- A version with a suffix, such as `1.0.0-rc.1`, is published under the `next`
  dist-tag, the others under `latest`.
- `@jaamd/create` installs `@jaamd/site` at its own version.
- A prerelease tag does not deploy docs.jaamd.org, which documents `latest`.

A new package cannot be published by the workflow at first: npm sets up a
trusted publisher only for a package that exists. Publish a `0.0.0`
placeholder by hand, with no code and a one-line README, then add its trusted
publisher on npmjs.com as the other packages have it (repository
`jaamd/jaamd`, workflow `publish.yml`, environment `npm`), and release within
two days, before the configuration expires. Deprecate the placeholder once the
first real version is out.
