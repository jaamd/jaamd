/// <reference path="../env.d.ts" />

import type { MarkdownExportContext } from './markdown-export.ts'
import type { ContentPage } from './pages.ts'
import config from 'virtual:jaamd/site'
import { entryImageUrls } from './entry-html.ts'
import { absoluteHref, llmsDocument, llmsFullDocument, llmsLine, textResponse, type FullPage } from './llms.ts'
import { exportMarkdown, sourceKey } from './markdown-export.ts'
import { siteParts, type Part } from './parts.ts'
import { oncePerBuild } from './runtime.ts'
import { fileHref, partUrls } from './urls.ts'

/** Where `page` is as Markdown; a post without any, where it is. */
function markdownUrl(page: ContentPage, site: URL | undefined): string {
    return absoluteHref(page.markdownHref ?? page.href, site)
}

/** Where the links of a page lead: to any other, in another language or from
 *  the docs to a post. */
const exportContext = oncePerBuild(async (site: URL | undefined): Promise<MarkdownExportContext> => {
    const markdownUrls = new Map<string, string>()
    for (const part of await siteParts()) {
        for (const page of await part.getAllPages()) {
            if (page.entry.filePath) {
                markdownUrls.set(sourceKey(page.entry.filePath), markdownUrl(page, site))
            }
        }
    }
    return { markdownUrls, origin: site?.origin ?? null }
})

/** A page as Markdown that reads on its own. */
async function pageMarkdown({ title, entry }: ContentPage, site: URL | undefined): Promise<string> {
    const page = {
        title,
        description: entry.data.description,
        body: entry.body ?? '',
        filePath: entry.filePath,
        images: await entryImageUrls(entry),
    }
    return exportMarkdown(page, await exportContext(site))
}

/** A page's Markdown, as its `.md` route serves it. */
export async function markdownResponse(page: ContentPage, site: URL | undefined): Promise<Response> {
    return new Response(await pageMarkdown(page, site), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    })
}

/** The pages of `part` in an `llms.txt`, its headings from `level` down. */
async function pageBlocks(part: Part, site: URL | undefined, locale: string | undefined, level: number) {
    const pages = await part.getPages(locale)
    return part.outline(pages, level, (page) => {
        return llmsLine(page.title, markdownUrl(page, site), page.description)
    })
}

/** Where the `llms.txt` of the other languages of `part` are, under a heading of `level`. */
function otherLanguages({ config: part }: Part, site: URL | undefined, level: number): string[] {
    const others = part.locales.filter((locale) => {
        return locale.code !== part.defaultLocale
    })
    if (others.length === 0) {
        return []
    }

    const lines = others.map((locale) => {
        const href = fileHref('llms.txt', partUrls(part, import.meta.env.BASE_URL, locale.code))
        return llmsLine(locale.name, absoluteHref(href, site))
    })
    return [`${'#'.repeat(level)} Other languages`, lines.join('\n')]
}

/** The `llms.txt` of `part` in `locale`; the default language's names the others'. */
export async function llmsResponse(part: Part, site: URL | undefined, locale?: string): Promise<Response> {
    const blocks = await pageBlocks(part, site, locale, 2)
    if (locale === undefined) {
        blocks.push(...otherLanguages(part, site, 2))
    }
    return textResponse(llmsDocument(config.title, config.description, blocks))
}

/** The site's `llms.txt`: the docs, then the blog, each under its heading when there are both. */
export async function rootLlmsResponse(site: URL | undefined): Promise<Response> {
    const parts = await rootParts()
    const headed = parts.length > 1
    const level = headed ? 3 : 2

    const blocks: string[] = []
    for (const part of parts) {
        if (headed) {
            blocks.push(`## ${part.label}`)
        }
        blocks.push(...(await pageBlocks(part, site, undefined, level)), ...otherLanguages(part, site, level))
    }
    return textResponse(llmsDocument(config.title, config.description, blocks))
}

/** The parts the files at the site's root hold. */
async function rootParts(): Promise<Part[]> {
    const parts = await siteParts()
    return parts.filter((part) => {
        return part.config.llms
    })
}

/** The pages of a language, each as Markdown with where it is served. */
async function fullPages(part: Part, site: URL | undefined, locale?: string): Promise<FullPage[]> {
    const pages = await part.getPages(locale)
    return Promise.all(
        pages.map(async (page) => {
            return { markdown: await pageMarkdown(page, site), source: markdownUrl(page, site) }
        }),
    )
}

/** The `llms-full.txt` of `part` in `locale`: every page in one file. */
export async function llmsFullResponse(part: Part, site: URL | undefined, locale?: string): Promise<Response> {
    return textResponse(llmsFullDocument(await fullPages(part, site, locale)))
}

/** The site's `llms-full.txt`: every page of the docs, then every post. */
export async function rootLlmsFullResponse(site: URL | undefined): Promise<Response> {
    const parts = await rootParts()
    const pages = await Promise.all(
        parts.map((part) => {
            return fullPages(part, site)
        }),
    )
    return textResponse(llmsFullDocument(pages.flat()))
}
