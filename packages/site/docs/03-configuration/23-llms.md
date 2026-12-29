---
description: Turn off the files written for language models.
---

# `llms`

Writes `llms.txt` and `llms-full.txt`, and announces each page's Markdown in its
head. See [LLMs and agents](../02-guides/06-llms.md) for what they hold.

| Option      | Type      | Default |
| ----------- | --------- | ------- |
| `docs.llms` | `boolean` | `true`  |
| `blog.llms` | `boolean` | `true`  |

## Use cases

### A blog that is not for agents

```ts
blog: { llms: false },
```

The part leaves both files, and its pages no longer announce their Markdown. The
Markdown of each docs page stays, for the "Copy page" button; the Markdown of
each post is left out too.
