import type { Dirent } from 'node:fs'
import { existsSync, readdirSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { z } from 'astro/zod'
import { isLocale } from './locales.ts'

/** The `locales` option of the docs and of the blog: only when
 *  detection guesses wrong, a pinned set, or false to switch it off. */
export const localesOption = z
    .union([z.array(z.string().refine(isLocale, { message: 'not a locale code' })), z.literal(false)])
    .optional()

/** The entries of `dir` the collections read: hidden ones, such as `.DS_Store`
 *  or a `.drafts` directory, are no part of the tree. */
function visibleEntries(dir: string): Dirent[] {
    return readdirSync(dir, { withFileTypes: true }).filter((entry) => {
        return !entry.name.startsWith('.')
    })
}

function hasMarkdown(dir: string): boolean {
    return visibleEntries(dir).some((entry) => {
        return entry.isDirectory() ? hasMarkdown(join(dir, entry.name)) : entry.name.endsWith('.md')
    })
}

/** A directory named after a language. */
interface LocaleDirectory {
    /** As written, for the disk. */
    name: string
    /** In lower case, as the resolved `locales` hold it. */
    code: string
}

function localeDirectories(dir: string): LocaleDirectory[] {
    return visibleEntries(dir)
        .filter((entry) => {
            return entry.isDirectory() && isLocale(entry.name)
        })
        .map(({ name }) => {
            return { name, code: name.toLowerCase() }
        })
}

/** Whether the tree is organised by language: it is with two language
 *  directories, while a single one counts only when `lang` names it, since a
 *  chapter can be called `it`. */
function isLocalised(directories: LocaleDirectory[], lang: string): boolean {
    const [first, second] = directories
    return second !== undefined || first?.code === lang.toLowerCase()
}

/** A directory of the docs, or the blog's, and how it is to be read. */
interface LocaleTree {
    /** The project's root, absolute. */
    root: string
    /** Relative to it, as configured. */
    dir: string
    /** The `locales` option: false leaves the directories as they are. */
    pinned: string[] | false | undefined
    lang: string
    /** What the tree holds and what to do about a mixed one, for the error. */
    content: string
    remedy: string
}

/** Once localised, every top-level entry of the tree is a locale, and `lang` names one. */
function validateLocaleTree({ root, dir, lang, content, remedy }: LocaleTree, locales: string[]): void {
    const path = resolve(root, dir)
    const shown = relative(root, path).split(sep).join('/')
    const found = locales.join(', ')

    const issues = visibleEntries(path)
        .filter((entry) => {
            return !entry.isDirectory() || !isLocale(entry.name)
        })
        .map((entry) => {
            return `${shown}/${entry.name} is not a locale, but ${found} are`
        })
        .toSorted()
    if (!locales.includes(lang.toLowerCase())) {
        issues.push(`lang is "${lang}", which has no directory; found ${found}`)
    }

    if (issues.length > 0) {
        throw new Error(`jaamd: mixed ${content} tree\n  ${issues.join('\n  ')}\n${remedy}`)
    }
}

/** The locale codes of a tree, lower case and sorted: those pinned, else the
 *  ones detected. None for a tree in one language. */
export function resolveLocaleTree(tree: LocaleTree): string[] {
    const { root, dir, pinned, lang } = tree
    const path = resolve(root, dir)
    if (pinned === false || !existsSync(path)) {
        return []
    }

    const directories = localeDirectories(path)
    if (!pinned && !isLocalised(directories, lang)) {
        return []
    }

    const wanted = pinned?.map((code) => {
        return code.toLowerCase()
    })
    const locales = directories
        .filter(({ name, code }) => {
            const isListed = wanted?.includes(code) ?? true
            // An empty directory would reach the switcher and answer 404.
            return isListed && hasMarkdown(join(path, name))
        })
        .map(({ code }) => {
            return code
        })
        .toSorted()
    if (locales.length > 0) {
        validateLocaleTree(tree, locales)
    }
    return locales
}
