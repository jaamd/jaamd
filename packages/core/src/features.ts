import type { Labels } from './markup.ts'

/** What JAAMD adds to Markdown, each of which can be turned off. */
const FEATURES = [
    'alerts',
    'asides',
    'codeTabs',
    'toc',
    'spoilers',
    'directives',
    'tables',
    'headingLinks',
    'copyButtons',
    'lightbox',
] as const

export type Feature = (typeof FEATURES)[number]

/** Unset is on. */
export type Features = Partial<Record<Feature, boolean>>

/** What the plugins and the client script both take. */
export interface CommonOptions {
    /** Features to turn off. All on by default. */
    features?: Features | undefined
    /** Text JAAMD writes into the page. English by default. */
    labels?: Partial<Labels> | undefined
}

type ResolvedFeatures = Record<Feature, boolean>

/** Every feature, with `directives` forced on while a block written in it is.
 *  Unset, `asides` follow `directives`: a project that turns the syntax off says nothing of them. */
export function resolveFeatures(features: Features = {}): ResolvedFeatures {
    const resolved = Object.fromEntries(
        FEATURES.map((name) => {
            return [name, features[name] ?? true]
        }),
    ) as ResolvedFeatures
    const asides = features.asides ?? resolved.directives
    const { directives, codeTabs, toc, spoilers } = resolved

    return { ...resolved, asides, directives: directives || asides || codeTabs || toc || spoilers }
}
