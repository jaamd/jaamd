import type { BlogResolvedConfig } from '../src/content/blog/config.ts'
import type { DocsResolvedConfig } from '../src/content/docs/config.ts'
import type { ProjectPaths } from '../src/content/paths.ts'
import { join } from 'node:path'
import { parseConfig, resolveConfig, type SiteResolvedConfig, type SiteUserConfig } from '../src/config.ts'
import { inferRepo } from '../src/content/infer.ts'

/** A project with Astro's default directories below `root`. */
export function projectAt(root: string): ProjectPaths {
    return { root, publicDir: join(root, 'public'), srcDir: join(root, 'src') }
}

/** `options` as a site with `site` set resolves them in the project at `paths`. */
export function resolveIn(paths: ProjectPaths, options: SiteUserConfig, hasSite = true): SiteResolvedConfig {
    const facts = { root: paths.root, repo: inferRepo(paths.root), trailingSlash: true, hasSite }
    return resolveConfig(parseConfig(options), paths, facts)
}

/** The docs of a site with `options` in the project at `root`, and its defaults. */
export function resolveDocs(options: SiteUserConfig['docs'], root: string, lang?: string): DocsResolvedConfig {
    const { docs } = resolveIn(projectAt(root), { title: 'T', docs: options, ...(lang ? { lang } : {}) })
    if (!docs) {
        throw new Error('no docs')
    }
    return docs
}

/** The blog of a site with `options` in the project at `root`, and its defaults. */
export function resolveBlog(options: SiteUserConfig['blog'], root: string, lang?: string): BlogResolvedConfig {
    const { blog } = resolveIn(projectAt(root), { title: 'T', blog: options, ...(lang ? { lang } : {}) })
    if (!blog) {
        throw new Error('no blog')
    }
    return blog
}
