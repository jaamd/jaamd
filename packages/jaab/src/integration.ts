import type { JaabResolvedConfig, JaabUserConfig } from './config.ts'
import type { PostFile } from './model/posts.ts'
import type { SiteFeed } from '@jaamd/site/config.ts'
import type { SiteIntegration } from '@jaamd/site/integration.ts'
import type { ReservedPath } from '@jaamd/site/members.ts'
import type { AstroIntegration } from 'astro'
import { existsSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siteCoordinator, siteMember } from '@jaamd/site/integration.ts'
import { installLinkPlugin } from '@jaamd/site/link-plugins.ts'
import { localisedPath, prefixedLocales } from '@jaamd/site/locales.ts'
import { pathsInside } from '@jaamd/site/members.ts'
import { setupRedirects } from '@jaamd/site/redirects.ts'
import { normaliseBasePath, pageUrlsEndWithSlash } from '@jaamd/site/urls.ts'
import { serialisedModule } from '@jaamd/site/virtual.ts'
import { resolveConfig } from './config.ts'
import { resolvePostLink, type PostLinkContext } from './links.ts'
import { readPostFiles } from './model/frontmatter.ts'
import { aliasSlugs, postErrors, type PostLocales } from './model/posts.ts'
import { blogFileHref, blogPageHref, type BlogUrlOptions } from './urls.ts'

type ServerParams = Parameters<NonNullable<AstroIntegration['hooks']['astro:server:setup']>>[0]
type SetupParams = Parameters<NonNullable<AstroIntegration['hooks']['astro:config:setup']>>[0]

const routeEntrypoint = (file: string) => {
    return fileURLToPath(new URL(`./routes/${file}`, import.meta.url))
}

const LAYOUT_ID = 'virtual:jaab/layout'
const RESOLVED_LAYOUT_ID = `\0${LAYOUT_ID}`
const DEFAULT_LAYOUT = fileURLToPath(new URL('./layouts/Default.astro', import.meta.url))
const MARKDOWN_STYLES = fileURLToPath(new URL('./layouts/markdown-styles.ts', import.meta.url))

/** `virtual:jaab/layout`: the component every page of the blog renders in. The
 *  Markdown's stylesheets come before a project's layout, whose rules win over them. */
function layoutModule(file: string) {
    const isProjectLayout = file !== DEFAULT_LAYOUT
    const lines = [
        ...(isProjectLayout ? [`import ${JSON.stringify(MARKDOWN_STYLES)};`] : []),
        `export { default } from ${JSON.stringify(file)};`,
    ]

    return {
        name: 'jaab:layout',
        resolveId: (source: string) => {
            return source === LAYOUT_ID ? RESOLVED_LAYOUT_ID : null
        },
        load: (id: string) => {
            return id === RESOLVED_LAYOUT_ID ? lines.join('\n') : null
        },
    }
}

/** A `layout` that names no file stops the build, saying what to create. */
function assertLayout(options: JaabUserConfig, file: string | null): void {
    if (file !== null && !existsSync(file)) {
        throw new Error(
            `jaab: layout is "${options.layout}", which does not exist\n` +
                "  Create it, or leave layout out for the blog's own.",
        )
    }
}

interface RouteOptions {
    llms: boolean
    rootLlms: boolean
    feed: boolean
    /** True when a language other than the default has posts below its code:
     *  its index and files need routes of their own. */
    prefixed: boolean
    /** Each page's social card, for a site with an `ogImageRenderer`. */
    ogImages?: boolean | undefined
}

/** The routes of the prefixed languages, each below its code: the posts
 *  carry theirs in their slug, and need none. */
function localeRoutes(base: string, { llms, feed }: { llms: boolean; feed: boolean }): [string, string][] {
    const routes: [string, string][] = [
        [`${base}/[locale]`, 'index-locale.astro'],
        [`${base}/[locale]/page/[page]`, 'index-locale-page.astro'],
    ]

    if (feed) {
        routes.push([`${base}/[locale]/rss.xml`, 'rss-locale.xml.ts'])
    }
    if (llms) {
        routes.push([`${base}/[locale]/llms.txt`, 'llms-locale.txt.ts'])
        routes.push([`${base}/[locale]/llms-full.txt`, 'llms-full-locale.txt.ts'])
    }

    return routes
}

