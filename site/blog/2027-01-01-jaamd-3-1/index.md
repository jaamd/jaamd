---
title: 'JAAMD 3.1: asides, steps and file trees'
date: 2027-01-01
description: Three of Starlight's blocks in plain Markdown, in Astro and in React, and code tabs that change together.
---

Three of the blocks that [Starlight](https://starlight.astro.build) gives its
docs now work wherever JAAMD does, in Astro and in React, without MDX. Each one
below is the block itself, as this blog renders it.

## Asides

The four types of Starlight, with a title if you want one:

```markdown
:::tip[Did you know?]
A title can hold `code` and _emphasis_.
:::
```

:::tip[Did you know?]
A title can hold `code` and _emphasis_.
:::

They are drawn as the alerts you already have from `> [!NOTE]`, which cannot
carry a title. `:::note`, `:::caution` and `:::danger` are the other three.

## Steps

A numbered list, drawn as a sequence. A step holds whatever Markdown does:

````markdown
:::steps

1. Create the project:

    ```sh
    npm create @jaamd@latest
    ```

2. Write a page in `docs/`.

3. Publish it.

:::
````

:::steps

1. Create the project:

    ```sh
    npm create @jaamd@latest
    ```

2. Write a page in `docs/`.

3. Publish it.

:::

## File trees

A nested list, drawn as files and folders. Bold highlights an entry, and the
text after a name is a comment:

```markdown
:::file-tree

- **astro.config.mjs** the integration goes here
- package.json
- docs/
    - 00-overview.md
    - 01-getting-started/
        - …

:::
```

:::file-tree

- **astro.config.mjs** the integration goes here
- package.json
- docs/
    - 00-overview.md
    - 01-getting-started/
        - …

:::

There are two icons, one for files and one for folders, and both are CSS
variables. Yours go in their place, for every file or for one kind:

```css
:root {
    --jaamd-file-tree-folder-icon: url('/icons/folder.svg');
}

.jaamd-file-tree [data-ext='md'] {
    --jaamd-file-tree-file-icon: url('/icons/markdown.svg');
}
```

[File tree icons](https://docs.jaamd.org/jaamd/styling/variables#file-tree-icons)
has the others, and how to do without icons.

## Code tabs that change together

Give the same `sync` key to several groups, and a reader who picks `pnpm` in one
gets it in all of them. Try it here:

````markdown
:::code-tabs{sync="pm"}

```sh npm
npm install @jaamd/astro
```

```sh pnpm
pnpm add @jaamd/astro
```

:::
````

:::code-tabs{sync="pm"}

```sh npm
npm install @jaamd/astro
```

```sh pnpm
pnpm add @jaamd/astro
```

:::

:::code-tabs{sync="pm"}

```sh npm
npm run dev
```

```sh pnpm
pnpm dev
```

:::

## On a Starlight site

[`@jaamd/astro/starlight`](https://docs.jaamd.org/jaamd/advanced/starlight) adds
steps, file trees and synced tabs to plain `.md` files. Asides stay Starlight's
own.

## Upgrading

Nothing to change in your configuration. A `:::note` or `:::steps` already in
your Markdown, until now a plain block, takes the new look, unless a plugin of
yours renders it. To keep one plain, turn it off in
[`features`](https://docs.jaamd.org/jaamd/configuration/features):

```js
jaamd({ features: { steps: false } })
```

`<kbd>`, `<mark>` and `<dl>` are now styled too. The
[release notes](https://github.com/jaamd/jaamd/releases/tag/v3.1.0) have the
full list.
