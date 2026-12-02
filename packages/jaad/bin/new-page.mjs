import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { isHidden, languageDirectory } from '@jaamd/site/disk.mjs'
import { isLocale } from '@jaamd/site/locale-codes.mjs'
import { slug } from 'github-slugger'

const USAGE = `Usage: jaad new "Title of the page" [--chapter <name>] [--lang <code>] [--docs-dir <dir>]

  --chapter <name>  the chapter the page goes in, as guides; made when missing
  --lang <code>     the language directory of docs in several, as it or en
  --docs-dir <dir>  where the pages are, ./docs by default: the config is not read`

/** An order prefix and the name after it: `02-guides`. */
const NUMBERED = /^(\d+)-(.+)$/

/** The arguments of `jaad`, or the message to print instead. */
export function parseArgs(args) {
    const [command, ...rest] = args
    if (command !== 'new') {
        return { error: USAGE }
    }

    let title = null
    let chapter = null
    let lang = null
    let docsDir = 'docs'
    for (let at = 0; at < rest.length; at++) {
        const arg = rest[at]
        if (arg === '--chapter') {
            chapter = rest[++at]
            if (!chapter || !slug(chapter)) {
                return { error: '--chapter needs a name, as guides' }
            }
            if (chapter.includes('/')) {
                return { error: '--chapter takes one name: chapters do not nest' }
            }
        } else if (arg === '--lang') {
            lang = rest[++at]
            if (!lang || !isLocale(lang)) {
                return { error: '--lang needs a language code, as it or pt-BR' }
            }
        } else if (arg === '--docs-dir') {
            docsDir = rest[++at]
            if (!docsDir) {
                return { error: '--docs-dir needs a directory' }
            }
        } else if (arg.startsWith('--')) {
            return { error: `unknown option ${arg}\n\n${USAGE}` }
        } else if (title === null) {
            title = arg
        } else {
            return { error: `one title only: quote it, as jaad new "${title} ${arg}"` }
        }
    }

    if (!title || !slug(title)) {
        return { error: USAGE }
    }
    return { title, chapter, lang, docsDir }
}

/** The entries of `dir` that make the docs: visible pages and chapters. */
function docsEntries(dir) {
    if (!existsSync(dir)) {
        return []
    }

    return readdirSync(dir, { withFileTypes: true }).filter((entry) => {
        if (isHidden(entry.name)) {
            return false
        }
        return entry.isDirectory() || entry.name.endsWith('.md')
    })
}

/** An entry's name as its url has it: without the order prefix and `.md`. */
function cleanName(name) {
    const bare = name.endsWith('.md') ? name.slice(0, -'.md'.length) : name
    const numbered = NUMBERED.exec(bare)
    return slug(numbered ? numbered[2] : bare)
}

/** The prefix after the highest one in `dir`. Pages and chapters share one
 *  order; the prefix is as wide as the widest there, two digits at least. */
export function nextPrefix(dir) {
    let highest = 0
    let width = 2

    for (const entry of docsEntries(dir)) {
        const numbered = NUMBERED.exec(entry.name)
        if (!numbered) {
            continue
        }

        const digits = numbered[1]
        highest = Math.max(highest, Number.parseInt(digits, 10))
        width = Math.max(width, digits.length)
    }

    return String(highest + 1).padStart(width, '0')
}

/** The chapter of `dir` named `chapter`, matched as its url has it, or a new
 *  one after the rest. */
function chapterDir(dir, chapter) {
    const name = slug(chapter)
    const existing = docsEntries(dir).find((entry) => {
        return entry.isDirectory() && cleanName(entry.name) === name
    })
    if (existing) {
        return join(dir, existing.name)
    }

    return join(dir, `${nextPrefix(dir)}-${name}`)
}

/** The new page's file and its text: the title, as the page's heading. */
export function newPage({ title, chapter = null, lang = null, docsDir }, cwd) {
    const root = languageDirectory(join(cwd, docsDir), lang, { shownDir: docsDir, what: 'page' })
    const parent = chapter ? chapterDir(root, chapter) : root
    const name = slug(title)

    // Two files on one url stop the build: say so before writing the second.
    const taken = docsEntries(parent).find((entry) => {
        return entry.isFile() && cleanName(entry.name) === name
    })
    if (taken) {
        const shown = relative(cwd, join(parent, taken.name))
        throw new Error(`${shown} has that url already. Pick another title, or edit that file.`)
    }

    const file = join(parent, `${nextPrefix(parent)}-${name}.md`)
    return { file, source: `# ${title}\n\n` }
}

/** Writes the page, unless a file is already there. Returns the message to print. */
export function writePage(page, cwd) {
    const shown = relative(cwd, page.file)
    if (existsSync(page.file)) {
        throw new Error(`${shown} already exists. Pick another title, or edit that file.`)
    }

    mkdirSync(dirname(page.file), { recursive: true })
    writeFileSync(page.file, page.source)
    return `Wrote ${shown}`
}
