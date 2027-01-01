---
description: The HTML and classes JAAMD emits, for styling them or writing a wrapper of your own.
---

# Markup and classes

What JAAMD emits, for styling it or writing a custom wrapper. _Build_ markup is
in the HTML from the Markdown processor; _client_ markup is added at runtime by
the [client script](../02-usage/02-client.md).

The markup and its classes are the public contract: the stylesheets, the themes
and the client script all rely on them. Every class starts with `jaamd-`,
except the alerts, which keep the names GitHub gives them.

## Wrapper

`.jaamd-content`, from `<MarkdownContent>` or an element of your own, holds the
rendered Markdown. The stylesheet targets it, and the client script enhances
it unless [`selector`](../04-configuration/03-selector.md) names another.

## Build markup

| Feature           | Elements                                                         | Attributes                                                            |
| ----------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| Heading anchor    | `a.jaamd-heading-link`, last child of `h1`–`h6`                  | `href="#<id>"`, `aria-label`                                          |
| Table wrapper     | `div.jaamd-table-wrapper` around `table`                         | —                                                                     |
| Alert             | `div.markdown-alert.markdown-alert-<type>`                       | `dir="auto"`; type `note`, `tip`, `important`, `warning` or `caution` |
| Alert title       | `p.markdown-alert-title` with an `svg.octicon`                   | —                                                                     |
| Aside             | An alert: `:::caution` has type `warning`, `:::danger` `caution` | —                                                                     |
| Code tabs         | `div.jaamd-code-tabs#jaamd-tabs-<hash>`                          | `data-sync`, from `{sync="…"}`                                        |
| Tab list          | `div.jaamd-code-tab-buttons[role=tablist]`, first in the group   | —                                                                     |
| Tab               | `button.jaamd-code-tab-btn[role=tab]`, in the list               | `aria-selected`, roving `tabindex`, `data-tab-index`, `aria-controls` |
| Tab panel         | `div.jaamd-code-tab-panel[role=tabpanel]` around the `pre`       | `data-active` on the open one, `data-tab-index`, `aria-labelledby`    |
| Table of contents | `nav.jaamd-toc`: an optional `p.jaamd-toc-title`, then your list | `aria-label`                                                          |
| Steps             | `ol.jaamd-steps`, the numbered list of a `:::steps`              | `role="list"`                                                         |
| File tree         | `div.jaamd-file-tree` around nested `ul`                         | `role="list"` on each `ul`                                            |
| File tree entry   | `li`, in the tree                                                | `data-type`: `file`, `folder` or `more`; `data-ext` on a file         |
| File tree comment | `span.jaamd-file-tree-comment`, after the name                   | —                                                                     |
| Inline spoiler    | `span.jaamd-spoiler`, from `:spoiler[…]`                         | —                                                                     |
| Block spoiler     | `div.jaamd-spoiler`, from `:::spoiler`                           | —                                                                     |

## Client markup

Heading anchors and table wrappers are also added by the client, with the same
markup, where the build did not: in HTML that skipped the processor. The lightbox
trigger can be in the build too, as [`@jaamd/react`](../../../react/docs/00-overview.md)
has it; the client then adds its attributes.

| Feature           | Elements                                                         | Attributes and states                                                  |
| ----------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Code tabs         | the group                                                        | `data-tabs-init`                                                       |
| Table of contents | the link of the section in view                                  | `aria-current="location"`                                              |
| Spoiler           | each spoiler                                                     | `role="button"`, `tabindex`, `aria-expanded`, `aria-label`             |
| Revealed spoiler  | the spoiler, once open                                           | `data-revealed`                                                        |
| Copy button       | `button.jaamd-copy-btn`, last child of `pre`                     | `data-copied`: `"true"` after a copy, `"manual"` when selected instead |
| Copy icons        | `svg.jaamd-copy-icon` and `svg.jaamd-copied-icon`, in the button | —                                                                      |
| Announcements     | `div#jaamd-live.jaamd-live[role=status]` in `body`               | —                                                                      |
| Lightbox trigger  | `button.jaamd-lightbox-trigger` around each `img`                | `commandfor="jaamd-lightbox"`, `command="show-modal"`                  |
| Lightbox          | `dialog#jaamd-lightbox.jaamd-lightbox` in `body`                 | `closedby="any"`, `[open]`                                             |
| Lightbox image    | `img.jaamd-lightbox-img`, in the dialog                          | —                                                                      |
| Lightbox close    | `button.jaamd-lightbox-close`, in the dialog                     | —                                                                      |
