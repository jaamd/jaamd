---
description: The feed of the blog, the sitemap and the metadata of each post.
---

# Feed and metadata

## Feed

`rss.xml`, at the blog's address, is an RSS 2.0 feed with the last 20 posts in
full, newest first: readers keep the posts they have already fetched.
[`feed`](../03-configuration/07-docs-and-blog.md#feed) sets how many, or leaves
it out. Its links and images are absolute, each tag is a `<category>`, and each
author a `<dc:creator>`: RSS's own `<author>` takes an email address. The header
and the footer of every page link it, and each page announces it with
`<link rel="alternate">`; a `footer` of your own places the link with `:feed`.

The feed needs absolute URLs: without Astro's
[`site`](../01-getting-started/05-deployment.md), the build warns and writes
none.

In a blog of several [languages](01-languages.md), each has its own feed, as
`/it/rss.xml`, with its own posts and its `<language>`; each page links the one
in its language.

## Search engines

Each post is an Open Graph article, with its date, its update and its tags, and
carries `BlogPosting` structured data with the same image. The sitemap lists the
index, its pages and the posts, but not their aliases.

## Agents

Each post is served as Markdown at its URL plus `.md`, and `llms.txt` lists the
posts with a link to each. See [LLMs and agents](06-llms.md).
