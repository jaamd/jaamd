import type { CommonOptions } from '@jaamd/core/client'
import type { ShikiTheme } from '@jaamd/core/themes'
import type { AstroIntegration } from 'astro'
import { DEFAULT_SELECTOR } from '@jaamd/core/client'
import { own, pageScript, setupPlugins } from './setup.ts'
import { withTheme } from './shiki.ts'

export interface JaamdOptions extends CommonOptions {
    /**
     * Elements the client script enhances. `<MarkdownContent>` renders
     * `.jaamd-content`; a wrapper of your own needs its selector here.
     * @default ".jaamd-content"
     */
    selector?: string

    /**
     * Shiki theme. `{ light, dark }` switches on a `.dark` class on `<html>`.
     * Unset, `markdown.shikiConfig` is left as configured, except that Astro's
     * own default theme becomes "github-light".
     */
    theme?: ShikiTheme
}

const STYLES = {
    variables: JSON.stringify(own('../dist/default.css')),
    shikiDual: JSON.stringify(own('../dist/shiki-dual.css')),
    markdown: JSON.stringify(own('../dist/styles.css')),
}

/** Registers JAAMD's plugins on Astro's Markdown processor and injects its styles and client script. */
export default function jaamd(options: JaamdOptions = {}): AstroIntegration {
    const { selector = DEFAULT_SELECTOR, theme, features, labels } = options

    return {
        name: '@jaamd/astro',
        hooks: {
            'astro:config:setup': ({ config, updateConfig, injectScript, logger }) => {
                const { shikiConfig, dual, ignored } = withTheme(config.markdown.shikiConfig, theme)

                if (ignored) {
                    logger.warn(ignored)
                }
                setupPlugins(config.markdown.processor, { features, labels }, logger)

                updateConfig({
                    markdown: { shikiConfig },
                })

                // "page-ssr": the stylesheets render as <link> tags in every page's <head>.
                const stylesheets = dual
                    ? [STYLES.variables, STYLES.shikiDual, STYLES.markdown]
                    : [STYLES.variables, STYLES.markdown]
                const imports = stylesheets.map((path) => {
                    return `import ${path};`
                })
                injectScript('page-ssr', imports.join('\n'))

                injectScript('page', pageScript(selector, { features, labels }))
            },
        },
    }
}
