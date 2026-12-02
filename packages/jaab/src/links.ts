import type { BlogUrlOptions } from './urls.ts'
import { existsSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { markdownLinkTarget } from '@jaamd/site/link-plugins.ts'
import { splitLocale } from '@jaamd/site/locales.ts'
import { postSlug } from './model/posts.ts'
import { blogPageHref } from './urls.ts'

export interface PostLinkContext {
    /** The blog's directory, absolute. */
    dir: string
    /** The codes of a localised blog's language directories. */
    locales?: string[] | undefined
    urls: BlogUrlOptions
}

/**
 * The url of the post a relative link to a markdown file points at, or null
 * when the link is not one: absolute, external, or to a file outside the
 * blog. The blog's own `index.md` is its index, and a language's, that
 * language's: a link into another language leads to its page there.
 */
export function resolvePostLink(href: string, fromFile: string, context: PostLinkContext): string | null {
    const link = markdownLinkTarget(href, fromFile)
    if (!link) {
        return null
    }
    const { file: target, hash } = link

    if (!target.startsWith(context.dir + sep)) {
        return null
    }
    if (!existsSync(target)) {
        throw new Error(`jaab: ${fromFile} links to ${href}, which does not exist`)
    }

    const { locale, path } = splitLocale(relative(context.dir, target).split(sep).join('/'), context.locales ?? [])
    const slug = postSlug(path)
    return blogPageHref(slug ?? '', { ...context.urls, locale }) + (hash ? `#${hash}` : '')
}
