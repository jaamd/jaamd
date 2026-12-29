import type { SiteResolvedConfig } from '../config.ts'
import type { DocsResolvedConfig, DocsRoot } from '../content/docs/config.ts'
import type { DocLinkContext } from '../content/docs/links.ts'
import type { DocsPage } from '../content/docs/model/tree.ts'
import type { PartContext, PartSetup, SetupParams } from './parts.ts'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isHidden } from '../content/disk.mjs'
import { docsRoots } from '../content/docs/config.ts'
import { resolveDocLink } from '../content/docs/links.ts'
import { readOrder } from '../content/docs/model/frontmatter.ts'
import { getDocCollectionId } from '../content/docs/model/ids.ts'
import { buildDocsTree, type DocsSource } from '../content/docs/model/tree.ts'
import { docsPageHref, type DocsUrlOptions } from '../content/docs/urls.ts'
import { installLinkPlugin } from '../content/link-plugins.ts'
import { prefixedLocales, splitLocale } from '../content/locales.ts'
import { normaliseBasePath } from '../content/urls.ts'
import { pathInside, projectFileAt } from './parts.ts'

/** A named url that redirects to its page's canonical one. */
export interface DocsAlias {
    locale?: string | undefined
    slug: string
    canonical: string
}

const PAGE_EXTENSIONS = ['astro', 'md', 'mdx', 'html', 'js', 'ts']

const isPage = (file: string) => {
    return file.endsWith('.astro')
}

/** The pages are the shell's; every other file comes from the content alone. */
const routeEntrypoint = (file: string) => {
    const layer = isPage(file) ? 'shell' : 'content'
    return fileURLToPath(new URL(`../${layer}/docs/routes/${file}`, import.meta.url))
}

/** A page read from disk, with the file it was read from. */
interface DiskSource extends DocsSource {
    file: string
}

/** The pages of every locale. The content collection is not available this
 *  early, so they are read from disk. */
function readDocsTrees(
    roots: DocsRoot[],
    locales: string[],
): { locale: string | undefined; pages: DocsPage<DiskSource>[] }[] {
    const sources: DiskSource[] = []

    const visit = (root: DocsRoot, current: string) => {
        for (const entry of readdirSync(current, { withFileTypes: true }).toSorted((a, b) => {
            return a.name.localeCompare(b.name)
        })) {
            if (isHidden(entry.name)) {
                continue
            }

            const file = join(current, entry.name)
            if (entry.isDirectory()) {
                visit(root, file)
            } else if (entry.isFile() && entry.name.endsWith('.md')) {
                const order = readOrder(readFileSync(file, 'utf8'))
                const { locale, path } = splitLocale(getDocCollectionId(relative(root.dir, file)), locales)
                sources.push({
                    file,
                    id: path,
                    path,
                    locale,
                    section: root.section,
                    data: order === undefined ? {} : { order },
                })
            }
        }
    }
    for (const root of roots) {
        if (existsSync(root.dir)) {
            visit(root, root.dir)
        }
    }

    const sections = roots.flatMap((root) => {
        return root.section ?? []
    })
    return (locales.length > 0 ? locales : [undefined]).map((locale) => {
        // The slugs are all that is read: the urls need no mount.
        const tree = buildDocsTree(
            sources.filter((source) => {
                return source.locale === locale
            }),
            { sections, urls: { docsBase: '' } },
        )
        return { locale, pages: tree.pages }
    })
}

/** The aliases of every locale. */
export function findAliases(roots: DocsRoot[], locales: string[] = []): DocsAlias[] {
    return readDocsTrees(roots, locales).flatMap(({ locale, pages }) => {
        return pages.flatMap((page) => {
            return page.aliases.map((slug) => {
                return { locale, slug, canonical: page.canonical }
            })
        })
    })
}

/** A page served inside the blog. */
export interface DocsTrespass {
    file: string
    /** Below the docs mount. */
    path: string
}

/** The pages whose url, or one of its aliases, falls inside `reserved`, the
 *  blog's base. `defaultLocale` is the one served without a prefix. */
export function findTrespasses(
    roots: DocsRoot[],
    locales: string[],
    defaultLocale: string,
    reserved: string | null,
): DocsTrespass[] {
    if (reserved === null) {
        return []
    }

    return readDocsTrees(roots, locales).flatMap(({ locale, pages }) => {
        const prefix = locale && locale !== defaultLocale ? `${locale}/` : ''

        return pages.flatMap((page) => {
            const paths = [page.canonical, ...page.aliases].map((slug) => {
                return `${prefix}${slug}`.replace(/\/$/, '')
            })

            const path = pathInside(paths, reserved)
            return path === undefined ? [] : [{ file: page.source.file, path }]
        })
    })
}

export interface DocsRouteOptions {
    /** False leaves out the ready-made pages, for a project with its own. */
    pages?: boolean
    /** The other languages, each served below its code. */
    locales?: string[]
    llms?: boolean
    /** False leaves the default-language llms files out of a docs mount at
     *  the root, where the site serves its own. */
    rootLlms?: boolean
    /** Each page's social card, for a site with an `ogImageRenderer`. */
    ogImages?: boolean
}

