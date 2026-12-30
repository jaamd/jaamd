import type { Labels } from './markup.ts'

/** What JAAMD adds to Markdown, each of which can be turned off. */
const FEATURES = [
    'alerts',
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

/** Every feature, with `directives` forced on while a block written in it is. */
export function resolveFeatures(features: Features = {}): ResolvedFeatures {
    const resolved = Object.fromEntries(
        FEATURES.map((name) => {
            return [name, features[name] ?? true]
        }),
    ) as ResolvedFeatures
    return { ...resolved, directives: resolved.directives || resolved.codeTabs || resolved.toc || resolved.spoilers }
}
