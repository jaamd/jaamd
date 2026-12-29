import type { RepoInfo } from './infer.ts'
import type { AstroConfig } from 'astro'
import { fileURLToPath } from 'node:url'

/** The project's directories, absolute. */
export interface ProjectPaths {
    root: string
    publicDir: string
    srcDir: string
}

/** What the project tells the docs and the blog. */
export interface ProjectFacts {
    /** Absolute. */
    root: string
    /** Null outside a repository. */
    repo: RepoInfo | null
    /** Whether page urls end with a slash. */
    trailingSlash: boolean
    /** Whether Astro's `site` is set: absolute URLs need it. */
    hasSite: boolean
}

/** The directories Astro resolved. */
export function projectPaths(config: Pick<AstroConfig, 'root' | 'publicDir' | 'srcDir'>): ProjectPaths {
    return {
        root: fileURLToPath(config.root),
        publicDir: fileURLToPath(config.publicDir),
        srcDir: fileURLToPath(config.srcDir),
    }
}