/** The routes of the blog, by pattern, and the file serving each. `rootLlms`
 *  false leaves the llms files out of a blog at the root, where the site
 *  serves its own; `feed` false leaves out `rss.xml`. */
export function getInjectedRoutes(base: string, options: RouteOptions): [string, string][] {
    const { llms, rootLlms, feed, prefixed, ogImages = false } = options
    const routes: [string, string][] = [
        [base, 'index.astro'],
        [`${base}/page/[page]`, 'index-page.astro'],
    ]

    if (feed) {
        routes.push([`${base}/rss.xml`, 'rss.xml.ts'])
    }
    if (llms && (base !== '' || rootLlms)) {
        routes.push([`${base}/llms.txt`, 'llms.txt.ts'])
        routes.push([`${base}/llms-full.txt`, 'llms-full.txt.ts'])
    }
    if (prefixed) {
        routes.push(...localeRoutes(base, { llms, feed }))
    }

    routes.push([`${base}/[...slug]`, 'post.astro'])
    if (llms) {
        routes.push([`${base}/[...slug].md`, 'post.md.ts'])
    }
    if (ogImages) {
        routes.push([`${base}/[...slug].png`, 'post.png.ts'])
    }

    return routes
}

/** Posts, or their aliases, inside the base of another package. `base` is
 *  the blog's, empty at the root; `defaultLocale`, the language whose posts
 *  have no prefix. */
export function findTrespasses(
    posts: PostFile[],
    reserved: ReservedPath[],
    base = '',
    defaultLocale?: string,
): string[] {
    return posts.flatMap((post) => {
        const paths = [post.slug, ...aliasSlugs(post.data)].map((path) => {
            return localisedPath(path, post.locale, defaultLocale)
        })
        return pathsInside(paths, reserved).map((trespass) => {
            return `${post.file} would be served at ${base}/${trespass.path}, which ${trespass.package} serves`
        })
    })
}

/** Each alias as one of Astro's `redirects`, below its post's language. The
 *  source goes without the deployment base, which Astro adds to it; the
 *  target, with it. */
export function aliasRedirects(posts: PostFile[], urls: BlogUrlOptions): Record<string, string> {
    return Object.fromEntries(
        posts.flatMap((post) => {
            const target = blogPageHref(post.slug, { ...urls, locale: post.locale })
            return aliasSlugs(post.data).map((alias) => {
                const source = blogPageHref(alias, {
                    base: urls.base,
                    locale: post.locale,
                    defaultLocale: urls.defaultLocale,
                })
                return [source, target]
            })
        }),
    )
}

/** The lines of a message, indented under its first. */
const indented = (lines: string[]): string => {
    return lines
        .map((line) => {
            return `  ${line}`
        })
        .join('\n')
}

/** Stops the build on what the posts get wrong, each line with its remedy. */
function assertPosts(posts: PostFile[], reserved: ReservedPath[], base: string, locales: PostLocales): void {
    const errors = postErrors(posts, base, locales)
    if (errors.length > 0) {
        throw new Error(`jaab: the posts need fixing\n${indented(errors)}`)
    }

    const trespasses = findTrespasses(posts, reserved, base, locales.defaultLocale)
    if (trespasses.length > 0) {
        throw new Error(
            `jaab: posts inside the pages of another package\n${indented(trespasses)}\n` +
                'Rename the file, or mount the blog elsewhere with routeBase.',
        )
    }
}

/** The blog's feeds, below the deployment base, which the site adds: one per
 *  language, each tagged with it, or the one of a blog in one language. */
function siteFeeds(config: JaabResolvedConfig): SiteFeed[] {
    const urls = { base: config.blog.base, defaultLocale: config.defaultLocale }
    if (config.locales.length === 0) {
        return [{ title: config.title, path: blogFileHref('rss.xml', urls) }]
    }

    return config.locales.map((locale) => {
        return {
            title: config.title,
            path: blogFileHref('rss.xml', { ...urls, locale: locale.code }),
            language: locale.tag,
        }
    })
}

