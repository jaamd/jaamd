import type { ProjectPaths } from '@jaamd/site/paths.ts'
import { join } from 'node:path'

/** A project with Astro's default directories below `root`. */
export function projectAt(root: string): ProjectPaths {
    return { root, publicDir: join(root, 'public'), srcDir: join(root, 'src') }
}
