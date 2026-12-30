import type { Locale } from './locales.ts'
import type { Project } from './project.ts'
import { z } from 'astro/zod'
import { localesOption } from './locale-tree.ts'
import { describeLocale, localeCode } from './locales.ts'
import { normaliseBasePath } from './urls.ts'

/** The options that the docs and the blog have in common. */
export const partOptions = {
    routeBase: z.string().default('/'),
    /** The ready-made pages; false leaves the pages to the project, which writes
     *  them with `@jaamd/site/docs` and `@jaamd/site/blog`. */
    pages: z.boolean().default(true),
    /** true infers the link from the repository, a string sets its base, false removes it. */
    editLink: z.union([z.boolean(), z.string()]).default(true),
    /** The key in the site's `authors` of whoever writes a page that names no one. */
    author: z.string().optional(),
    /** `llms.txt`, `llms-full.txt` and the Markdown each page announces; false leaves them out. */
    llms: z.boolean().default(true),
    /** Only when detection guesses wrong: pin the languages, or false to switch them off. */
    locales: localesOption,
}

type PartOptions = z.output<z.ZodObject<typeof partOptions>> & { readingTime: boolean }

/** What the resolved config says of the docs, and of the blog. */
export interface PartConfig {
    /** Where it is served, without a trailing slash: empty at the site's root. */
    base: string
    /** Whether the ready-made pages serve it. */
    pages: boolean
    /** Its languages alone: the site's also hold the other part's. Empty when it is in one. */
    locales: Locale[]
    /** The language served without a prefix. */
    defaultLocale: string
    /** Page urls end with a slash, as Astro builds them. */
    trailingSlash: boolean
    /** Whether the files for language models are written. */
    llms: boolean
    /** The key in the site's `authors` of a page's author when it names none. */
    author: string | null
    /** Whether the ready-made pages show the minutes to read one. */
    readingTime: boolean
}

/** The options in common, with the languages found and what the project tells. */
export function resolvePart(
    options: PartOptions,
    locales: string[],
    lang: string,
    { trailingSlash }: Project,
): PartConfig {
    return {
        base: normaliseBasePath(options.routeBase),
        pages: options.pages,
        locales: locales.map(describeLocale),
        defaultLocale: localeCode(locales, lang),
        trailingSlash,
        llms: options.llms,
        author: options.author ?? null,
        readingTime: options.readingTime,
    }
}
