/** What the integration and the Starlight plugin both set up. */

import type { AstroConfig, AstroIntegrationLogger } from 'astro'
import { fileURLToPath } from 'node:url'
import { registerPlugins, type PluginOptions, type RegisterOptions } from './processors.ts'

/** Absolute path of a file of this package: what Astro injects resolves from the
 *  project, where `@jaamd/astro` may be unreachable. */
export function own(relative: string): string {
    return fileURLToPath(new URL(relative, import.meta.url))
}

/** Adds JAAMD's plugins to the project's processor, and logs what happened. */
export function setupPlugins(
    processor: AstroConfig['markdown']['processor'],
    options: RegisterOptions,
    logger: AstroIntegrationLogger,
): void {
    const registration = registerPlugins(processor, options)

    if (!registration) {
        logger.warn(
            `markdown processor "${processor.name}" is neither Sätteri nor unified: JAAMD's plugins were not added. Pass them to your processor yourself.`,
        )
    } else if (registration.total > 0) {
        logger.info(
            `markdown processor: ${processor.name}, registered ${registration.added}/${registration.total} plugin(s)`,
        )
    }
}

const CLIENT = JSON.stringify(own('./client.ts'))

/**
 * The script of every page: enhances `selector`, again on every View Transitions
 * navigation, releasing the previous run. `astro:page-load` also fires on the
 * first load with <ClientRouter />, and every navigation brings a new <body>:
 * one run per body.
 */
export function pageScript(selector: string, { features, labels }: PluginOptions): string {
    return [
        `import { enhance } from ${CLIENT};`,
        `let dispose;`,
        `let enhanced;`,
        `const run = () => {`,
        `  if (enhanced === document.body) {`,
        `    return;`,
        `  }`,
        `  enhanced = document.body;`,
        `  dispose?.();`,
        `  dispose = enhance(${JSON.stringify(selector)}, ${JSON.stringify({ features, labels })});`,
        `};`,
        `run();`,
        `document.addEventListener("astro:page-load", run);`,
    ].join('\n')
}
