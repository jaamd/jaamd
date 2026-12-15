import type { JaadUserConfig } from './config.ts'
import type { SiteIntegration } from '@jaamd/site/integration.ts'
import type { AstroIntegration } from 'astro'
import { fileURLToPath } from 'node:url'
import { siteCoordinator, siteMember } from '@jaamd/site/integration.ts'
import { pageUrlsEndWithSlash } from '@jaamd/site/urls.ts'
import { serialisedModule } from '@jaamd/site/virtual.ts'
import { resolveConfig } from './config.ts'
import { setupDocs, type DocsSetup } from './docs/integration.ts'

/** Until setup knows the docs, a dev server has nothing to watch. */
const watchNothing: DocsSetup['watchRedirects'] = () => {}

/** The docs, on the site `site` sets up, resolved against the project Astro loaded. */
export function createJaadIntegration(options: JaadUserConfig, site: SiteIntegration): AstroIntegration {
    let watchRedirects = watchNothing

    return {
        name: 'jaad',
        hooks: {
            'astro:config:setup': (params) => {
                const { config: astroConfig, updateConfig, logger } = params
                const paths = {
                    root: fileURLToPath(astroConfig.root),
                    publicDir: fileURLToPath(astroConfig.publicDir),
                    srcDir: fileURLToPath(astroConfig.srcDir),
                }

                const resolved = resolveConfig(options, paths)
                const config = {
                    ...resolved,
                    docs: { ...resolved.docs, trailingSlash: pageUrlsEndWithSlash(astroConfig) },
                }
                const hasSite = Boolean(astroConfig.site)
                if (!hasSite && config.docs.llms) {
                    logger.warn(
                        'site is not set, so llms.txt and the Markdown of each page link with relative URLs, ' +
                            'which an agent reading them elsewhere cannot follow. Set site to the public URL.',
                    )
                }

                updateConfig({
                    vite: {
                        plugins: [
                            serialisedModule('jaad:config', 'virtual:jaad/config', () => {
                                return config
                            }),
                        ],
                    },
                })

                const member = siteMember(site)
                const coordinator = siteCoordinator(site)
                const docs = setupDocs(params, config, {
                    rootLlms: coordinator.servesRootLlms(member),
                    reserved: coordinator.reservedInside(member),
                })
                watchRedirects = docs.watchRedirects

                coordinator.register(member, { locales: config.locales, routes: docs.routes })
            },

            'astro:server:setup': ({ server }) => {
                watchRedirects(server)
            },
        },
    }
}
