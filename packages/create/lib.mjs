import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs as parse } from 'node:util'
import { TEMPLATES } from './templates.mjs'

// Where the help's descriptions start, under the options'.
const HELP_COLUMN = ' '.repeat(30)

/** The templates' column of the help: each name, padded, then what it makes. */
function templateLines() {
    const names = Object.keys(TEMPLATES)
    const width = Math.max(
        ...names.map((name) => {
            return name.length
        }),
    )
    return names
        .map((name) => {
            return `${HELP_COLUMN}${name.padEnd(width)}  ${TEMPLATES[name].hint}`
        })
        .join('\n')
}

/** The usage of `npm create @jaamd`. */
export function helpOf() {
    return `Usage: npm create @jaamd@latest [directory] -- [options]

npm hands options on only after --; pnpm, yarn and bun need no --.

  --here                    Set up the project in the current directory.
  --template <name>         What to create:
${templateLines()}
  --title <title>           Site title.
  --install                 Install dependencies.
  --no-install              Write the files and stop.
  -h, --help                Show this.
`
}

/** Errors are thrown without the command's name, which the entry point adds. */
export function fail(message) {
    throw new Error(message)
}

/** A prompt answer reaches no shell, so `~` is expanded here. */
function expandHome(dir) {
    if (dir === '~') {
        return homedir()
    }
    if (dir.startsWith('~/')) {
        return join(homedir(), dir.slice(2))
    }
    return dir
}

/** A path naming the current directory is --here, however it was spelled. */
export function normaliseDir(args) {
    if (typeof args.dir === 'string') {
        const dir = expandHome(args.dir.trim())
        args.dir = dir === '' ? null : dir
    }
    if (args.dir && resolve(args.dir) === resolve('.')) {
        args.here = true
        args.dir = null
    }
    return args
}

const OPTIONS = {
    here: { type: 'boolean', default: false },
    template: { type: 'string' },
    title: { type: 'string' },
    install: { type: 'boolean' },
    'no-install': { type: 'boolean' },
    help: { type: 'boolean', short: 'h', default: false },
}

/** Whether to install dependencies, null when no option says so. */
function installChoice(values) {
    if (values.install && values['no-install']) {
        fail('--install and --no-install cannot be used together.')
    }
    if (values.install) {
        return true
    }
    return values['no-install'] ? false : null
}

export function parseArgs(argv) {
    // npm can leave its own `--` among the options it hands on.
    const args = argv.filter((arg) => {
        return arg !== '--'
    })
    const { values, positionals } = parse({ args, options: OPTIONS, allowPositionals: true })
    const { here, template = null, title = null, help } = values
    const [dir = null, ...others] = positionals

    if (others.length > 0) {
        fail('only one directory can be provided.')
    }
    if (here && dir) {
        fail('--here cannot be used together with a directory.')
    }
    if (template !== null && !Object.hasOwn(TEMPLATES, template)) {
        fail(`unknown template ${template}; available: ${Object.keys(TEMPLATES).join(', ')}.`)
    }

    return normaliseDir({ here, dir, template, title, install: installChoice(values), help })
}

/** Quotes a path for the commands we print. */
export const quoteArg = (value) => {
    return /^[\w./@-]+$/.test(value) ? value : `"${value.replace(/(["\\$`])/g, '\\$1')}"`
}

/** "my-docs" becomes "My Docs", which is right often enough to offer. */
export const titleFrom = (name) => {
    return (
        name
            .replace(/^@[^/]+\//, '')
            .split(/[-_.\s]+/)
            .filter(Boolean)
            .map((word) => {
                return word[0].toUpperCase() + word.slice(1)
            })
            .join(' ') || 'My Site'
    )
}

export function packageManager() {
    const agent = process.env.npm_config_user_agent ?? ''
    for (const name of ['pnpm', 'yarn', 'bun']) {
        if (agent.startsWith(name)) {
            return name
        }
    }
    return 'npm'
}

const PACKAGE_RUNNERS = {
    npm: 'npx',
    pnpm: 'pnpm exec',
    yarn: 'yarn',
    bun: 'bunx',
}

/** How to start Astro: the `dev` script, unless the project uses that name for something else. */
export function devCommand(pm, scripts = {}) {
    const dev = scripts.dev
    if (typeof dev !== 'string' || /\bastro\b/.test(dev)) {
        return `${pm} run dev`
    }
    return `${PACKAGE_RUNNERS[pm]} astro dev`
}

const SCRIPTS = {
    dev: 'astro dev',
    build: 'astro build',
    preview: 'astro preview',
}

/**
 * The manifest with what the template needs added: the missing scripts, after the
 * existing ones, and the missing dependencies. `type` is set only on a manifest
 * we create: adding it to someone's library would change how Node reads every
 * file in it, and `astro.config.mjs` is ESM either way.
 */
export function completeManifest(existing, { name, dependencies }) {
    const manifest = existing ? structuredClone(existing) : { name, private: true, type: 'module' }

    const scripts = { ...manifest.scripts }
    for (const [script, command] of Object.entries(SCRIPTS)) {
        if (!(script in scripts)) {
            scripts[script] = command
        }
    }
    manifest.scripts = scripts

    const declared = { ...manifest.devDependencies, ...manifest.dependencies }
    const missing = Object.entries(dependencies).filter(([dependency]) => {
        return !(dependency in declared)
    })
    if (missing.length > 0) {
        manifest.dependencies = { ...manifest.dependencies, ...Object.fromEntries(missing) }
    }

    return manifest
}

/** The manifest as text, indented as the file it replaces. */
export function formatManifest(manifest, source = null) {
    const indent = source?.match(/^[ \t]+(?=")/m)?.[0] ?? 2
    return JSON.stringify(manifest, null, indent) + '\n'
}

export function missingAnswers(args) {
    const missing = []
    if (!args.here && !args.dir) {
        missing.push('directory ([directory] or --here)')
    }
    if (!args.template) {
        missing.push('template (--template <name>)')
    }
    if (!args.title) {
        missing.push('title (--title <title>)')
    }
    if (args.install === null) {
        missing.push('installation (--install or --no-install)')
    }
    return missing
}

const pad = (value) => {
    return String(value).padStart(2, '0')
}

/** The day of `date` where its author is, as `2026-11-22`, as `jaab new` dates a post. */
export function localDay(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
