import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { isHidden, languageDirectory } from '@jaamd/site/disk.mjs'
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

const pad = (value) => {
    return String(value).padStart(2, '0')
}

/** The day of `date` where its author is, as `2026-11-22`: in UTC, a post
 *  begun just after midnight in Rome would be dated the day before. */
export function localDay(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// As `postSlug` in src/model/posts.ts reads a file name: a date before it is not part of the url.
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}-(.+)$/

/** The entry of `dir` already served at the slug `name`: a post's file, or
 *  the directory of its `index.md`, with or without a date. */
function takenBy(dir, name) {
    if (!existsSync(dir)) {
        return undefined
    }

    return readdirSync(dir, { withFileTypes: true }).find((entry) => {
        if (isHidden(entry.name)) {
            return false
        }

        const isPost = entry.isDirectory() ? existsSync(join(dir, entry.name, 'index.md')) : entry.name.endsWith('.md')
        if (!isPost) {
            return false
        }

        const bare = entry.name.replace(/\.md$/, '')
        const undated = DATE_PREFIX.exec(bare)?.[1] ?? bare
        return slug(undated) === name
    })
}

/** The new post's file and its text, dated `today`. */
export function newPost({ title, dir, lang = null, blogDir }, cwd, today) {
    const name = slug(title)
    const parent = languageDirectory(join(cwd, blogDir), lang, { shownDir: blogDir, what: 'post' })

    // Two posts on one url stop the build: say so before writing the second.
    const taken = takenBy(parent, name)
    if (taken) {
        const shown = relative(cwd, join(parent, taken.name))
        throw new Error(`${shown} has that url already. Pick another title, or edit that post.`)
    }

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
