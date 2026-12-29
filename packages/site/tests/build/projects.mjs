import { fileURLToPath } from 'node:url'
import { projectsIn } from '../../../../tests/projects.mjs'

export { built, inline } from '../../../../tests/projects.mjs'

// Inside a fixture, so the projects resolve astro and @jaamd/site from its node_modules.
const FIXTURE = fileURLToPath(new URL('../fixture-docs', import.meta.url))

export const { project, removeProjects } = projectsIn(FIXTURE, {
    'src/content.config.ts': "export { collections } from '@jaamd/site/collections'\n",
})
