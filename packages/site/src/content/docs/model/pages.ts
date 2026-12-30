import type { AuthorOption } from '../../authors.ts'
import type { DocsPageData } from '../../frontmatter.ts'
import type { Breadcrumb } from '../../meta.ts'
import type { ContentEntry, ContentPage } from '../../pages.ts'
import type { DocsRoot } from '../config.ts'
import { pageAuthors } from '../../authors.ts'
import { localisedPath } from '../../locales.ts'
import { pageDescription, pageReadingMinutes, renderedTitle } from '../../rendered.ts'
import { editUrl, fileHref, pageHref, type PartUrls } from '../../urls.ts'
import { namedSlug, parseDocPath, slugToTitle } from './ids.ts'

export type DocsEntry = ContentEntry<DocsPageData>

/** A Markdown file of the docs, placed in its directory and its language. */
export interface DocsSource {
    entry: DocsEntry
    root: DocsRoot
    locale: string
    /** Its path below them, as slugs and without the extension: `01-guides/02-setup`. */
    path: string
}

/** A page of the documentation. */
export interface DocsPage extends ContentPage {
    /** Position in reading order, from 0. */
    index: number
    /** The key of its section, when the docs are split into sections. */
    section: string | undefined
    /** Its chapter's directory, without the order number. */
    chapter: string | undefined
    /** Its section, which leads to the section's first page, then its chapter. */
    breadcrumbs: Breadcrumb[]
    /** The name in navigation: frontmatter `label`, then `title`. */
    label: string
    markdownHref: string
    entry: DocsEntry
}

/** What the pages of one language are built with. */
export interface DocsPageOptions {
    /** In the order of the docs. */
    roots: DocsRoot[]
    urls: PartUrls
    /** The site's `authors`. */
    people: Record<string, AuthorOption>
    /** The key in `people` of a page's author when it names none. */
    author: string | null
}

/** The directory a page sits in, below its section and locale; empty at the root. */
function directoryOf(path: string): string {
    const slash = path.lastIndexOf('/')
    return slash === -1 ? '' : path.slice(0, slash)
}

/**
 * The order of `roots` first, then chapter order, then file order within the
 * chapter. Frontmatter `order` replaces a file's prefix number; root pages
 * interleave with chapters by their own number. A chapter without a prefix
 * number takes its first page's, so its pages stay together. Ties fall to the
 * directory, then the path, so the order never depends on how the files were
 * read.
 */
function sortSources(sources: DocsSource[], roots: DocsRoot[]): DocsSource[] {
    const entries = sources.map((source) => {
        const parsed = parseDocPath(source.path)
        return {
            source,
            parsed,
            root: roots.indexOf(source.root),
            directory: directoryOf(source.path),
            order: source.entry.data.order ?? parsed.order,
        }
    })

    // The first page of each unnumbered chapter, by root and directory.
    const firstOrder = new Map<string, number>()
    for (const entry of entries) {
        if (!entry.parsed.chapter || entry.parsed.orderChapter !== undefined) {
            continue
        }
        const key = `${entry.root}/${entry.directory}`
        firstOrder.set(key, Math.min(firstOrder.get(key) ?? Infinity, entry.order))
    }

    const primary = (entry: (typeof entries)[number]): number => {
        if (entry.parsed.orderChapter !== undefined) {
            return entry.parsed.orderChapter
        }
        return firstOrder.get(`${entry.root}/${entry.directory}`) ?? entry.order
    }

    return entries
        .toSorted((a, b) => {
            return (
                a.root - b.root ||
                primary(a) - primary(b) ||
                a.directory.localeCompare(b.directory) ||
                a.order - b.order ||
                a.source.path.localeCompare(b.source.path)
            )
        })
        .map((entry) => {
            return entry.source
        })
}

/** The slug a page is served at: empty for the opening page, the section for
 *  the first page of a later one, its own otherwise. */
function servedSlug(source: DocsSource, previous: DocsSource | undefined): string {
    if (previous === undefined) {
        return ''
    }

    const { section } = source.root
    if (section && source.root !== previous.root) {
        return section.key
    }
    return namedSlug(source.path, section?.key)
}

/** The section and the chapter of a page: a section leads to its first page,
 *  the opening one when the docs start with it, and a chapter has none. */
function breadcrumbsOf({ root, path }: DocsSource, opening: DocsRoot | undefined, urls: PartUrls): Breadcrumb[] {
    const crumbs: Breadcrumb[] = []
    if (root.section) {
        const slug = root === opening ? '' : root.section.key
        crumbs.push({ label: root.section.label, href: pageHref(slug, urls) })
    }

    const { chapter } = parseDocPath(path)
    if (chapter) {
        crumbs.push({ label: slugToTitle(chapter), href: null })
    }
    return crumbs
}

/** The pages of one language, in reading order. */
export function buildPages(sources: DocsSource[], { roots, urls, people, author }: DocsPageOptions): DocsPage[] {
    const sorted = sortSources(sources, roots)

    return sorted.map((source, index): DocsPage => {
        const { entry, root, locale, path } = source
        const { data, rendered } = entry
        const { section } = root
        const { slug: name, chapter } = parseDocPath(path)

        const slug = namedSlug(path, section?.key)
        const served = servedSlug(source, sorted[index - 1])
        // The first section's key leads to the opening page, as its slug does.
        const names = index === 0 && section ? [slug, section.key] : [slug]
        const aliases = names.filter((alias) => {
            return alias !== served
        })

        // An h1 can be an image alone, with no text to take a title from.
        const title = data.title ?? (renderedTitle(rendered) || slugToTitle(name))

        return {
            slug,
            path: localisedPath(served, locale, urls.defaultLocale),
            aliases: aliases.map((alias) => {
                return localisedPath(alias, locale, urls.defaultLocale)
            }),
            locale,
            translationKey: data.translationKey ?? slug,
            index,
            section: section?.key,
            chapter,
            breadcrumbs: breadcrumbsOf(source, sorted[0]?.root, urls),
            title,
            label: data.label ?? title,
            // Read from the whole text, so on demand: a page shows its own alone.
            get description() {
                return data.description ?? pageDescription(rendered, title)
            },
            authors: pageAuthors(data, people, author),
            get readingTime() {
                return pageReadingMinutes(rendered)
            },
            href: pageHref(served, urls),
            markdownHref: fileHref(`${slug}.md`, urls),
            editHref: root.editBase && editUrl(root.editBase, entry.id),
            entry,
        }
    })
}