/** The routes of the docs, by pattern, and the file serving each. */
export function getInjectedRoutes(docsBase: string, options: DocsRouteOptions = {}): [string, string][] {
    const { pages = true, locales = [], llms = true, rootLlms = true, ogImages = false } = options
    const routes: [string, string][] = [
        [docsBase, 'docs-index.astro'],
        [`${docsBase}/search-index.json`, 'search-index.json.ts'],
    ]

    if (llms && (docsBase !== '' || rootLlms)) {
        routes.push([`${docsBase}/llms.txt`, 'llms.txt.ts'])
        routes.push([`${docsBase}/llms-full.txt`, 'llms-full.txt.ts'])
    }

    // `[...slug]` already absorbs "it/guide" and "it". Only the fixed
    // endpoints need a route of their own, and `[locale]` hands them the code.
    if (locales.length > 0) {
        routes.push([`${docsBase}/[locale]/search-index.json`, 'search-index-locale.json.ts'])
        if (llms) {
            routes.push([`${docsBase}/[locale]/llms.txt`, 'llms-locale.txt.ts'])
            routes.push([`${docsBase}/[locale]/llms-full.txt`, 'llms-full-locale.txt.ts'])
        }
    }

    routes.push([`${docsBase}/[...slug]`, 'docs-slug.astro'])
    routes.push([`${docsBase}/[...slug].md`, 'docs-slug.md.ts'])
    if (ogImages) {
        routes.push([`${docsBase}/[...slug].png`, 'docs-slug.png.ts'])
    }

    return routes.filter(([, file]) => {
        return pages || !isPage(file)
    })
}

/** Stops the build on a page inside the blog, which would take its address. */
function assertNoTrespass(trespasses: DocsTrespass[], docsBase: string, root: string): void {
    if (trespasses.length === 0) {
        return
    }

    const lines = trespasses.map((trespass) => {
        return `  ${relative(root, trespass.file)} would be served at ${docsBase}/${trespass.path}`
    })
    throw new Error(
        `jaamd: docs pages inside the blog\n${lines.join('\n')}\n` +
            'Rename the file or its directory, or mount the docs elsewhere with docs.routeBase.',
    )
}

/** The routes, the links between Markdown files and the redirects of the docs. */
export function setupDocs(
    { config: astroConfig, injectRoute, logger }: SetupParams,
    config: SiteResolvedConfig,
    docs: DocsResolvedConfig,
    { rootLlms, reserved }: PartContext,
): PartSetup {
    const root = fileURLToPath(astroConfig.root)
    const roots = docsRoots(docs, root)
    const locales = docs.locales.map((locale) => {
        return locale.code
    })

    const missing = roots.filter(({ dir }) => {
        return !existsSync(dir)
    })
    for (const { dir } of missing) {
        logger.warn(
            `${relative(root, dir)} does not exist, so it adds no pages. ` +
                'Create it, or point docs.dir or the section at your markdown.',
        )
    }

    assertNoTrespass(findTrespasses(roots, locales, docs.defaultLocale, reserved), docs.base, root)

    const routes = getInjectedRoutes(docs.base, {
        pages: docs.pages,
        locales: prefixedLocales(docs.locales, docs.defaultLocale),
        llms: docs.llms,
        rootLlms,
        ogImages: Boolean(config.ogImageRenderer),
    })
    for (const [pattern, file] of routes) {
        injectRoute({ pattern, entrypoint: routeEntrypoint(file), prerender: true })
    }

    const links: DocLinkContext = {
        roots,
        locales,
        urls: (locale?: string): DocsUrlOptions => {
            return {
                docsBase: docs.base,
                deploymentBase: normaliseBasePath(astroConfig.base),
                locale,
                defaultLocale: docs.defaultLocale,
                trailingSlash: docs.trailingSlash,
            }
        },
    }
    installLinkPlugin(astroConfig.markdown.processor, 'jaamd-doc-links', (href, from) => {
        return resolveDocLink(href, from, links)
    })

    if (docs.pages && docs.base === '') {
        const ownIndex = projectFileAt('index', PAGE_EXTENSIONS, astroConfig.srcDir)
        if (ownIndex) {
            logger.warn(
                `${relative(root, ownIndex)} owns the site root while the docs are mounted there. ` +
                    'Set docs.routeBase to "/docs" to keep a landing page and mount the docs below it.',
            )
        }
    }

    return {
        // The docs index is left out: a landing page of the project's own may
        // take it, with the warning above.
        routes: routes.flatMap(([pattern, file]) => {
            return file === 'docs-index.astro' ? [] : [pattern]
        }),
        // The other names of a page, such as the opening page's own slug.
        redirects: {
            dirs: roots.map((docsRoot) => {
                return docsRoot.dir
            }),
            read: () => {
                return aliasRedirects(findAliases(roots, locales), links.urls)
            },
        },
    }
}

/** Each alias as one of Astro's `redirects`: the source without the
 *  deployment base, which Astro adds to it, and the target with it. */
export function aliasRedirects(
    aliases: DocsAlias[],
    urls: (locale?: string) => DocsUrlOptions,
): Record<string, string> {
    return Object.fromEntries(
        aliases.map((alias) => {
            const pageUrls = urls(alias.locale)
            const source = docsPageHref(alias.slug, { ...pageUrls, deploymentBase: '', trailingSlash: false })
            return [source, docsPageHref(alias.canonical, pageUrls)]
        }),
    )
}
