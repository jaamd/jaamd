import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { packPackage, run, temporaryDirectory } from '../../../core/tests/consumer/helpers.mjs'

export * from '../../../core/tests/consumer/helpers.mjs'

const REACT = fileURLToPath(new URL('../..', import.meta.url))
const CORE = fileURLToPath(new URL('../../../core', import.meta.url))

/** A project holding `files`, with `dependencies` and this workspace's `@jaamd/react` installed. */
export function installedProject(name, dependencies, files) {
    const project = temporaryDirectory(`jaamd-react-${name}-`)
    const manifest = {
        name: `react-consumer-${name}`,
        private: true,
        type: 'module',
        dependencies: {
            '@jaamd/core': `file:${packPackage(CORE)}`,
            '@jaamd/react': `file:${packPackage(REACT)}`,
            ...dependencies,
        },
    }

    for (const [path, content] of Object.entries({ ...files, 'package.json': JSON.stringify(manifest) })) {
        mkdirSync(dirname(join(project, path)), { recursive: true })
        writeFileSync(join(project, path), content)
    }

    run('npm', ['install', '--no-audit', '--no-fund'], project)
    return project
}
