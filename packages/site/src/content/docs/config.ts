import type { RepoInfo } from '../infer.ts'
import type { Project } from '../project.ts'
import { relative, resolve, sep } from 'node:path'
import { z } from 'astro/zod'
import { resolveEditBase } from '../infer.ts'
import { resolveLocaleTree } from '../locale-tree.ts'
import { partOptions, resolvePart, type PartConfig } from '../part-config.ts'
import { invalidKey } from '../schema.ts'
import { slugToTitle } from './model/ids.ts'

const DEFAULT_DIR = './docs'

/** The options of the documentation: where the Markdown is and where it is served. */
export const docsConfigSchema = z.strictObject({
    ...partOptions,
    /** `./docs` when unset. */
    dir: z.string().optional(),
    /** One directory per section, keyed by its url segment. Replaces `dir`. */
    sections: z
        .record(
            z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
            z.strictObject({ dir: z.string(), label: z.string().optional() }),
            invalidKey('a section key is its url segment: lowercase letters, digits and dashes'),
        )
        .optional(),
    /** The minutes to read a page, above its title. */
    readingTime: z.boolean().default(false),
    /** Folds the sidebar's sections, or its chapters when there are none; the current page's stays open. */
    collapsibleSidebar: z.boolean().default(false),
})

export type DocsConfig = z.output<typeof docsConfigSchema>

export interface DocsSection {
    /** The url segment. */
    key: string
    label: string
}

/** A directory of Markdown. */
export interface DocsRoot {
    /** As configured, relative to the project. */
    dir: string
    /** Edit url of its pages, `:path` standing for the file; null without one. */
    editBase: string | null
    /** The section it is; none for the docs' own directory. */
    section?: DocsSection | undefined
}

/** Where the docs are and where they are served. */
export interface DocsResolvedConfig extends PartConfig {
    /** The docs' own directory, unless every page is in a section, then each section's. */
    roots: DocsRoot[]
    /** Whether the sidebar's top-level groups fold. */
    collapsibleSidebar: boolean
}

/** The docs' directories. Beside sections, `dir` holds pages only when the project sets it. */
function resolveRoots(config: DocsConfig, repo: RepoInfo | null): DocsRoot[] {
    const rootAt = (dir: string, section?: DocsSection): DocsRoot => {
        return { dir, editBase: resolveEditBase(config.editLink, repo, dir), section }
    }

    const sections = Object.entries(config.sections ?? {}).map(([key, { dir, label }]) => {
        return rootAt(dir, { key, label: label ?? slugToTitle(key) })
    })
    if (sections.length > 0 && config.dir === undefined) {
        return sections
    }
    return [rootAt(config.dir ?? DEFAULT_DIR), ...sections]
}

/** No directory may be, or be inside, another. */
function assertSeparateRoots(roots: DocsRoot[], cwd: string): void {
    for (const root of roots) {
        const dir = resolve(cwd, root.dir)
        const overlaps = roots.some((other) => {
            return other !== root && (dir + sep).startsWith(resolve(cwd, other.dir) + sep)
        })
        if (overlaps) {
            throw new Error(
                'jaamd: docs sections overlap\n' +
                    `  ${root.section?.key ?? 'dir'}: ${relative(cwd, dir)} is, or is inside, another\n` +
                    'Give every section, and dir, a directory of its own.',
            )
        }
    }
}

/** The languages of the docs' directories: every one is written in the same. */
function resolveLocales(config: DocsConfig, lang: string, roots: DocsRoot[], cwd: string): string[] {
    const perRoot = roots.map(({ dir }) => {
        return resolveLocaleTree({
            root: cwd,
            dir,
            pinned: config.locales,
            lang,
            content: 'documentation',
            remedy: 'Move every page under a language directory, or set docs.locales: false.',
        })
    })

    const [first = [], ...rest] = perRoot
    const differing = rest.find((locales) => {
        return locales.join() !== first.join()
    })
    if (differing) {
        throw new Error(
            'jaamd: docs sections disagree on their languages\n' +
                `  found ${first.join(', ') || 'none'} and ${differing.join(', ') || 'none'}\n` +
                'Give every section the same language directories, or none.',
        )
    }
    return first
}

/** A section's first page is at its key, where a language's is at its code. */
function assertNoSectionIsLocale(roots: DocsRoot[], locales: string[]): void {
    for (const { section } of roots) {
        if (section && locales.includes(section.key)) {
            throw new Error(`jaamd: docs section "${section.key}" has the name of a language the docs are written in`)
        }
    }
}

/** The docs, with what the project tells: its repository, and the languages
 *  their directories are written in. */
export function resolveDocsConfig(config: DocsConfig, lang: string, project: Project): DocsResolvedConfig {
    const roots = resolveRoots(config, project.repo)
    assertSeparateRoots(roots, project.root)

    const locales = resolveLocales(config, lang, roots, project.root)
    assertNoSectionIsLocale(roots, locales)

    return {
        ...resolvePart(config, locales, lang, project),
        roots,
        collapsibleSidebar: config.collapsibleSidebar,
    }
}
