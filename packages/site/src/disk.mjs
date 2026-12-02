// Plain JavaScript: the packages' bins import it, and Node does not strip types below node_modules.

import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { isLocale } from './locale-codes.mjs'

/**
 * Whether a file or directory is left out of a content tree, as Astro's glob
 * loader leaves it: `.DS_Store`, a `.drafts/` directory. Code that walks a
 * tree on disk skips the same entries the collections never load.
 * @param {string} name
 * @returns {boolean}
 */
export function isHidden(name) {
    return name.startsWith('.')
}

/**
 * The language directories below `dir`, as written on disk, and whether the
 * tree has the shape of a localised one: every visible entry a language
 * directory. The config, which says so, is not read.
 * @param {string} dir
 * @returns {{ languages: string[]; localised: boolean }}
 */
export function languageTree(dir) {
    if (!existsSync(dir)) {
        return { languages: [], localised: false }
    }

    const entries = readdirSync(dir, { withFileTypes: true }).filter((entry) => {
        return !isHidden(entry.name)
    })
    const languages = entries
        .filter((entry) => {
            return entry.isDirectory() && isLocale(entry.name)
        })
        .map((entry) => {
            return entry.name
        })

    return { languages, localised: languages.length > 0 && languages.length === entries.length }
}

/**
 * Where a new file of a bin goes: `dir`, or its directory for `lang`, as
 * written on disk, so `pt-br` finds `pt-BR`. In a localised tree a file
 * outside the language directories stops the build, so it needs its language.
 * @param {string} dir
 * @param {string | null} lang
 * @param {{ shownDir: string; what: string }} names `dir` as the error shows it, and what the file is: `post`
 * @returns {string}
 */
export function languageDirectory(dir, lang, { shownDir, what }) {
    const { languages, localised } = languageTree(dir)
    if (lang === null) {
        if (localised) {
            const found = languages.join(', ')
            throw new Error(
                `${shownDir} holds language directories only (${found}). Add --lang with the ${what}'s language.`,
            )
        }
        return dir
    }

    const existing = languages.find((language) => {
        return language.toLowerCase() === lang.toLowerCase()
    })
    return join(dir, existing ?? lang)
}
