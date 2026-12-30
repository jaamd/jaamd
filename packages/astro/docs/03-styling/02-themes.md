---
description: Eight theme presets for JAAMD, and dual light and dark code themes.
---

# Themes

A theme is a palette for the `--jaamd-*` variables, paired with a Shiki theme
for the code blocks.

## Theme presets

Eight presets restyle the `--jaamd-*` palette to match popular editor colour
schemes. A **dual** preset carries a light and a dark palette and follows
`html.dark`; the others are one palette that applies in both modes.

| Preset         | Import                                   | Kind | Recommended Shiki theme                        |
| -------------- | ---------------------------------------- | ---- | ---------------------------------------------- |
| Catppuccin     | `@jaamd/astro/themes/catppuccin.css`     | dual | `catppuccin-latte` / `catppuccin-mocha`        |
| Dracula        | `@jaamd/astro/themes/dracula.css`        | dark | `dracula`                                      |
| Gruvbox        | `@jaamd/astro/themes/gruvbox.css`        | dual | `gruvbox-light-medium` / `gruvbox-dark-medium` |
| Nord           | `@jaamd/astro/themes/nord.css`           | dark | `nord`                                         |
| One Dark       | `@jaamd/astro/themes/one-dark.css`       | dark | `one-dark-pro`                                 |
| Rosé Pine      | `@jaamd/astro/themes/rose-pine.css`      | dual | `rose-pine-dawn` / `rose-pine`                 |
| Rosé Pine Moon | `@jaamd/astro/themes/rose-pine-moon.css` | dual | `rose-pine-dawn` / `rose-pine-moon`            |
| Tokyo Night    | `@jaamd/astro/themes/tokyo-night.css`    | dark | `tokyo-night`                                  |

As a standalone theme, replacing the default light theme, set its Shiki theme
and import its palette. The integration already loads the defaults and the
styles:

```ts
jaamd({ theme: 'dracula' })
```

```css
@import '@jaamd/astro/themes/dracula.css';
```

A single-palette preset can also be scoped to `html.dark` via the `/dark`
variant, to use it as the dark half of your own light theme. Dual presets
already cover both modes and have no `/dark`:

```css
@import '@jaamd/astro/themes/dracula/dark.css';
```

```ts
import '@jaamd/astro/themes/dracula/dark.css'
```

Each theme declares itself, so a picker can be built from data:

```ts
import { themes } from '@jaamd/astro/themes'
// [{ slug: "dracula", name: "Dracula", mode: "dark", shiki: "dracula" }, …]
```

To change a preset, override its [variables](01-variables.md) after importing it,
on `:root`, or on `html.dark` for the dark half of a dual one:

```css
@import '@jaamd/astro/themes/catppuccin.css';

html.dark {
    --jaamd-color-primary: #89b4fa;
}
```

To add one to JAAMD, see
[CONTRIBUTING.md](https://github.com/jaamd/jaamd/blob/main/CONTRIBUTING.md#themes).

## Dual-theme Shiki

Pass an object to `theme` to highlight code with two colour schemes, switched by
the `dark` class:

```ts
jaamd({
    theme: { light: 'github-light', dark: 'github-dark' },
})
```

Add an inline script in `<head>` to prevent a flash of the wrong theme. A
browser that blocks the site's storage throws on `localStorage`; the system's
choice then applies:

```html
<script is:inline>
    ;(function () {
        var t = null
        try {
            t = localStorage.getItem('theme')
        } catch (e) {}
        var dark = t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches)
        document.documentElement.classList.toggle('dark', dark)
    })()
</script>
```
