import type { AstroConfig } from 'astro'
import { fileURLToPath } from 'node:url'
import { inferRepo, type RepoInfo } from './infer.ts'
import { pageUrlsEndWithSlash } from './urls.ts'

/** What the site reads of the project it is in. */
export interface Project {
    /** Its directories, absolute. */
    root: string
    publicDir: string
    srcDir: string
    /** Null outside a repository. */
    repo: RepoInfo | null
    /** Whether Astro ends page urls with a slash. */
    trailingSlash: boolean
    /** Whether Astro's `site` is set: absolute URLs need it. */
    hasSite: boolean
}

/** The project whose config Astro resolved. */
export function readProject(config: AstroConfig): Project {
    const root = fileURLToPath(config.root)
    return {
        root,
        publicDir: fileURLToPath(config.publicDir),
        srcDir: fileURLToPath(config.srcDir),
        repo: inferRepo(root),
        trailingSlash: pageUrlsEndWithSlash(config),
        hasSite: Boolean(config.site),
    }
}
