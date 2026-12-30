import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs as parse } from 'node:util'
import { TEMPLATES } from './templates.mjs'

/** The usage of `npm create @jaamd`. */
export const HELP = `Usage: npm create @jaamd@latest [directory] -- [options]

npm hands options on only after --; pnpm, yarn and bun need no --.

  --here               Set up the project in the current directory.
  --template <name>    What to create:
                       docs       docs at /
                       site       landing page at /, docs at /docs
                       blog       posts at /
                       docs-blog  docs at /, blog at /blog
  --title <title>      Site title.
  --install            Install dependencies.
  --no-install         Write the files and stop.
  -h, --help           Show this.
`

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

/** Where the project goes: a directory or, however it was spelled, the current one. */
export function placeOf(typed) {
    const dir = expandHome(typed.trim())
    if (dir === '') {
        return { dir: null, here: false }
    }

    const here = resolve(dir) === resolve('.')
    return { dir: here ? null : dir, here }
}

const OPTIONS = {
    here: { type: 'boolean', default: false },
    template: { type: 'string' },
    title: { type: 'string' },
    install: { type: 'boolean' },
    help: { type: 'boolean', short: 'h', default: false },
}

export function parseArgs(argv) {
    // npm can leave its own `--` among the options it hands on.
    const args = argv.filter((arg) => {
        return arg !== '--'
    })
    const { values, positionals } = parse({ args, options: OPTIONS, allowPositionals: true, allowNegative: true })
    const { here, template } = values
    // A blank one, as an unset variable gives, is none.
    const title = values.title?.trim() || undefined

    if (positionals.length > 1) {
        throw new Error('only one directory can be provided.')
    }
    if (here && positionals.length > 0) {
        throw new Error('--here cannot be used together with a directory.')
    }
    if (template !== undefined && !Object.hasOwn(TEMPLATES, template)) {
        throw new Error(`unknown template ${template}; available: ${Object.keys(TEMPLATES).join(', ')}.`)
    }

    const [dir = ''] = positionals
    return { ...values, title, ...(here ? { dir: null } : placeOf(dir)) }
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

const RUNNERS = {
    npm: 'npx',
    pnpm: 'pnpm exec',
    yarn: 'yarn',
    bun: 'bunx',
}

/** What starts Astro. The project's own `dev` script may start something else. */
export function devCommand(pm, dev) {
    return dev.includes('astro') ? `${pm} run dev` : `${RUNNERS[pm]} astro dev`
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

    manifest.scripts = { ...manifest.scripts }
    for (const [script, command] of Object.entries(SCRIPTS)) {
        manifest.scripts[script] ??= command
    }

    const declared = { ...manifest.devDependencies, ...manifest.dependencies }
    for (const [dependency, range] of Object.entries(dependencies)) {
        if (!(dependency in declared)) {
            manifest.dependencies = { ...manifest.dependencies, [dependency]: range }
        }
    }

    return manifest
}

/** The manifest as text, indented as the file it replaces. */
export function formatManifest(manifest, source = '') {
    const indent = source.match(/^[ \t]+(?=")/m)?.[0] ?? 2
    return JSON.stringify(manifest, null, indent) + '\n'
}

const pad = (value) => {
    return String(value).padStart(2, '0')
}

/** The day of `date` where its author is, as `2026-11-22`. */
export function localDay(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