/** Until setup knows the posts, a dev server has nothing to watch. */
const watchNothing = (_server: ServerParams['server']): void => {}

/** The blog, on the site `site` sets up, resolved against the project Astro loaded. */
export function createJaabIntegration(options: JaabUserConfig, site: SiteIntegration): AstroIntegration {
    let watchRedirects = watchNothing

    return {
        name: 'jaab',
        hooks: {
            'astro:config:setup': (params: SetupParams) => {
                const { config: astroConfig, updateConfig, injectRoute, logger } = params
                const root = fileURLToPath(astroConfig.root)

                const resolved = resolveConfig(options, {
                    root,
                    publicDir: fileURLToPath(astroConfig.publicDir),
                    srcDir: fileURLToPath(astroConfig.srcDir),
                })
                const hasSite = Boolean(astroConfig.site)
                if (!hasSite && resolved.blog.feed) {
                    logger.warn('site is not set, so the blog has no rss.xml: a feed needs absolute URLs. Set site.')
                }
                const config: JaabResolvedConfig = {
                    ...resolved,
                    blog: {
                        ...resolved.blog,
                        feed: hasSite ? resolved.blog.feed : null,
                        trailingSlash: pageUrlsEndWithSlash(astroConfig),
                    },
                }
                const feed = config.blog.feed !== null
                assertLayout(options, config.blog.layout)

                updateConfig({
                    vite: {
                        plugins: [
                            serialisedModule('jaab:config', 'virtual:jaab/config', () => {
                                return config
                            }),
                            layoutModule(config.blog.layout ?? DEFAULT_LAYOUT),
                        ],
                    },
                })

                const dir = resolve(root, config.blog.dir)
                const hasDir = existsSync(dir)
                if (!hasDir) {
                    logger.warn(
                        `${relative(root, dir)} does not exist, so the blog has no posts. Create it, or set blogDir.`,
                    )
                }

                const codes = config.locales.map((locale) => {
                    return locale.code
                })
                const postLocales: PostLocales = {
                    defaultLocale: config.defaultLocale,
                    prefixed: prefixedLocales(config.locales, config.defaultLocale),
                }
                const posts = hasDir ? readPostFiles(dir, root, codes) : []

                const linkContext: PostLinkContext = {
                    dir,
                    locales: codes,
                    urls: {
                        base: config.blog.base,
                        deploymentBase: normaliseBasePath(astroConfig.base),
                        defaultLocale: config.defaultLocale,
                        trailingSlash: config.blog.trailingSlash,
                    },
                }
                installLinkPlugin(astroConfig.markdown.processor, 'jaab-post-links', (href, from) => {
                    return resolvePostLink(href, from, linkContext)
                })

                const member = siteMember(site)
                const coordinator = siteCoordinator(site)
                assertPosts(posts, coordinator.reservedInside(member), config.blog.base, postLocales)

                const routes = getInjectedRoutes(config.blog.base, {
                    llms: config.blog.llms,
                    rootLlms: coordinator.servesRootLlms(member),
                    feed,
                    prefixed: postLocales.prefixed.length > 0,
                    ogImages: Boolean(config.ogImageRenderer),
                })
                for (const [pattern, entrypoint] of routes) {
                    injectRoute({ pattern, entrypoint: routeEntrypoint(entrypoint), prerender: true })
                }

                watchRedirects = setupRedirects(params, {
                    dirs: [dir],
                    read: () => {
                        return aliasRedirects(existsSync(dir) ? readPostFiles(dir, root, codes) : [], linkContext.urls)
                    },
                })

                coordinator.register(member, {
                    locales: config.locales,
                    routes: routes.map(([pattern]) => {
                        return pattern
                    }),
                    ...(feed ? { feeds: siteFeeds(config) } : {}),
                })
            },

            'astro:server:setup': ({ server }) => {
                watchRedirects(server)
            },
        },
    }
}
