import type { SiteResolvedConfig } from '../config.ts'
import type { BlogResolvedConfig } from '../content/blog/config.ts'
import type { PostFile } from '../content/blog/model/posts.ts'
import type { PartContext, PartSetup, SetupParams } from './parts.ts'
import { existsSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePostLink, type PostLinkContext } from '../content/blog/links.ts'
import { readPostFiles } from '../content/blog/model/frontmatter.ts'
import { aliasSlugs, postErrors, type PostLocales } from '../content/blog/model/posts.ts'
import { blogPageHref, type BlogUrlOptions } from '../content/blog/urls.ts'
import { installLinkPlugin } from '../content/link-plugins.ts'
import { localisedPath, prefixedLocales } from '../content/locales.ts'
import { normaliseBasePath } from '../content/urls.ts'
import { pathInside } from './parts.ts'

const isPage = (file: string) => {
    return file.endsWith('.astro')
}

/** The pages are the shell's; every other file comes from the content alone. */
const routeEntrypoint = (file: string) => {
    const layer = isPage(file) ? 'shell' : 'content'
    return fileURLToPath(new URL(`../${layer}/blog/routes/${file}`, import.meta.url))
}

interface RouteOptions {
    /** False leaves out the ready-made pages, for a project with its own. */
    pages?: boolean | undefined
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
    const routes: [string, string][] = []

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
    const { pages = true, llms, rootLlms, feed, prefixed, ogImages = false } = options
    const routes: [string, string][] = [
        [base, 'index.astro'],
        [`${base}/[...index]`, 'index-pages.astro'],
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

    return routes.filter(([, file]) => {
        return pages || !isPage(file)
    })
}

/** Posts, or their aliases, inside `reserved`, the docs' base. `base` is the
 *  blog's, empty at the root; `defaultLocale`, the language whose posts
 *  have no prefix. */
export function findTrespasses(
    posts: PostFile[],
    reserved: string | null,
    base = '',
    defaultLocale?: string,
): string[] {
    if (reserved === null) {
        return []
    }

    return posts.flatMap((post) => {
        const paths = [post.slug, ...aliasSlugs(post.data)].map((path) => {
            return localisedPath(path, post.locale, defaultLocale)
        })
        const path = pathInside(paths, reserved)
        return path === undefined ? [] : [`${post.file} would be served at ${base}/${path}`]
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
function assertPosts(posts: PostFile[], reserved: string | null, base: string, locales: PostLocales): void {
    const errors = postErrors(posts, base, locales)
    if (errors.length > 0) {
        throw new Error(`jaamd: the posts need fixing\n${indented(errors)}`)
    }

    const trespasses = findTrespasses(posts, reserved, base, locales.defaultLocale)
    if (trespasses.length > 0) {
        throw new Error(
            `jaamd: posts inside the docs\n${indented(trespasses)}\n` +
                'Rename the file, or mount the blog elsewhere with blog.routeBase.',
        )
    }
}

/** The routes, the links between Markdown files and the redirects of the blog. */
export function setupBlog(
    { config: astroConfig, injectRoute, logger }: SetupParams,
    config: SiteResolvedConfig,
    blog: BlogResolvedConfig,
    { rootLlms, reserved }: PartContext,
): PartSetup {
    const { root } = blog
    const dir = resolve(root, blog.dir)
    if (!existsSync(dir)) {
        logger.warn(`${relative(root, dir)} does not exist, so the blog has no posts. Create it, or set blog.dir.`)
    }

    const codes = blog.locales.map((locale) => {
        return locale.code
    })
    const readPosts = (): PostFile[] => {
        return existsSync(dir) ? readPostFiles(dir, root, codes) : []
    }

    const prefixed = prefixedLocales(blog.locales, blog.defaultLocale)
    assertPosts(readPosts(), reserved, blog.base, { defaultLocale: blog.defaultLocale, prefixed })

    const routes = getInjectedRoutes(blog.base, {
        pages: blog.pages,
        llms: blog.llms,
        rootLlms,
        feed: blog.feed !== null,
        prefixed: prefixed.length > 0,
        ogImages: Boolean(config.ogImageRenderer),
    })
    for (const [pattern, file] of routes) {
        injectRoute({ pattern, entrypoint: routeEntrypoint(file), prerender: true })
    }

    const links: PostLinkContext = {
        dir,
        locales: codes,
        urls: {
            base: blog.base,
            deploymentBase: normaliseBasePath(astroConfig.base),
            defaultLocale: blog.defaultLocale,
            trailingSlash: blog.trailingSlash,
        },
    }
    installLinkPlugin(astroConfig.markdown.processor, 'jaamd-post-links', (href, from) => {
        return resolvePostLink(href, from, links)
    })

    return {
        routes: routes.map(([pattern]) => {
            return pattern
        }),
        redirects: {
            dirs: [dir],
            read: () => {
                return aliasRedirects(readPosts(), links.urls)
            },
        },
    }
}
