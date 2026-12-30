/** Projects that install the packages of this workspace, as a reader's would from npm. */

import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { temporaryTree } from './tree.ts'

const PACKAGES = fileURLToPath(new URL('../packages', import.meta.url))

/** Each package, with those of this workspace it depends on. */
const TOGETHER = {
    core: ['core'],
    astro: ['astro', 'core'],
    react: ['react', 'core'],
    site: ['site', 'astro', 'core'],
}

/** The lowest Astro `@jaamd/<name>` accepts. */
export function lowestAstro(name) {
    const { peerDependencies } = JSON.parse(readFileSync(`${PACKAGES}/${name}/package.json`, 'utf8'))
    return peerDependencies.astro.replace('^', '')
}

/** What a command prints; its error has what it printed before failing. */
export function run(command, args, cwd) {
    try {
        return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe' })
    } catch (error) {
        throw new Error(`${command} ${args.join(' ')} failed\n${error.stdout}\n${error.stderr}`, { cause: error })
    }
}

/**
 * Packs a package, with pnpm so `workspace:` ranges become versions. Without
 * lifecycle scripts: test files pack in parallel, and the `prepare` of one would
 * delete a `dist` another is reading. `test:consumer` builds first.
 */
function pack(name) {
    const args = ['pack', '--pack-destination', temporaryTree(), '--json', '--config.ignore-scripts=true']
    return JSON.parse(run('pnpm', args, `${PACKAGES}/${name}`)).filename
}

/** `@jaamd/<name>` and those it depends on, each at the tarball it would be published as. */
function localPackages(name) {
    const packages = TOGETHER[name].map((packed) => {
        return [`@jaamd/${packed}`, `file:${pack(packed)}`]
    })
    return Object.fromEntries(packages)
}

/**
 * A project that installed `@jaamd/<name>` with npm or pnpm, and `dependencies`
 * from the registry. It has the files of the directory `fixture`, or `files`.
 */
export function installedProject(name, { fixture, files, dependencies, manager = 'npm' }) {
    const local = localPackages(name)
    const manifest = {
        name: 'consumer-test',
        private: true,
        type: 'module',
        dependencies: { ...dependencies, [`@jaamd/${name}`]: local[`@jaamd/${name}`] },
        overrides: local,
    }
    // What pnpm reads in place of the manifest. JSON is YAML.
    const workspace = { overrides: local, allowBuilds: { esbuild: true }, minimumReleaseAge: 0 }

    const project = temporaryTree({
        ...files,
        'package.json': JSON.stringify(manifest),
        'pnpm-workspace.yaml': JSON.stringify(workspace),
    })
    if (fixture) {
        cpSync(fixture, project, { recursive: true })
    }
    run(manager, ['install'], project)
    return project
}
