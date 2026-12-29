import type { RedirectSource } from '../content/redirects.ts'
import type { AstroIntegration, IntegrationResolvedRoute } from 'astro'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export type SetupParams = Parameters<NonNullable<AstroIntegration['hooks']['astro:config:setup']>>[0]

/** What `site()` publishes: the docs, the blog, or both. */
export type PartName = 'docs' | 'blog'

/** A part as the errors name it. */
export const PART_LABELS: Record<PartName, string> = { docs: 'the docs', blog: 'the blog' }

/** What setting up a part takes from the rest of the site. */
export interface PartContext {
    /** Whether `/llms.txt` and `/llms-full.txt` are this part's to serve. */
    rootLlms: boolean
    /** The other part's base when it sits inside this one's, relative to it:
     *  no page of this part may be there. */
    reserved: string | null
}

/** What a part leaves to the site once it is set up. */
export interface PartSetup {
    /** Patterns of its routes that a page of the project must not take. */
    routes: string[]
    redirects: RedirectSource
}

/** `base` relative to `outer`, when it is a directory inside it. */
export function baseInside(base: string, outer: string): string | null {
    const prefix = `${outer}/`
    return base.startsWith(prefix) ? base.slice(prefix.length) : null
}

/** The first of `paths` that is `reserved`, or below it. */
export function pathInside(paths: string[], reserved: string): string | undefined {
    return paths.find((path) => {
        return path === reserved || path.startsWith(`${reserved}/`)
    })
}

/** A file under `src/pages`, or `public` when given, that answers at `path`. */
export function projectFileAt(path: string, extensions: string[], srcDir: URL, publicDir?: URL): string | null {
    const candidates = [
        ...extensions.map((extension) => {
            return new URL(`pages/${path}.${extension}`, srcDir)
        }),
        ...(publicDir ? [new URL(path, publicDir)] : []),
    ]
    const found = candidates.find((candidate) => {
        return existsSync(candidate)
    })
    return found ? fileURLToPath(found) : null
}

const withoutTrailingSlash = (pattern: string): string => {
    return pattern === '' ? '/' : pattern.replace(/(.)\/$/, '$1')
}

type Route = Pick<IntegrationResolvedRoute, 'pattern' | 'origin' | 'entrypoint'>

/** Pages of the project on a route the site serves: the project's would win in
 *  silence. `claimed` are the routes of each part. */
export function projectClashes(routes: Route[], claimed: Partial<Record<PartName, string[]>>): string[] {
    const owners = new Map(
        Object.entries(claimed).flatMap(([part, patterns]) => {
            return patterns.map((pattern): [string, PartName] => {
                return [withoutTrailingSlash(pattern), part as PartName]
            })
        }),
    )

    return routes.flatMap((route) => {
        const owner = owners.get(withoutTrailingSlash(route.pattern))
        if (route.origin !== 'project' || !owner) {
            return []
        }
        return [`${route.entrypoint} takes ${route.pattern}, a page of ${PART_LABELS[owner]}`]
    })
}

/** Whether the project has a page at `base` or below it. */
export function hasProjectPage(routes: (Route & Pick<IntegrationResolvedRoute, 'type'>)[], base: string): boolean {
    return routes.some((route) => {
        const pattern = withoutTrailingSlash(route.pattern)
        const below = pattern === (base || '/') || pattern.startsWith(`${base}/`)
        return route.origin === 'project' && route.type === 'page' && below
    })
}
