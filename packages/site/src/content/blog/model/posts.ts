/** Slugs, order and pages of the posts. */

import { slug as githubSlug } from 'github-slugger'

/** An optional date before the name, as in `2026-11-22-introducing-jaab.md`. */
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}-(.+)$/

/** A post's slug from its path below `blog.dir`: the file name, or the
 *  directory of an `index.md`, without a date prefix. Null for the blog's own
 *  `index.md`, which introduces the index. */
export function postSlug(path: string): string | null {
    const parts = path.replace(/\.md$/, '').split('/')
    if (parts.at(-1) === 'index') {
        parts.pop()
    }
    const name = parts.pop()
    if (name === undefined) {
        return null
    }

    const undated = DATE_PREFIX.exec(name)?.[1] ?? name
    return [...parts, undated]
        .map((part) => {
            return githubSlug(part)
        })
        .join('/')
}

/** What orders a post. */
interface PostOrder {
    date: Date
    slug: string
}

/** Newest first, then by slug. */
export function comparePosts(a: PostOrder, b: PostOrder): number {
    return b.date.getTime() - a.date.getTime() || a.slug.localeCompare(b.slug)
}

/** The slug of index page `page`, counted from 1: the first is the index itself. */
export function indexSlug(page: number): string {
    return page === 1 ? '' : `page/${page}`
}

/** The number of index pages for `count` posts: one even with none. */
export function pageCount(count: number, perPage: number): number {
    return Math.max(1, Math.ceil(count / perPage))
}

/** The posts of index page `page`, counted from 1. */
export function pagePosts<Post>(posts: Post[], page: number, perPage: number): Post[] {
    const start = (page - 1) * perPage
    return posts.slice(start, start + perPage)
}
