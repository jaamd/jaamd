import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { isLocale } from '@jaamd/site/locale-codes.mjs'
import { slug } from 'github-slugger'

const USAGE = `Usage: jaab new "Title of the post" [--dir] [--lang <code>] [--blog-dir <dir>]

  --dir             a directory with index.md, for images beside the post
  --lang <code>     the language directory of a blog in several, as it or en
  --blog-dir <dir>  where the posts are, ./blog by default: the config is not read`

/** The arguments of `jaab`, or the message to print instead. */
export function parseArgs(args) {
    const [command, ...rest] = args
    if (command !== 'new') {
        return { error: USAGE }
    }

    let title = null
    let dir = false
    let lang = null
    let blogDir = 'blog'
    for (let at = 0; at < rest.length; at++) {
        const arg = rest[at]
        if (arg === '--dir') {
            dir = true
        } else if (arg === '--lang') {
            lang = rest[++at]
            if (!lang || !isLocale(lang)) {
                return { error: '--lang needs a language code, as it or pt-BR' }
            }
        } else if (arg === '--blog-dir') {
            blogDir = rest[++at]
            if (!blogDir) {
                return { error: '--blog-dir needs a directory' }
            }
        } else if (arg.startsWith('--')) {
            return { error: `unknown option ${arg}\n\n${USAGE}` }
        } else if (title === null) {
            title = arg
        } else {
            return { error: `one title only: quote it, as jaab new "${title} ${arg}"` }
        }
    }

    if (!title || !slug(title)) {
        return { error: USAGE }
    }
    return { title, dir, lang, blogDir }
}

/** The language directories below `blogDir`, as written on disk, and
 *  whether the blog has the shape of a localised one: every visible entry a
 *  language directory. The config, which says so, is not read. */
function languageTree(blogDir) {
    if (!existsSync(blogDir)) {
        return { languages: [], localised: false }
    }

    const entries = readdirSync(blogDir, { withFileTypes: true }).filter((entry) => {
        return !entry.name.startsWith('.')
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

/** Where the post goes: `blogDir`, or its directory for `lang`. In a
 *  localised blog, a post outside the language directories stops the build,
 *  so it needs its language. `shownDir` names `blogDir` in the error. */
function postDir(blogDir, lang, shownDir) {
    const { languages, localised } = languageTree(blogDir)
    if (lang === null) {
        if (localised) {
            const found = languages.join(', ')
            throw new Error(
                `${shownDir} holds language directories only (${found}). Add --lang with the post's language.`,
            )
        }
        return blogDir
    }

    // The directory as written, so `pt-br` finds `pt-BR`.
    const existing = languages.find((language) => {
        return language.toLowerCase() === lang.toLowerCase()
    })
    return join(blogDir, existing ?? lang)
}

const pad = (value) => {
    return String(value).padStart(2, '0')
}

/** The day of `date` where its author is, as `2026-11-22`: in UTC, a post
 *  begun just after midnight in Rome would be dated the day before. */
export function localDay(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** The new post's file and its text, dated `today`. */
export function newPost({ title, dir, lang = null, blogDir }, cwd, today) {
    const name = slug(title)
    const parent = postDir(join(cwd, blogDir), lang, blogDir)
    const file = join(parent, dir ? join(name, 'index.md') : `${name}.md`)
    const day = localDay(today)
    // JSON is YAML too: the title keeps its quotes and colons.
    const source = `---\ntitle: ${JSON.stringify(title)}\ndate: ${day}\n---\n\n`
    return { file, source }
}

/** Writes the post, unless a file is already there. Returns the message to print. */
export function writePost(post, cwd) {
    const shown = relative(cwd, post.file)
    if (existsSync(post.file)) {
        throw new Error(`${shown} already exists. Pick another title, or edit that file.`)
    }
    mkdirSync(dirname(post.file), { recursive: true })
    writeFileSync(post.file, post.source)
    return `Wrote ${shown}`
}
