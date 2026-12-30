---
description: The colours of the interface, the Markdown and the code, light, dark or as the reader prefers.
---

# Theme and appearance

The colours of the interface, of the rendered Markdown and of the code blocks.
Every type and default is in [Options](01-options.md).

## `theme`

A theme, by name:

```ts
theme: 'catppuccin',
```

| Name             | Light         | Dark         |
| ---------------- | ------------- | ------------ |
| `default`        | Paper         | GitHub Dark  |
| `catppuccin`     | Latte         | Mocha        |
| `gruvbox`        | Gruvbox Light | Gruvbox Dark |
| `rose-pine`      | Dawn          | Rosé Pine    |
| `rose-pine-moon` | Dawn          | Moon         |
| `dracula`        | Dracula       | Dracula      |
| `nord`           | Nord          | Nord         |
| `one-dark`       | One Dark      | One Dark     |
| `tokyo-night`    | Tokyo Night   | Tokyo Night  |

An unknown name stops the build. For colours of your own, set the
[tokens](../02-guides/04-styles.md#colour-tokens) in `src/jaamd.css`.

### Only the code blocks

A pair of [Shiki themes](https://shiki.style/themes) changes the highlighting and
leaves the interface as it is:

```ts
theme: { light: 'github-light', dark: 'github-dark' },
```

## `appearance`

Unset, the site follows the reader's system, and a switcher in the header keeps
their choice. `'light'` and `'dark'` fix it, and remove the switcher and its
script. It suits a theme with one palette, such as `dracula`, which looks the same
in both modes:

```ts
theme: 'dracula',
appearance: 'dark',
```
