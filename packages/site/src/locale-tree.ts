import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'astro/zod'
import { isHidden } from './disk.mjs'
import { isLocale } from './locales.ts'

/** The `locales` option of a package with a localised tree: only when
 *  detection guesses wrong, a pinned set, or false to switch it off. */
export const localesOption = z
    .union([z.array(z.string().refine(isLocale, { message: 'not a locale code' })), z.literal(false)])
    .optional()

function hasMarkdown(dir: string): boolean {
    return readdirSync(dir, { withFileTypes: true }).some((entry) => {
        if (isHidden(entry.name)) {
            return false
        }
        return entry.isDirectory() ? hasMarkdown(join(dir, entry.name)) : entry.name.endsWith('.md')
    })
}

/** Locale directories under docs/, or none. Two mean the tree is organised by
 *  language; one counts only when `lang` names it. */
export function detectLocales(docsDir: string, lang: string): string[] {
    if (!existsSync(docsDir)) {
        return []
    }

    // The directory as written, for the disk; the code in lower case, as collection ids spell it.
    const candidates = readdirSync(docsDir, { withFileTypes: true })
        .filter((entry) => {
            return entry.isDirectory() && isLocale(entry.name)
        })
        .map((entry) => {
            return { directory: entry.name, code: entry.name.toLowerCase() }
        })
        .toSorted((a, b) => {
            return a.code.localeCompare(b.code)
        })

    const localised = candidates.length >= 2 || (candidates.length === 1 && candidates[0]?.code === lang.toLowerCase())
    if (!localised) {
        return []
    }

    // An empty directory would reach the switcher and answer 404.
    return candidates
        .filter((candidate) => {
            return hasMarkdown(join(docsDir, candidate.directory))
        })
        .map((candidate) => {
            return candidate.code
        })
}

/** How the errors of a localised tree name it, per package. */
export interface LocaleTreeNames {
    /** The package, as the error starts: `jaad`. */
    product: string
    /** What the tree holds: `documentation`. */
    content: string
    /** The directory, as the lines name its entries: `docs`. */
    dir: string
    /** The remedy, the last line of the error. */
    remedy: string
}

/** Once localised, every top-level entry is a locale and `lang` names one.
 *  Hidden entries, such as `.DS_Store`, are no part of the tree. */
export function validateLocaleTree(docsDir: string, locales: string[], lang: string, names: LocaleTreeNames): void {
    const issues: string[] = []

    const strays = readdirSync(docsDir, { withFileTypes: true })
        .filter((entry) => {
            const localeDirectory = entry.isDirectory() && isLocale(entry.name)
            return !isHidden(entry.name) && !localeDirectory
        })
        .map((entry) => {
            return entry.name
        })
        .toSorted()

    for (const stray of strays) {
        issues.push(`${names.dir}/${stray} is not a locale, but ${locales.join(', ')} are`)
    }

    const codes = locales.map((locale) => {
        return locale.toLowerCase()
    })
    if (!codes.includes(lang.toLowerCase())) {
        issues.push(`lang is "${lang}", which has no directory; found ${locales.join(', ')}`)
    }

    if (issues.length > 0) {
        const list = issues
            .map((issue) => {
                return `  ${issue}`
            })
            .join('\n')
        throw new Error(`${names.product}: mixed ${names.content} tree\n${list}\n${names.remedy}`)
    }
}

/** The locale codes of the tree under `dir`, lower case and sorted: `pinned`
 *  when set, else detected, none when false. Once localised, the tree is
 *  checked, and its errors named by `names`. */
export function resolveLocaleTree(
    dir: string,
    pinned: string[] | false | undefined,
    lang: string,
    names: LocaleTreeNames,
): string[] {
    if (pinned === false) {
        return []
    }

    const locales = pinned ?? detectLocales(dir, lang)
    // A pinned list skips detection, and with it the missing-directory guard;
    // the package warns about that case with better words than readdir does.
    if (locales.length === 0 || !existsSync(dir)) {
        return []
    }

    validateLocaleTree(dir, locales, lang, names)
    return locales
        .map((locale) => {
            return locale.toLowerCase()
        })
        .toSorted()
}
