import { slug as githubSlug } from 'github-slugger'
import { ucfirst } from '../../helpers.ts'

/** What a page's path says: its file order, its chapter and its own name. */
export interface ParsedDocPath {
    /** The file name without its order prefix. */
    slug: string
    order: number
    /** The chapter directory without its order prefix. */
    chapter: string | undefined
    orderChapter: number | undefined
}

/** The order of a page without a number: after every one that has it. */
const UNNUMBERED = 999

/** The name of a file or of a directory, and the number before it: "02-guides". */
function parseName(segment: string): { name: string; order: number | undefined } {
    const [, order, name = segment] = /^(\d+)-(.+)$/.exec(segment) ?? []
    return { name, order: order === undefined ? undefined : Number(order) }
}

export function parseDocPath(path: string): ParsedDocPath {
    const names = path.split('/').map(parseName)
    const file = names.at(-1)
    const chapter = names.at(-2)

    return {
        slug: file?.name ?? '',
        order: file?.order ?? UNNUMBERED,
        chapter: chapter?.name,
        orderChapter: chapter?.order,
    }
}

/** "01-chapter/02-section" → "chapter/section" */
function getCleanSlug(path: string): string {
    return path
        .split('/')
        .map((segment) => {
            return parseName(segment).name
        })
        .join('/')
}

/** A page's slug: its section, then its clean path. */
export function namedSlug(path: string, section?: string): string {
    const slug = getCleanSlug(path)
    return section ? `${section}/${slug}` : slug
}

/** A file's path as slugs, without its extension: `01-guides/Setup.md` is `01-guides/setup`. */
export function slugPath(filePath: string): string {
    return filePath
        .replace(/\.md$/, '')
        .split('/')
        .map((part) => {
            return githubSlug(part)
        })
        .join('/')
}

/** The collection holding the docs' own directory, or one section. */
export function collectionName(section?: string): string {
    return section ? `docsPages-${section}` : 'docsPages'
}

/** "getting-started" → "Getting Started". */
export function slugToTitle(slug: string): string {
    return slug
        .split(/[-_]+/)
        .map((word) => {
            return ucfirst(word)
        })
        .join(' ')
}
