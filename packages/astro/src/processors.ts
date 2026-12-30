import type { CommonOptions } from '@jaamd/core/client'
import type { SatteriOptions } from '@jaamd/core/satteri'
import type { UnifiedOptions } from '@jaamd/core/unified'
import type { AstroConfig, RehypePlugins, RemarkPlugins } from 'astro'
import { satteriPlugins as coreSatteriPlugins } from '@jaamd/core/satteri'
import { unifiedPlugins as coreUnifiedPlugins } from '@jaamd/core/unified'
import manifest from '../package.json' with { type: 'json' }
import { satteriHeadingIdsPlugin } from './astro-satteri.ts'

/** Astro's heading id plugin for unified, as a module URL: `@astrojs/markdown-remark`,
 *  an optional peer, imports it only when unified runs. */
const REHYPE_HEADING_IDS = new URL('./rehype-heading-ids.js', import.meta.url).href as unknown as NonNullable<
    UnifiedOptions['headingIds']
>

/** JAAMD's plugins for Astro's `unified()`, Astro's heading ids included. */
export function unifiedPlugins(options: Omit<UnifiedOptions, 'headingIds' | 'wrapImages'> = {}): {
    remarkPlugins: RemarkPlugins
    rehypePlugins: RehypePlugins
} {
    const preset = coreUnifiedPlugins({ ...options, headingIds: REHYPE_HEADING_IDS })
    // unified's `[plugin, ...options]` is Astro's `[plugin, options]`.
    return preset as { remarkPlugins: RemarkPlugins; rehypePlugins: RehypePlugins }
}

/** JAAMD's plugins for Astro's `satteri()`, Astro's heading ids included. */
export function satteriPlugins(
    options: Omit<SatteriOptions, 'headingIds'> = {},
): ReturnType<typeof coreSatteriPlugins> {
    return coreSatteriPlugins({ ...options, headingIds: satteriHeadingIdsPlugin() })
}

type Processor = AstroConfig['markdown']['processor']

interface SatteriProcessorOptions {
    features?: Record<string, unknown>
    mdastPlugins: NonNullable<SatteriOptions['mdastPlugins']>
    hastPlugins: unknown[]
}

interface UnifiedProcessorOptions {
    remarkPlugins: NonNullable<UnifiedOptions['remarkPlugins']>
    rehypePlugins: unknown[]
}

export interface RegisterOptions extends CommonOptions {
    directiveFallback?: boolean | undefined
}

/** What tells a plugin from the others: on Sätteri its name, since every call
 *  makes a new object, on unified the function itself. */
function identity(entry: unknown): unknown {
    const plugin: unknown = Array.isArray(entry) ? entry[0] : entry
    const isDefinition = typeof plugin === 'object' && plugin !== null && 'name' in plugin
    return isDefinition ? plugin.name : plugin
}

/**
 * Leaves out of `plugins` those of JAAMD the project has registered itself:
 * again, they would run twice on Sätteri and lose their options on unified.
 */
function withoutRepeated<T>(plugins: readonly T[], registered: readonly unknown[]): T[] {
    const known = new Set(registered.flat(Infinity).map(identity))

    return plugins.filter((plugin) => {
        return registered.includes(plugin) || !known.has(identity(plugin))
    })
}

function registerSatteri(processor: SatteriProcessorOptions, options: RegisterOptions): void {
    const { mdastPlugins, hastPlugins } = processor
    const preset = satteriPlugins({ ...options, mdastPlugins })

    processor.mdastPlugins = withoutRepeated(preset.mdastPlugins, mdastPlugins)
    processor.hastPlugins = withoutRepeated([...hastPlugins, ...preset.hastPlugins], hastPlugins)
    if (preset.features.directive) {
        processor.features = { ...processor.features, directive: true }
    }
}

function registerUnified(processor: UnifiedProcessorOptions, options: RegisterOptions): void {
    const { remarkPlugins, rehypePlugins } = processor
    const preset = unifiedPlugins({ ...options, remarkPlugins })

    processor.remarkPlugins = withoutRepeated(preset.remarkPlugins, remarkPlugins) as typeof remarkPlugins
    processor.rehypePlugins = withoutRepeated([...rehypePlugins, ...preset.rehypePlugins], rehypePlugins)
}

/**
 * Adds JAAMD's plugins to Astro's processor, in place: the blocks ahead of the
 * project's plugins, the rest after them. False for a processor other than
 * Sätteri and unified.
 */
export function registerPlugins(processor: Processor, options: RegisterOptions = {}): boolean {
    if (processor.name === 'satteri') {
        registerSatteri(processor.options as unknown as SatteriProcessorOptions, options)
    } else if (processor.name === 'unified') {
        registerUnified(processor.options as unknown as UnifiedProcessorOptions, options)
    } else {
        return false
    }

    // Astro keeps the HTML of a content entry until its file or the config
    // changes, and a plugin hides its options: what the HTML depends on goes here.
    Object.assign(processor.options, { jaamd: { version: manifest.version, ...options } })
    return true
}
