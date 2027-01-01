---
description: The blocks JAAMD adds to CommonMark and GitHub Flavored Markdown, each with its result.
keywords: [alerts, asides, code tabs, steps, file tree, toc, spoilers, directives]
---

# Markdown syntax

JAAMD extends [CommonMark](https://commonmark.org/help/) and
[GitHub Flavored Markdown](https://github.github.com/gfm/) with the blocks
below. Each one is shown as you write it, then as it renders. Every one of them
can be turned off with the
[`features` option](../04-configuration/04-features.md).

## Alerts

GitHub-style blockquote alerts, in five types: `NOTE`, `TIP`, `IMPORTANT`,
`WARNING` and `CAUTION`.

```markdown
> [!NOTE]
> Useful information the reader should know.

> [!WARNING]
> Urgent information needing immediate attention.
```

> [!NOTE]
> Useful information the reader should know.

> [!WARNING]
> Urgent information needing immediate attention.

As on GitHub, the marker is the first line of the blockquote, alone on it.
`> [!NOTE] Some text` stays a plain blockquote.

## Asides

The asides of [Starlight](https://starlight.astro.build/guides/authoring-content/#asides),
drawn as alerts: `:::note`, `:::tip`, `:::caution` and `:::danger`. The text in
brackets is an optional title, which alerts cannot have.

```markdown
:::note
Useful information the reader should know.
:::

:::tip[Did you know?]
A title can hold `code` and _emphasis_.
:::
```

:::note
Useful information the reader should know.
:::

:::tip[Did you know?]
A title can hold `code` and _emphasis_.
:::

Each aside keeps the colour it has in Starlight, so `caution` is not the same in
the two syntaxes:

| Aside        | Looks like the alert |
| ------------ | -------------------- |
| `:::note`    | `> [!NOTE]`          |
| `:::tip`     | `> [!TIP]`           |
| `:::caution` | `> [!WARNING]`       |
| `:::danger`  | `> [!CAUTION]`       |

Starlight's `{icon="…"}` is ignored: the icon is the one of the alert. A plugin
of your own that renders `:::note` comes first.

## Code tabs

Group several code blocks into a tabbed panel. The text after the language is
the tab label; it falls back to the language, then to `Tab N`. Annotations
after the label, such as `{1,3}` or `title="app.js"`, stay on the code block
for the highlighter: `bash npm {2}` is the tab "npm".

Text between the code blocks goes in the panel of the block above it, so a tab
can carry a note. Text before the first block stays above the tabs.

````markdown
:::code-tabs

```bash npm
npm install
```

```bash pnpm
pnpm install
```

:::
````

:::code-tabs

```bash npm
npm install
```

```bash pnpm
pnpm install
```

:::

### Synced tabs

Groups with the same `sync` key change tab together: a reader who picks `pnpm`
once sees it in all of them. Tabs are matched by label, and a group without that
label stays as it is. The choice lasts until the page is left.

````markdown
:::code-tabs{sync="pm"}

```bash npm
npm install
```

```bash pnpm
pnpm install
```

:::
````

## Steps

A `:::steps` block draws a numbered list as a sequence. Each step can hold code,
images and the other blocks.

````markdown
:::steps

1. Install the package:

    ```bash
    npm install
    ```

2. Start the server.

:::
````

:::steps

1. Install the package:

    ```bash
    npm install
    ```

2. Start the server.

:::

The numbers are those of the list, so one that starts from `3.` does here too. A
block without a numbered list stays as it is.

With a `:::` block inside a step, write the outer one with four colons, `::::steps`
and `::::`: some parsers would otherwise end it where the inner one ends.

## File trees

A `:::file-tree` block draws a nested list as files and folders.

```markdown
:::file-tree

- **astro.config.mjs** the integration goes here
- package.json
- src/
    - content/
        - 01-welcome.md
        - …
- public/

:::
```

:::file-tree

- **astro.config.mjs** the integration goes here
- package.json
- src/
    - content/
        - 01-welcome.md
        - …
- public/

:::

- A name that ends in `/`, or has entries of its own, is a folder.
- A name in bold is highlighted.
- What follows the name is a comment. A name with spaces goes in backticks.
- `…` or `...` stands for the entries left out.

To change the icons, see [File tree icons](../03-styling/01-variables.md#file-tree-icons).

## Table of contents

A `:::toc` block wraps the list you write in a navigation landmark. Nothing is
generated: entries, order, wording and depth are whatever the Markdown says.
The text in brackets is an optional title.

```markdown
:::toc[On this page]

- [Alerts](#alerts)
- [Code tabs](#code-tabs)

:::
```

:::toc[On this page]

- [Alerts](#alerts)
- [Code tabs](#code-tabs)

:::

A `-` list loses its bullets, `1.` keeps the numbers. Entries are plain anchors
and navigate with JavaScript disabled; with it, the entry whose section is on
screen is marked `aria-current="location"`. The title is a `<p>`, so it stays
out of `getHeadings()` and has no anchor.

### Writing the anchors

Heading ids come from Astro, slugged with
[`github-slugger`](https://github.com/Flet/github-slugger):

| Heading                  | Anchor                                                                   |
| ------------------------ | ------------------------------------------------------------------------ |
| `## Getting started`     | `#getting-started`                                                       |
| `## Details / accordion` | `#details--accordion` (one dash per space, the `/` dropped between them) |
| `## What's new?`         | `#whats-new` (punctuation removed, not replaced)                         |
| `## snake_case`          | `#snake_case` (underscores survive)                                      |
| a second `## Setup`      | `#setup-1`                                                               |

The client script follows the same rules, so ids match for Markdown that never
went through Astro's pipeline (`set:html`, HTML from a CMS).

With a sticky header, raise `--jaamd-scroll-margin-top` (default `80px`).

> [!NOTE]
> `:::toc` needs the directive syntax, on by default. With
> `features: { toc: false }` the block degrades to a plain `<div>`: list and
> links intact, unstyled.

## Spoilers

Text hidden until the reader activates it, inline or as a block. Spoilers are
reachable from the keyboard. Once revealed, a spoiler stays open, and its
links and text work as anywhere else; it hides again on reload. Without
JavaScript, spoilers are shown.

```markdown
The answer is :spoiler[42].

:::spoiler
A whole paragraph, hidden.
:::
```

The answer is :spoiler[42].

:::spoiler
A whole paragraph, hidden.
:::

In HTML you write yourself, the class is `jaamd-spoiler`.

## Details

`<details>` is plain HTML. JAAMD styles it and animates it open and closed, in
CSS alone.

```html
<details>
    <summary>Why is the sky blue?</summary>
    Shorter wavelengths scatter more.
</details>
```

<details>
    <summary>Why is the sky blue?</summary>
    Shorter wavelengths scatter more.
</details>

## Keys, highlights and definitions

`<kbd>`, `<mark>` and `<dl>` have no Markdown syntax of their own. Written in
HTML, they are styled too:

```html
Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to copy the <mark>highlighted</mark> text.
```

Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to copy the <mark>highlighted</mark> text.

## Without writing anything

Some enhancements need no syntax. Every heading gets an anchor link, every code
block a copy button, every image a lightbox, and every table a scroll container
on narrow screens. See [Client script](../02-usage/02-client.md).
