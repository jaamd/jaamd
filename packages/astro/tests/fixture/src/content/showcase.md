This page is rendered with JAAMD, and exercises every component it ships. What
you see below is the integration's own output.

:::toc[Components]
- [Installation](#installation)
- [Themes](#themes)
- [Table of contents](#table-of-contents)
- [Alerts](#alerts)
- [Asides](#asides)
- [Code tabs](#code-tabs)
- [Copy buttons](#copy-buttons)
- [Heading links](#heading-links)
- [Image lightbox](#image-lightbox)
- [Details](#details)
- [Spoilers](#spoilers)
- [Steps](#steps)
- [File trees](#file-trees)
- [Tables](#tables)
- [Typography scale](#typography-scale)
    - [Third level](#third-level)
    - [Fourth level](#fourth-level)
    - [Fifth level](#fifth-level)
    - [Sixth level](#sixth-level)
:::

---

## Installation

```bash
npx astro add @jaamd/astro
```

Then wrap your content, and everything below this line is what you get.

```astro
---
import MarkdownContent from '@jaamd/astro/components'
---

<MarkdownContent>
    <slot />
</MarkdownContent>
```

---

## Themes

JAAMD's own palette follows your system, light or dark, and the package ships
presets to replace it. Syntax colours follow too: with a dual Shiki theme, each
token carries both colours and the switch is pure CSS.

```css
@import '@jaamd/astro/default.css';
@import '@jaamd/astro/themes/nord.css';
```

A theme declares fourteen colours and everything else derives from them. Adding
one is a directory with a `palette.js` and a manifest entry.

---

## Table of contents

The block above is Markdown you write yourself: nothing is generated, so the
entries, their order and their depth are yours. The label becomes the title, and
the entry whose section is on screen is marked as current.

```markdown
:::toc[Components]
- [Alerts](#alerts)
- [Code tabs](#code-tabs)
    - [Nested entries work too](#nested-entries-work-too)
:::
```

Anchors come from Astro's heading ids, slugged with `github-slugger`: one dash
per space, punctuation dropped, underscores kept.

---

## Alerts

> [!NOTE]
> This is a note alert.

> [!WARNING]
> This is a warning alert.

> [!IMPORTANT]
> This is an important alert.

> [!TIP]
> This is a tip alert.

> [!CAUTION]
> This is a caution alert.

---

## Asides

:::note
This is a note aside.
:::

:::tip[Did you know?]
An aside can have a title, with `code` in it or not.
:::

:::caution
This is a caution aside, yellow as in Starlight.
:::

:::danger[Before you run `rm -rf`]
This is a danger aside.
:::

---

## Code tabs

Several code blocks in one tabbed panel. The text after the language is the tab
label; arrows move between tabs, and each panel is focusable so wide samples can
be scrolled by keyboard.

:::code-tabs
```js JavaScript
console.log('Hello from JavaScript!')
```

```ts TypeScript
const msg: string = 'Hello from TypeScript!'
console.log(msg)
```

```py Python
print("Hello from Python!")
```
:::

---

## Copy buttons

Every fenced block gets one, top right on hover.

```ts
export function hello(name: string): string {
    return `Hello, ${name}!`
}
```

---

## Heading links

Hover or focus any heading on this page to reveal the anchor icon. It links to
that section. All six levels have one, and an anchored heading comes to rest
`--jaamd-scroll-margin-top` below the top of the window.

### Headings that mention frontmatter

Get their anchor at build time too.

---

## Image lightbox

Click the image to open it full screen. Press **Esc**, click the backdrop or the
✕ button to close.

![Astro logo](https://astro.build/assets/press/astro-logo-light-gradient.svg)

---

## Details

<details>
<summary>Click to expand</summary>

The height is animated on open and close. Any Markdown goes inside, lists and
code included.

```js
console.log('Inside an accordion!')
```

</details>

<details open>
<summary>This one starts open</summary>

And it animates on the way out too.

</details>

---

## Spoilers

Click the blurred text, or focus it with <kbd>Tab</kbd> and press
<kbd>Enter</kbd>, to reveal it:

:spoiler[The butler did it.]

---

## Steps

::::steps
1. Install the package:

    ```bash
    npx astro add @jaamd/astro
    ```

2. Wrap your content in `<MarkdownContent>`.

    :::tip[One wrapper is enough]
    Put it in the layout of your pages.
    :::

3. Start the server.
::::

---

## File trees

:::file-tree
- **astro.config.mjs** the integration goes here
- package.json
- src/
    - content/
        - 01-welcome.md
        - …
- public/
:::

---

## Tables

Wrapped in a scroll container, so a wide table never pushes the page sideways.

| Component         | Trigger          | Notes                    |
| ----------------- | ---------------- | ------------------------ |
| Table of contents | `:::toc`         | Marks the entry in view  |
| Alerts            | `> [!NOTE]`      | Five variants            |
| Asides            | `:::note`        | Four variants, titled    |
| Code tabs         | `:::code-tabs`   | Keyboard navigable       |
| Copy buttons      | any `pre`        | Resets after 2 s         |
| Heading links     | `h1`–`h6`        | Links to the section     |
| Image lightbox    | any `img`        | Backdrop + Esc to close  |
| Details           | `<details>`      | Animated in CSS          |
| Spoilers          | `:spoiler[text]` | Click or Enter to reveal |
| Steps             | `:::steps`       | Numbered by the list     |
| File trees        | `:::file-tree`   | Icons set in CSS         |

---

## Typography scale

Every construct that carries a `--jaamd-font-size-*` token, so the whole scale
can be checked at once. Set `--jaamd-font-size` on an unlayered `:root` and all
of this moves together; set one per-element token and only its own rows move.

### Third level

#### Fourth level

##### Fifth level

###### Sixth level

A paragraph, for the baseline size, with some `inline code` in it and a
[link](https://example.com) for good measure.

- A tight list item
- Another one, with `code` inside it
    - And a nested one

1. A tight ordered item
2. Followed by a loose list, whose items are wrapped in paragraphs:

- Loose items are `<li><p>…</p></li>`, so they read the paragraph token
  rather than the list one.

- Tight items carry no `<p>`, so they read the list token instead.

> A blockquote's first paragraph.
>
> And a second one. Both follow the blockquote's own size, not the paragraph
> token: the block that owns a token governs what is inside it.

Footnotes sit in their own block with their own size,[^1] paragraphs and list
items included.[^2]

[^1]: The first note.

[^2]: The second one, with `code` in it.
