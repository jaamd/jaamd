import type { Author } from './authors.ts'
import type { Locale, LocaleAlternate } from './locales.ts'
import type { RenderedMarkdown } from './rendered.ts'
import { localisedPath } from './locales.ts'
import { pageHref, type PartUrls } from './urls.ts'

/** What the pages of the docs and the posts of the blog have in common. */

/** A Markdown file, as Astro's content collections hold it. Astro generates
 *  their types in the project, so the package states its own. */
export interface ContentEntry<Data> {
    id: string
    /** Relative to the project. */
    filePath?: string
    body?: string
    /** The frontmatter. */
    data: Data
    rendered?: RenderedMarkdown
}

/** A page of the docs, or a post. */
export interface ContentPage {
    /** Its name within its language: `guides/setup`. */
    slug: string
    /** Where it is served, below the docs' or the blog's address, with its
     *  language's prefix: `it/guides/setup`. */
    path: string
    /** Its other addresses, written as `path` is: each redirects to it. */
    aliases: string[]
    /** The code of its language; the site's `lang` when there are no others. */
    locale: string
    /** What pairs it with its translations: frontmatter `translationKey`, then `slug`. */
    translationKey: string
    title: string
    /** The frontmatter's, else the one its text gives. */
    description: string | null
    authors: Author[]
    /** Minutes to read it. */
    readingTime: number
    href: string
    /** The page as Markdown; null for a post with `llms: false`, which has none. */
    markdownHref: string | null
    /** Null without a repository, or with `editLink: false`. */
    editHref: string | null
    entry: ContentEntry<{ description?: string | undefined }>
}

/** The `pages` in `locale`, written as the directory or as the code: `pt-BR` or `pt-br`. */
export function pagesIn<Page extends ContentPage>(pages: Page[], locale: string): Page[] {
    const code = locale.toLowerCase()
    return pages.filter((page) => {
        return page.locale.toLowerCase() === code
    })
}

/** Stops the build when two pages have one address, or in one language one
 *  `translationKey`: the switcher would lead to the first of them. */
export function assertDistinct(pages: ContentPage[]): void {
    const byAddress = new Map<string, ContentPage>()
    const byTranslation = new Map<string, ContentPage>()

    for (const page of pages) {
        for (const address of [page.path, ...page.aliases]) {
            claim(byAddress, address, page, `are both served at /${address}. Rename a file, or remove an alias.`)
        }

        const { locale, translationKey } = page
        claim(
            byTranslation,
            `${locale}/${translationKey}`,
            page,
            `are both the page "${translationKey}" of one language. Give one a translationKey of its own.`,
        )
    }
}

/** Gives `key` to `page`, unless another has it: the build then stops, and says why. */
function claim(owners: Map<string, ContentPage>, key: string, page: ContentPage, conflict: string): void {
    const owner = owners.get(key)
    if (owner) {
        throw new Error(`jaamd: ${owner.entry.filePath} and ${page.entry.filePath} ${conflict}`)
    }
    owners.set(key, page)
}

/** The other addresses of `pages`, each with the page it leads to. */
export function aliasPaths(pages: ContentPage[]): { params: { alias: string }; props: { href: string } }[] {
    return pages.flatMap((page) => {
        return page.aliases.map((alias) => {
            return { params: { alias }, props: { href: page.href } }
        })
    })
}

/** The paths of a file beside each page, as its Markdown: at the page's own
 *  name, the opening one's too. */
export function filePaths<Page extends ContentPage>(
    pages: Page[],
    defaultLocale: string,
): { params: { slug: string }; props: { page: Page } }[] {
    return pages.map((page) => {
        return { params: { slug: localisedPath(page.slug, page.locale, defaultLocale) }, props: { page } }
    })
}

/** Where `page` is in each of `locales`: its translation among `pages`, else
 *  the page that language opens with. */
export function pageAlternates(
    page: ContentPage,
    pages: ContentPage[],
    locales: Locale[],
    urls: PartUrls,
): LocaleAlternate[] {
    return locales.map((locale) => {
        const translation = pages.find((other) => {
            return other.locale === locale.code && other.translationKey === page.translationKey
        })

        return {
            locale,
            translated: translation !== undefined,
            href: translation?.href ?? pageHref('', { ...urls, locale: locale.code }),
        }
    })
}
