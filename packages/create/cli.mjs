import { spawnSync } from 'node:child_process'
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { isDeepStrictEqual, styleText } from 'node:util'
import * as p from '@clack/prompts'
import {
    completeManifest,
    devCommand,
    formatManifest,
    HELP,
    localDay,
    packageManager,
    parseArgs,
    placeOf,
    quoteArg,
    titleFrom,
} from './lib.mjs'
import { TEMPLATES } from './templates.mjs'

// Every package is released at one version: this one's is the site's.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const DEPENDENCIES = { astro: '^7.4.2', '@jaamd/site': `^${version}` }
const SETUP_URL = 'https://docs.jaamd.org/site/getting-started/installation#manual-installation'

/** What the templates write and never merge: a project that has any of these is set up by hand. */
const CONFIGURATIONS = ['astro.config.{ts,mts,mjs,js}', 'src/content.config.{ts,mts,mjs,js}']
const CONTENT_CONFIG = 'src/content.config.ts'
const HOME_PAGE = 'src/pages/index.{astro,md,mdx,html,js,ts}'

const IGNORED_WHEN_EMPTY = ['.git', '.gitignore', '.DS_Store', 'Thumbs.db']

/** Missing, or holding nothing but repository and system files. A file is not empty. */
function isEmptyDirectory(target) {
    if (!existsSync(target)) {
        return true
    }
    if (!statSync(target).isDirectory()) {
        return false
    }

    return readdirSync(target).every((entry) => {
        return IGNORED_WHEN_EMPTY.includes(entry)
    })
}

// ── Prompts ──────────────────────────────────────────────────────────────────

/** The answer to a prompt. Cancelling one leaves, with nothing written. */
function answered(value) {
    if (p.isCancel(value)) {
        p.cancel('Setup cancelled.')
        process.exit(1)
    }
    return value
}

/** What is typed, or `fallback` when that is nothing but spaces. */
async function askText({ message, fallback, validate }) {
    const typed = answered(await p.text({ message, placeholder: fallback, defaultValue: fallback, validate }))
    return typed.trim() || fallback
}

async function askTemplate() {
    const options = Object.entries(TEMPLATES).map(([value, { label, hint }]) => {
        return { value, label, hint }
    })
    return answered(await p.select({ message: 'What are you building?', options }))
}

async function askDirectory(template) {
    const fallback = TEMPLATES[template].dir

    const typed = await askText({
        message: 'Where should we create the project?',
        fallback,
        validate(value) {
            const { dir, here } = placeOf(value?.trim() || fallback)
            if (!here && !isEmptyDirectory(resolve(dir))) {
                return `${dir} is not empty: pick another directory, or run this inside it with --here.`
            }
            return undefined
        },
    })
    return placeOf(typed)
}

// ── The project ──────────────────────────────────────────────────────────────

/** Stops before anything is written in a project the templates do not fit. */
function refuse(reason) {
    throw new Error(`${reason}.\nNo files were changed. Add the site by hand: ${SETUP_URL}`)
}

/** The manifest of an existing project and its text, null when it has none. */
function readProject(target, template) {
    const configurations = globSync(CONFIGURATIONS, { cwd: target })
    if (configurations.length > 0) {
        refuse(`the project already has ${configurations.join(' and ')}`)
    }

    // The other templates have a ready-made page there, and the build stops at two.
    const [homePage] = globSync(HOME_PAGE, { cwd: target })
    if (homePage && template !== 'site') {
        refuse(`the project has a home page, ${homePage}: only the site template leaves / to it`)
    }

    const file = join(target, 'package.json')
    if (!existsSync(file)) {
        return null
    }

    // Some Windows editors open a file with a byte order mark, which npm accepts.
    const source = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    try {
        return { source, manifest: JSON.parse(source) }
    } catch {
        throw new Error('package.json is not valid JSON. No files were changed.')
    }
}

/** Every answer the options left open: asked for, or without a terminal the default of each prompt. */
async function completeAnswers(args) {
    const interactive = process.stdin.isTTY && process.stdout.isTTY
    if (interactive) {
        process.stdout.write('\n')
        p.intro(`📝 ${styleText('cyan', 'JAAMD')} · Write Markdown. Get docs, a blog, or both.`)
    } else if (!args.template || (!args.here && !args.dir)) {
        throw new Error('without a terminal, give a directory or --here, and --template.')
    }

    const template = args.template ?? (await askTemplate())
    const { dir, here } = args.here || args.dir ? args : await askDirectory(template)

    const target = resolve(dir ?? '.')
    if (!here && !isEmptyDirectory(target)) {
        throw new Error(`${dir} exists and is not empty. Use --here inside it to add the site.`)
    }
    const project = here ? readProject(target, template) : null

    let { title, install } = args
    const suggested = titleFrom(project?.manifest.name ?? basename(target))
    if (interactive) {
        title ??= await askText({ message: 'Site title', fallback: suggested })
        install ??= answered(await p.confirm({ message: 'Install dependencies now?' }))
    }

    return { template, dir, target, project, title: title ?? suggested, install: install ?? true }
}

