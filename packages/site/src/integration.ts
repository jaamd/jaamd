import type { AstroIntegration, AstroIntegrationLogger } from 'astro'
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
import { installLinkPlugin } from './content/link-plugins.ts'
import { readProject } from './content/project.ts'
import { linkRoots } from './setup/links.ts'
import { assertFreeAliases, entrypointOf, siteRoutes } from './setup/routes.ts'
import { projectFonts, shellFonts } from './shell/fonts.ts'
import { THEME_CSS_ID, siteVirtualPlugin } from './virtual.ts'

const NAME = '@jaamd/site'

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

/**
 * The site: documentation, a blog, or both, from Markdown files. The options
 * are checked here, so a wrong one fails as the config loads; the rest is
 * resolved once Astro knows the project's directories.
 */
export default function site(options: SiteUserConfig): AstroIntegration {
    const config = parseConfig(options)

    return {
        name: NAME,
        hooks: {
            'astro:config:setup': async (params) => {
                const { updateConfig, injectRoute, injectScript, logger } = params
                assertIntegrations(params.config.integrations)

                // Run in place rather than added with updateConfig, which would run it
                // after this hook: the site's Markdown plugins come after JAAMD's.
                const markdown = jaamd({ theme: shikiTheme(config) })
                await markdown.hooks['astro:config:setup']?.({ ...params, logger: logger.fork(markdown.name) })

                const project = readProject(params.config)
                const resolved = resolveConfig(config, project, projectFonts(params.config.fonts))
                assertSeparateBases(resolved)

                const stylesheets = resolveStylesheets(config, project)
                const ogImageRenderer = resolveOgImageRenderer(config, project)
                const inShell = Boolean(resolved.docs?.pages || resolved.blog?.pages)
                const astroConfig = updateConfig({
                    // Two pages at one address stop the build: Astro would keep one and say so in the log.
                    prerenderConflictBehavior: 'error',
                    vite: { plugins: [siteVirtualPlugin(resolved, stylesheets, ogImageRenderer)] },
                    // Astro copies every family it is given into the build, used or not.
                    fonts: inShell ? shellFonts(params.config.fonts) : [],
                })
                if (stylesheets.theme) {
                    // As JAAMD's own styles: on every page, the project's included.
                    injectScript('page-ssr', `import ${JSON.stringify(THEME_CSS_ID)};`)
                }

                const roots = linkRoots(resolved, project.root, astroConfig.base)
                installLinkPlugin(astroConfig.markdown.processor, roots)
                for (const [pattern, file] of siteRoutes(resolved, astroConfig, params.command)) {
                    injectRoute({ pattern, entrypoint: entrypointOf(file), prerender: true })
                }

                if (!project.hasSite) {
                    warnWithoutSite(config, logger)
                } else if (hasIntegration(astroConfig.integrations, '@astrojs/sitemap')) {
                    logger.info('@astrojs/sitemap is in the project: the site adds no sitemap of its own.')
                } else {
                    updateConfig({ integrations: [sitemap()] })
                }
            },
            'astro:build:done': ({ assets, dir }) => {
                assertFreeAliases(assets, dir)
            },
        },
    }
}
