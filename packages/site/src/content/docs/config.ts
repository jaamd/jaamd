import type { Locale } from '../locales.ts'
import type { ProjectFacts } from '../paths.ts'
import { relative, resolve, sep } from 'node:path'
import { z } from 'astro/zod'
import { resolveEditBase, type RepoInfo } from '../infer.ts'
import { localesOption, resolveLocaleTree, type LocaleTreeNames } from '../locale-tree.ts'
import { defaultLocaleOf, describeLocale } from '../locales.ts'
import { normaliseBasePath } from '../urls.ts'
import { slugToTitle } from './model/ids.ts'

const DEFAULT_DIR = './docs'

/** The options of the documentation: where the markdown is and where it is served. */
export const docsConfigSchema = z.object({
    /** `./docs` when unset. */
    dir: z.string().optional(),
    routeBase: z.string().default('/'),
    /** The ready-made pages; false leaves the pages to the project, which writes them with `@jaamd/site/docs`. */
    pages: z.boolean().default(true),
    /** One directory per section, keyed by its url segment. Replaces `dir`. */
    sections: z
        .record(z.string(), z.strictObject({ dir: z.string(), label: z.string().optional() }))
        .superRefine((sections, context) => {
            for (const key of Object.keys(sections)) {
                if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) {
                    continue
                }
                context.addIssue({
                    code: 'custom',
                    path: [key],
                    message: 'a section key is its url segment: lowercase letters, digits and dashes',
                })
            }
        })
        .optional(),
    editLink: z.union([z.boolean(), z.string()]).default(true),
    /** The key in the site's `authors` of a page's author when it names none. */
    author: z.string().optional(),
    /** The minutes to read a page, above its title. */
    readingTime: z.boolean().default(false),
    /** Folds the sidebar's sections, or its chapters when there are none; the current page's stays open. */
    collapsibleSidebar: z.boolean().default(false),
    /** `llms.txt`, `llms-full.txt` and the Markdown alternate of each page; false leaves them out. */
    llms: z.boolean().default(true),
    /** Only when detection guesses wrong: pin the set, or false to switch it off. */
    locales: localesOption,
})

export type DocsConfig = z.output<typeof docsConfigSchema>

/** Where the docs are and where they are served. */
export interface DocsResolvedConfig {
    /** Where the docs are mounted, without a trailing slash. Empty at the root. */
    base: string
    /** Whether the ready-made pages serve them. */
    pages: boolean
    /** The languages of the docs alone: the site's also hold the blog's. Empty when not localised. */
    locales: Locale[]
    /** The one served without a prefix. */
    defaultLocale: string
    /** As configured, relative to the project. */
    dir: string
    /** Whether `dir` holds pages: always without sections; with them, only
     *  when set, for the pages outside every section. */
    dirInUse: boolean
    /** Empty when the docs are not split into sections. */
    sections: DocsSection[]
    /** Edit url of the pages in `dir`, `:path` standing for the file. */
    editBase: string | null
    /** Page urls end with a slash, as Astro builds them. */
    trailingSlash: boolean
    /** Whether the files for language models are written. */
    llms: boolean
    /** The key in the site's `authors` of a page's author when it names none. */
    author: string | null
    /** Whether a page shows the minutes to read it. */
    readingTime: boolean
    /** Whether the sidebar's top-level groups fold. */
    collapsibleSidebar: boolean
}

export interface DocsSection {
    /** The url segment. */
    key: string
    label: string
    /** As configured, relative to the project. */
    dir: string
    editBase: string | null
}

/** A directory of markdown, and the section it is when the docs have sections. */
export interface DocsRoot {
    /** Absolute. */
    dir: string
    section?: string
}

function resolveSections(config: DocsConfig, repo: RepoInfo | null): DocsSection[] {
    return Object.entries(config.sections ?? {}).map(([key, section]) => {
        return {
            key,
            label: section.label ?? slugToTitle(key),
            dir: section.dir,
            editBase: resolveEditBase(config.editLink, repo, section.dir),
        }
    })
}

/** No directory may be, or be inside, another. */
function assertSeparateRoots(roots: DocsRoot[], cwd: string): void {
    const paths = roots.map((root) => {
        return root.dir + sep
    })
    const nested = roots.filter((_, at) => {
        const own = paths[at] ?? ''
        return paths.some((other, from) => {
            return from !== at && own.startsWith(other)
        })
    })
    if (nested.length === 0) {
        return
    }

    throw new Error(
        'jaamd: docs sections overlap\n' +
            nested
                .map((root) => {
                    return `  ${root.section ?? 'dir'}: ${relative(cwd, root.dir)} is, or is inside, another`
                })
                .join('\n') +
            '\nGive every section, and dir, a directory of its own.',
    )
}

/** The docs, with what the project tells: its repository, and the languages
 *  their directories are written in. */
export function resolveDocsConfig(config: DocsConfig, lang: string, project: ProjectFacts): DocsResolvedConfig {
    const { root, repo, trailingSlash } = project
    const sections = resolveSections(config, repo)
    const dir = config.dir ?? DEFAULT_DIR
    // Alongside sections, `dir` holds pages only when the project sets it.
    const dirInUse = sections.length === 0 || config.dir !== undefined

    const roots = docsRoots({ dir, dirInUse, sections }, root)
    assertSeparateRoots(roots, root)
    const locales = resolveLocales(config, lang, roots, root)

    const ambiguous = sections.find((section) => {
        return locales.includes(section.key)
    })
    if (ambiguous) {
        throw new Error(`jaamd: docs section "${ambiguous.key}" has the name of a language the docs are written in`)
    }

    return {
        base: normaliseBasePath(config.routeBase),
        pages: config.pages,
        locales: locales.map(describeLocale),
        defaultLocale: defaultLocaleOf(locales, lang),
        dir,
        dirInUse,
        sections,
        editBase: resolveEditBase(config.editLink, repo, dir),
        trailingSlash,
        llms: config.llms,
        author: config.author ?? null,
        readingTime: config.readingTime,
        collapsibleSidebar: config.collapsibleSidebar,
    }
}

/** Where the markdown lives: `dir` when in use, then the directory of every section. */
export function docsRoots(docs: Pick<DocsResolvedConfig, 'dir' | 'dirInUse' | 'sections'>, cwd: string): DocsRoot[] {
    return [
        ...(docs.dirInUse ? [{ dir: resolve(cwd, docs.dir) }] : []),
        ...docs.sections.map((section) => {
            return { dir: resolve(cwd, section.dir), section: section.key }
        }),
    ]
}

/** How a mixed documentation tree is named in its error; each root adds its directory. */
const DOCS_TREE: Omit<LocaleTreeNames, 'dir'> = {
    content: 'documentation',
    remedy: 'Move every page under a locale directory, or set docs.locales: false.',
}

/** Directory names win; `locales` only overrides what detection found. */
function resolveLocales(config: DocsConfig, lang: string, roots: DocsRoot[], cwd: string): string[] {
    const perRoot = roots.map((root) => {
        const shownDir = relative(cwd, root.dir).split(sep).join('/')
        return resolveLocaleTree(root.dir, config.locales, lang, { ...DOCS_TREE, dir: shownDir })
    })
    const [first = [], ...rest] = perRoot
    const differing = rest.find((locales) => {
        return locales.join() !== first.join()
    })
    if (differing) {
        throw new Error(
            'jaamd: docs sections disagree on their languages\n' +
                `  found ${first.join(', ') || 'none'} and ${differing.join(', ') || 'none'}\n` +
                'Give every section the same locale directories, or none.',
        )
    }
    return first
}
