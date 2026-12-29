import type { ProjectFacts } from './content/paths.ts'
import type { RedirectSource } from './content/redirects.ts'
import type { AstroConfig, AstroIntegration, AstroIntegrationLogger, HookParameters } from 'astro'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import sitemap from '@astrojs/sitemap'
import jaamd from '@jaamd/astro'
import {
    parseConfig,
    resolveConfig,
    resolveOgImageRenderer,
    resolveStylesheets,
    shikiTheme,
    type SiteConfig,
    type SiteResolvedConfig,
    type SiteUserConfig,
} from './config.ts'
import { inferRepo } from './content/infer.ts'
import { projectPaths } from './content/paths.ts'
import { mergeRedirects, setupRedirects } from './content/redirects.ts'
import { pageUrlsEndWithSlash } from './content/urls.ts'
import { setupBlog } from './setup/blog.ts'
import { setupDocs } from './setup/docs.ts'
import {
    PART_LABELS,
    baseInside,
    hasProjectPage,
    projectClashes,
    projectFileAt,
    type PartName,
    type SetupParams,
} from './setup/parts.ts'
import { projectFonts, shellFonts } from './shell/fonts.ts'
import { THEME_CSS_ID, siteVirtualPlugin } from './virtual.ts'

type Redirects = ReturnType<typeof setupRedirects>
type ResolvedRoutes = HookParameters<'astro:routes:resolved'>['routes']

const NAME = '@jaamd/site'

const PAGE_EXTENSIONS = ['astro', 'md', 'mdx', 'html', 'js', 'ts']

const ENDPOINT_EXTENSIONS = ['js', 'mjs', 'ts', 'mts']

const ROOT_LLMS_FILES = ['llms.txt', 'llms-full.txt']

/** Whether the project adds the integration `name` itself. */
function hasIntegration(integrations: { name: string }[], name: string): boolean {
    return integrations.some((integration) => {
        return integration.name === name
    })
}

/** One `site()`, which sets JAAMD up itself: a second of either would load its
 *  styles and scripts twice. */
function assertIntegrations(integrations: { name: string }[]): void {
    const sites = integrations.filter((integration) => {
        return integration.name === NAME
    })
    if (sites.length > 1) {
        throw new Error('jaamd: site() is in the integrations twice. Keep one, with docs and blog in it.')
    }

    if (hasIntegration(integrations, '@jaamd/astro')) {
        throw new Error(
            'jaamd: the project adds jaamd() to its integrations, and site() already sets it up.\n' +
                '  Remove jaamd() from astro.config, and give its theme to site() as theme.',
        )
    }
}

/** The docs and the blog each at a base of its own. */
function assertSeparateBases({ docs, blog }: SiteResolvedConfig): void {
    if (docs && blog && docs.base === blog.base) {
        throw new Error(
            `jaamd: the docs and the blog are both at "${docs.base || '/'}". ` +
                'Give each its own address with docs.routeBase and blog.routeBase.',
        )
    }
}

/** What a site without `site` in Astro's config goes without. */
function warnWithoutSite({ docs, blog }: SiteConfig, logger: AstroIntegrationLogger): void {
    if (docs?.llms || blog?.llms) {
        logger.warn(
            'site is not set, so llms.txt and the Markdown of each page link with relative URLs, ' +
                'which an agent reading them elsewhere cannot follow. Set site to the public URL.',
        )
    }
    if (blog && blog.feed !== false) {
        logger.warn('site is not set, so the blog has no rss.xml: a feed needs absolute URLs. Set site.')
    }
}

/** Who serves `/llms.txt`: the only part writing llms files when it is at the
 *  root, the site when both write them or that part is elsewhere, nobody when
 *  none does. */
export function rootLlmsServer({ docs, blog }: Pick<SiteResolvedConfig, 'docs' | 'blog'>): PartName | 'site' | null {
    const writesDocs = docs?.llms ?? false
    const writesBlog = blog?.llms ?? false

    if (!writesDocs && !writesBlog) {
        return null
    }
    if (writesDocs && !writesBlog && docs?.base === '') {
        return 'docs'
    }
    if (writesBlog && !writesDocs && blog?.base === '') {
        return 'blog'
    }
    return 'site'
}

/** Whose 404 the site serves, among the parts with ready-made pages: the one at
 *  the root, else the docs', else the blog's. */
export function notFoundPart({ docs, blog }: Pick<SiteResolvedConfig, 'docs' | 'blog'>): PartName | null {
    if (blog?.pages && blog.base === '') {
        return 'blog'
    }
    if (docs?.pages) {
        return 'docs'
    }
    return blog?.pages ? 'blog' : null
}

/** The site's own llms files, when no part alone serves them, unless the
 *  project has its own. */
function injectRootLlms({ config: astroConfig, injectRoute, logger }: SetupParams): void {
    const own = ROOT_LLMS_FILES.flatMap((file) => {
        const found = projectFileAt(file, ENDPOINT_EXTENSIONS, astroConfig.srcDir, astroConfig.publicDir)
        return found ? [relative(fileURLToPath(astroConfig.root), found)] : []
    })
    if (own.length > 0) {
        logger.info(`${own.join(' and ')} in the project: the site leaves out its own llms files.`)
        return
    }

    for (const file of ROOT_LLMS_FILES) {
        injectRoute({
            pattern: `/${file}`,
            entrypoint: fileURLToPath(new URL(`./content/routes/${file}.ts`, import.meta.url)),
            prerender: true,
        })
    }
}

