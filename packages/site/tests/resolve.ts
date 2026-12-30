import type { BlogResolvedConfig } from '../src/content/blog/config.ts'
import type { DocsResolvedConfig } from '../src/content/docs/config.ts'
import type { Project } from '../src/content/project.ts'
import { join } from 'node:path'
import { parseConfig, resolveConfig, type SiteResolvedConfig, type SiteUserConfig } from '../src/config.ts'
import { inferRepo } from '../src/content/infer.ts'

/** A project with Astro's default directories and settings below `root`. */
export function projectAt(root: string, settings: Partial<Project> = {}): Project {
    return {
        root,
        publicDir: join(root, 'public'),
        srcDir: join(root, 'src'),
        repo: inferRepo(root),
        trailingSlash: true,
        hasSite: true,
        ...settings,
    }
}

/** `options` as a site resolves them in `project`. */
export function resolveIn(project: Project, options: SiteUserConfig): SiteResolvedConfig {
    return resolveConfig(parseConfig(options), project)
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
