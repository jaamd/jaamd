---
description: 'Every option of the jaamd() integration, with its type and default.'
---

# Options

`jaamd()` works with no options. Each one changes a single behaviour:

```ts
jaamd({
    theme: 'github-light',
    features: { lightbox: false },
})
```

| Option                       | Type               | Default            | What it does                            |
| ---------------------------- | ------------------ | ------------------ | --------------------------------------- |
| [`theme`](02-theme.md)       | `string \| object` | `github-light`     | The Shiki theme of the code blocks      |
| [`selector`](03-selector.md) | `string`           | `".jaamd-content"` | The elements the client script enhances |
| [`features`](04-features.md) | `object`           | all on             | The features to turn off                |
| [`labels`](05-labels.md)     | `object`           | English            | The text JAAMD writes into the page     |
