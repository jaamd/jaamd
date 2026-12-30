import type { SiteResolvedConfig } from '../config.ts'
import type { BlogResolvedConfig } from '../content/blog/config.ts'
import type { DocsResolvedConfig } from '../content/docs/config.ts'
import type { AstroConfig } from 'astro'
import { globSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** A route Astro injects: its pattern, and the file serving it, relative to `src`. */
export type Route = [pattern: string, file: string]

interface RouteOptions {
    /** Whether each page has a social card. */
    cards: boolean
    /** How the file of an alias ends. An endpoint, which no sitemap lists,
     *  serves it, and is written under its whole name. */
    aliasFile: string
}

/** The pages are the shell's; every other file comes from the content alone. */
function docsRoutes({ base, pages, llms }: DocsResolvedConfig, { cards, aliasFile }: RouteOptions): Route[] {
    const routes: Route[] = [
        [`${base}/[...alias]${aliasFile}`, 'content/docs/routes/alias.ts'],
        [`${base}/[...locale]/search-index.json`, 'content/docs/routes/search-index.json.ts'],
        // Whatever `llms` says: the copy button of the pages fetches it.
        [`${base}/[...slug].md`, 'content/docs/routes/page.md.ts'],
    ]
    if (pages) {
        routes.push([`${base}/[...slug]`, 'shell/docs/routes/page.astro'])
    }
    if (cards) {
        routes.push([`${base}/[...slug].png`, 'content/docs/routes/page.png.ts'])
    }
    if (llms) {
        routes.push(
            [`${base}/[...locale]/llms.txt`, 'content/docs/routes/llms.txt.ts'],
            [`${base}/[...locale]/llms-full.txt`, 'content/docs/routes/llms-full.txt.ts'],
        )
    }
    return routes
}

function blogRoutes({ base, pages, llms, feed }: BlogResolvedConfig, { cards, aliasFile }: RouteOptions): Route[] {
    const routes: Route[] = [[`${base}/[...alias]${aliasFile}`, 'content/blog/routes/alias.ts']]
    if (pages) {
        routes.push(
            [`${base}/[...index]`, 'shell/blog/routes/index.astro'],
            [`${base}/[...slug]`, 'shell/blog/routes/post.astro'],
        )
    }
    if (feed) {
        routes.push([`${base}/[...locale]/rss.xml`, 'content/blog/routes/rss.xml.ts'])
    }
    if (cards) {
        routes.push([`${base}/[...slug].png`, 'content/blog/routes/post.png.ts'])
    }
    if (llms) {
        routes.push(
            [`${base}/[...slug].md`, 'content/blog/routes/post.md.ts'],
            [`${base}/[...locale]/llms.txt`, 'content/blog/routes/llms.txt.ts'],
            [`${base}/[...locale]/llms-full.txt`, 'content/blog/routes/llms-full.txt.ts'],
        )
    }
    return routes
}

/** Whether the project serves a file itself: from `public/`, or as a route. */
function projectServes(file: string, route: string, { srcDir, publicDir }: AstroConfig): boolean {
    const found = [...globSync(file, { cwd: publicDir }), ...globSync(`pages/${route}`, { cwd: srcDir })]
    return found.length > 0
}

/** The files at the site's root, unless the project has its own: one llms file
 *  of the project's stands for both. */
function rootRoutes({ docs, blog }: SiteResolvedConfig, astroConfig: AstroConfig): Route[] {
    const routes: Route[] = []

    const hasLlms = projectServes('{llms,llms-full}.txt', '{llms,llms-full}.txt.{js,ts}', astroConfig)
    if ((docs?.llms || blog?.llms) && !hasLlms) {
        routes.push(['/llms.txt', 'content/routes/llms.txt.ts'], ['/llms-full.txt', 'content/routes/llms-full.txt.ts'])
    }

    const hasNotFound = projectServes('404.html', '404.{astro,md,mdx,html,js,ts}', astroConfig)
    if ((docs?.pages || blog?.pages) && !hasNotFound) {
        routes.push(['/404', 'shell/routes/404.astro'])
    }

    return routes
}

/** Every route of the site, by pattern, and the file serving each. */
export function siteRoutes(config: SiteResolvedConfig, astroConfig: AstroConfig, command: string): Route[] {
    const pageFile = astroConfig.build.format === 'directory' ? '/index.html' : '.html'
    const options = { cards: Boolean(config.ogImageRenderer), aliasFile: command === 'dev' ? '' : pageFile }

    const routes: Route[] = []
    if (config.docs) {
        routes.push(...docsRoutes(config.docs, options))
    }
    if (config.blog) {
        routes.push(...blogRoutes(config.blog, options))
    }
    return [...routes, ...rootRoutes(config, astroConfig)]
}

/** Stops a build that wrote a page and a redirect to one file, where the last
 *  replaces the other: Astro compares the addresses of pages alone. */
export function assertFreeAliases(assets: Map<string, URL[]>, outDir: URL): void {
    const redirects = new Set<string>()
    const pages = new Set<string>()
    for (const [pattern, files] of assets) {
        const written = pattern.includes('[...alias]') ? redirects : pages
        for (const file of files) {
            written.add(file.href)
        }
    }

    const taken = [...redirects].find((href) => {
        return pages.has(href)
    })
    if (taken) {
        const file = decodeURI(taken.slice(outDir.href.length))
        throw new Error(
            `jaamd: ${file} is a page, and the old address of another. ` +
                'Remove that alias or, when the other page opens the docs, rename its file.',
        )
    }
}

/** The absolute path of a file relative to `src`. */
export function entrypointOf(file: string): string {
    return fileURLToPath(new URL(`../${file}`, import.meta.url))
}
