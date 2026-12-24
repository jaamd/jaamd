import type { AstroConfig } from 'astro'
import { fileURLToPath } from 'node:url'

/** The project's directories, absolute. */
export interface ProjectPaths {
    root: string
    publicDir: string
    srcDir: string
}

/** The directories Astro resolved. */
export function projectPaths(config: Pick<AstroConfig, 'root' | 'publicDir' | 'srcDir'>): ProjectPaths {
    return {
        root: fileURLToPath(config.root),
        publicDir: fileURLToPath(config.publicDir),
        srcDir: fileURLToPath(config.srcDir),
    }
}