/** The themed 404, unless the project has its own. */
function injectNotFound({ config: astroConfig, injectRoute }: SetupParams, config: SiteResolvedConfig): void {
    const part = notFoundPart(config)
    if (!part || projectFileAt('404', PAGE_EXTENSIONS, astroConfig.srcDir)) {
        return
    }

    injectRoute({
        pattern: '/404',
        entrypoint: fileURLToPath(new URL(`./shell/${part}/routes/404.astro`, import.meta.url)),
        prerender: true,
    })
}

/** The docs and the blog, each kept out of the other: the routes each serves,
 *  and the redirects of both. */
function setupParts(params: SetupParams, config: SiteResolvedConfig) {
    const { docs, blog } = config
    const rootLlms = rootLlmsServer(config)
    const claimed: Partial<Record<PartName, string[]>> = {}
    const redirects: RedirectSource[] = []

    if (docs) {
        const setup = setupDocs(params, config, docs, {
            rootLlms: rootLlms === 'docs',
            reserved: blog ? baseInside(blog.base, docs.base) : null,
        })
        claimed.docs = setup.routes
        redirects.push(setup.redirects)
    }
    if (blog) {
        const setup = setupBlog(params, config, blog, {
            rootLlms: rootLlms === 'blog',
            reserved: docs ? baseInside(docs.base, blog.base) : null,
        })
        claimed.blog = setup.routes
        redirects.push(setup.redirects)
    }

    if (rootLlms === 'site') {
        injectRootLlms(params)
    }
    injectNotFound(params, config)

    return { claimed, redirects: mergeRedirects(redirects) }
}

/** What the docs and the blog are resolved against. */
function projectFacts(astroConfig: AstroConfig, root: string): ProjectFacts {
    return {
        root,
        repo: inferRepo(root),
        trailingSlash: pageUrlsEndWithSlash(astroConfig),
        hasSite: Boolean(astroConfig.site),
    }
}

/** Parts whose pages are the project's to write, and are not there. */
function warnMissingPages(config: SiteResolvedConfig, routes: ResolvedRoutes, logger: AstroIntegrationLogger): void {
    for (const part of ['docs', 'blog'] as const) {
        const resolved = config[part]
        if (!resolved || resolved.pages || hasProjectPage(routes, resolved.base)) {
            continue
        }
        logger.warn(
            `${part}.pages is false, and the project has no page at ${resolved.base || '/'}, where links to ` +
                `${PART_LABELS[part]} lead. Write them in src/pages${resolved.base} with @jaamd/site/${part}, ` +
                `or remove ${part}.pages.`,
        )
    }
}

/**
 * The site: documentation, a blog, or both, from Markdown files. The options
 * are checked here, so a wrong one fails as the config loads; the rest is
 * resolved once Astro knows the project's directories.
 */
export default function site(options: SiteUserConfig): AstroIntegration {
    const config = parseConfig(options)

    let resolved: SiteResolvedConfig | null = null
    let claimed: Partial<Record<PartName, string[]>> = {}
    let watchRedirects: Redirects | null = null
    let command = 'build'

    return {
        name: NAME,
        hooks: {
            'astro:config:setup': async (params) => {
                const { updateConfig, injectScript, logger } = params
                command = params.command
                assertIntegrations(params.config.integrations)

                // Run in place rather than added with updateConfig, which would run it
                // after this hook: the site's Markdown plugins come after JAAMD's.
                const markdown = jaamd({ theme: shikiTheme(config) })
                await markdown.hooks['astro:config:setup']?.({ ...params, logger: logger.fork(markdown.name) })

                const paths = projectPaths(params.config)
                resolved = resolveConfig(
                    config,
                    paths,
                    projectFacts(params.config, paths.root),
                    projectFonts(params.config.fonts),
                )
                assertSeparateBases(resolved)

                const stylesheets = resolveStylesheets(config, paths)
                const inShell = Boolean(resolved.docs?.pages || resolved.blog?.pages)
                const astroConfig = updateConfig({
                    vite: {
                        plugins: [siteVirtualPlugin(resolved, stylesheets, resolveOgImageRenderer(config, paths))],
                    },
                    // Astro copies every family it is given into the build, used or not.
                    fonts: inShell ? shellFonts(params.config.fonts) : [],
                })
                if (stylesheets.theme) {
                    // As JAAMD's own styles: on every page, the project's included.
                    injectScript('page-ssr', `import ${JSON.stringify(THEME_CSS_ID)};`)
                }

                if (!astroConfig.site) {
                    warnWithoutSite(config, logger)
                }
                const parts = setupParts({ ...params, config: astroConfig }, resolved)
                claimed = parts.claimed
                watchRedirects = setupRedirects(params, parts.redirects)

                if (!astroConfig.site) {
                    return
                }
                if (hasIntegration(astroConfig.integrations, '@astrojs/sitemap')) {
                    logger.info('@astrojs/sitemap is in the project: the site adds no sitemap of its own.')
                } else {
                    updateConfig({ integrations: [sitemap()] })
                }
            },

            'astro:routes:resolved': ({ routes, logger }) => {
                if (!resolved) {
                    return
                }
                warnMissingPages(resolved, routes, logger)

                const clashes = projectClashes(routes, claimed)
                if (clashes.length === 0) {
                    return
                }

                const list = clashes
                    .map((clash) => {
                        return `  ${clash}`
                    })
                    .join('\n')
                const message =
                    `a page of the project takes the address of a ready-made one\n${list}\n` +
                    'Rename it, move the docs or the blog with routeBase, or set pages: false to write all their pages.'

                // A dev server stays up while the page is renamed.
                if (command === 'dev') {
                    logger.error(message)
                    return
                }
                throw new Error(`jaamd: ${message}`)
            },

            'astro:server:setup': ({ server }) => {
                watchRedirects?.(server)
            },
        },
    }
}