// ── The files ────────────────────────────────────────────────────────────────

/** Every file of a layer of a template, as a path from it with forward slashes. */
function filesOf(layer, prefix = '') {
    const entries = readdirSync(join(import.meta.dirname, 'templates', layer, prefix), { withFileTypes: true })
    const files = entries.flatMap((entry) => {
        const path = `${prefix}${entry.name}`
        return entry.isDirectory() ? filesOf(layer, `${path}/`) : [path]
    })
    return files.toSorted()
}

/** Whether it wrote the file. One that is there is the user's, and stays: `wx`
 *  also refuses a symlink, even one that points nowhere yet. */
function writeNew(file, contents) {
    mkdirSync(dirname(file), { recursive: true })

    try {
        writeFileSync(file, contents, { flag: 'wx' })
        return true
    } catch (error) {
        if (error.code !== 'EEXIST') {
            throw error
        }
        return false
    }
}

/** Writes what the project lacks: the files of the template, then its manifest.
 *  Gives the manifest, and a line on each file. */
function scaffold({ target, project, title, template }) {
    const has = (pattern) => {
        return globSync(pattern, { cwd: target }).length > 0
    }

    const { layers, content } = TEMPLATES[template]
    // No sample page beside Markdown that is there already.
    const keptDirs = content.filter((dir) => {
        return has(`${dir}/**/*.md`)
    })
    // The site prefers the .svg, so ours would quietly outrank an existing icon.
    const hasFavicon = has('public/favicon.{svg,ico,png}')
    const hasHomePage = has(HOME_PAGE)

    /** Whether the project has something else in place of a file. */
    const isTaken = (path) => {
        const [topDir] = path.split('/')
        if (topDir === 'src') {
            // The rest of src/ is the home page and what it needs.
            return hasHomePage && path !== CONTENT_CONFIG
        }
        return keptDirs.includes(topDir) || (path === 'public/favicon.svg' && hasFavicon)
    }

    const lines = keptDirs.map((dir) => {
        return `kept     ${dir}/`
    })
    for (const layer of layers) {
        for (const path of filesOf(layer)) {
            if (isTaken(path)) {
                continue
            }

            const source = readFileSync(join(import.meta.dirname, 'templates', layer, path), 'utf8')
            // The title replaces the whole literal, so it keeps its JSON escaping.
            const contents = source
                .replaceAll('"__SITE_TITLE__"', () => {
                    return JSON.stringify(title)
                })
                .replaceAll('__TODAY__', localDay(new Date()))

            // npm strips `.gitignore` from published tarballs, so it ships renamed.
            const destination = path === '_gitignore' ? '.gitignore' : path
            const isNew = writeNew(join(target, destination), contents)
            lines.push(`${isNew ? 'created ' : 'kept    '} ${destination}`)
        }
    }

    const manifest = completeManifest(project?.manifest, { name: basename(target), dependencies: DEPENDENCIES })
    if (isDeepStrictEqual(manifest, project?.manifest)) {
        lines.push('kept     package.json')
    } else {
        writeFileSync(join(target, 'package.json'), formatManifest(manifest, project?.source))
        lines.push(`${project ? 'updated ' : 'created '} package.json`)
    }
    return { manifest, lines }
}

function installDependencies(pm, target) {
    const options = { cwd: target, stdio: 'inherit' }
    // npm and pnpm are .cmd shims on Windows, run through a shell, which
    // takes one command line rather than an argument list.
    const result =
        process.platform === 'win32'
            ? spawnSync(`${pm} install`, { ...options, shell: true })
            : spawnSync(pm, ['install'], options)
    if (result.status !== 0) {
        throw new Error(result.error ? `could not run ${pm}: ${result.error.message}` : `${pm} install failed.`)
    }
}

// ── The command ──────────────────────────────────────────────────────────────

async function create(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        console.log(HELP)
        return
    }

    const { template, dir, target, project, title, install } = await completeAnswers(args)
    const { manifest, lines } = scaffold({ template, target, project, title })
    p.log.success(title)
    p.log.step(lines.join('\n'))

    const pm = packageManager()
    if (install) {
        installDependencies(pm, target)
    }

    const commands = []
    if (dir) {
        commands.push(`cd ${quoteArg(dir)}`)
    }
    if (!install) {
        commands.push(`${pm} install`)
    }
    commands.push(devCommand(pm, manifest.scripts.dev))

    const content = TEMPLATES[template].content.join('/ and ')
    p.note(`${commands.join('\n')}\n\nStart writing in ${content}/`, 'Next steps')
    p.outro('Happy writing! ✨')
}

/** Runs `npm create @jaamd` with its arguments. */
export async function main(argv) {
    try {
        await create(argv)
    } catch (error) {
        p.log.error(`create-jaamd: ${error.message}`, { output: process.stderr })
        process.exitCode = 1
    }
}
