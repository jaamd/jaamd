import type { PluginOptions } from './processors.ts'
import type { StarlightPlugin } from '@astrojs/starlight/types'
import type { Features, Labels } from '@jaamd/core/client'
import type { AstroIntegration } from 'astro'
import { own, pageScript, setupPlugins } from './setup.ts'

/** What JAAMD adds to Starlight. */
type StarlightFeature = 'alerts' | 'codeTabs' | 'toc' | 'spoilers' | 'lightbox'

export interface JaamdStarlightOptions {
    /** Features to turn off. All on by default. */
    features?: Pick<Features, StarlightFeature> | undefined
    /** Text JAAMD writes into the page. English by default. */
    labels?: Partial<Labels> | undefined
}

/** What Starlight already does: its anchors, its tables, and the copy buttons of Expressive Code. */
const LEFT_TO_STARLIGHT: Features = { headingLinks: false, tables: false, copyButtons: false }

/** Starlight's wrapper of the rendered Markdown. */
const SELECTOR = '.sl-markdown-content'

/** Registers the plugins and the client script, as `jaamd()` does. */
function blocksIntegration(options: PluginOptions): AstroIntegration {
    return {
        name: '@jaamd/astro/starlight',
        hooks: {
            'astro:config:setup': ({ config, injectScript, logger }) => {
                // Starlight restores unknown directives itself, after every plugin has had its turn.
                setupPlugins(config.markdown.processor, { ...options, directiveFallback: false }, logger)
                injectScript('page', pageScript(SELECTOR, options))
            },
        },
    }
}

/** Starlight plugin: JAAMD's blocks in the docs, with everything Starlight has of its own left to it. */
export default function jaamd(options: JaamdStarlightOptions = {}): StarlightPlugin {
    const { features, labels } = options

    return {
        name: '@jaamd/astro/starlight',
        hooks: {
            'config:setup': ({ config, astroConfig, updateConfig, addIntegration }) => {
                const ownIntegration = astroConfig.integrations.some((integration) => {
                    return integration.name === '@jaamd/astro'
                })
                if (ownIntegration) {
                    throw new Error(
                        "jaamd: the project adds jaamd() to its integrations, and JAAMD's Starlight plugin already sets it up.\n" +
                            '  Remove jaamd() from the integrations of astro.config.',
                    )
                }

                // Ahead of the site's stylesheets, which can then override it.
                updateConfig({ customCss: [own('../dist/starlight.css'), ...(config.customCss ?? [])] })
                addIntegration(blocksIntegration({ features: { ...features, ...LEFT_TO_STARLIGHT }, labels }))
            },
        },
    }
}
