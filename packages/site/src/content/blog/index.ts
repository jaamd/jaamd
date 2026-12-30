/// <reference path="../../env.d.ts" />

import type { LocaleAlternate } from '../locales.ts'
import type { Breadcrumb, PageMeta } from '../meta.ts'
import type { PageHeading } from '../rendered.ts'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { render } from 'astro:content'
import config from 'virtual:jaamd/site'
import { fill } from '../helpers.ts'
import { builtLocales, localeCode, localisedPath } from '../locales.ts'
import { pageAlternates } from '../pages.ts'
import { pageHeadings, renderedTitle } from '../rendered.ts'
import { documentTitle, languageMeta, pageImage, siteDescription, ui } from '../runtime.ts'
import { fileHref, pageHref } from '../urls.ts'
import { indexSlug, pageCount, pagePosts } from './model/posts.ts'
import { getAllPosts, getIntro, getPosts, type BlogPost } from './posts.ts'
import { BLOG, blogUrls } from './runtime.ts'

/** The blog's posts and pages as data, for pages of the project's own: the
 *  ready-made pages are written with the same functions. */

export { getPosts } from './posts.ts'
export type { BlogPost } from './posts.ts'
export type { Author } from '../authors.ts'
export type { LocaleAlternate } from '../locales.ts'
export type { PageMeta } from '../meta.ts'
export type { PageHeading } from '../rendered.ts'

/** What every page of the blog has. */
interface BlogPageBase {
    /** The page in each of the blog's languages, for a language switcher.
     *  Empty for a blog without language directories. */
    alternates: LocaleAlternate[]
    /** The blog's index, its first page. */
    indexHref: string
    /** `rss.xml`, when the blog writes one. */
    feedHref: string | null
    /** The props of `Meta.astro`; `meta.title` is the page's whole title. */
    meta: PageMeta
}

/** A page of the index. */
export interface BlogIndexPage extends BlogPageBase {
    /** The code of its language; the site's `lang` for a blog in one. */
    locale: string
    /** The posts on this page, newest first. */
    posts: BlogPost[]
    /** Counted from 1. */
    page: number
    pages: number
    newerHref: string | null
    olderHref: string | null
    /** The title of `blog/index.md`, else "Blog". */
    heading: string
    /** The Markdown of `blog/index.md`, on the first page only. */
    Content: AstroComponentFactory | null
    /** True when `Content` opens with `heading` itself. */
    ownHeading: boolean
}

/** A post's page. */
export interface BlogPostPage extends BlogPageBase {
    post: BlogPost
    /** The post's Markdown, rendered. */
    Content: AstroComponentFactory
    /** Its h2 and h3, for a table of contents. */
    headings: PageHeading[]
    /** True when `Content` opens with the post's title itself. */
    ownHeading: boolean
}

/** Where the index and the feed of `locale` are. */
function blogHrefs(locale: string): Pick<BlogPageBase, 'indexHref' | 'feedHref'> {
    const urls = blogUrls(locale)
    return {
        indexHref: pageHref('', urls),
        feedHref: BLOG.feed ? fileHref('rss.xml', urls) : null,
    }
}

/** The paths of every post, in every language, for a `[...slug].astro` below
 *  the blog's address: `export const getStaticPaths = postPaths`. */
export async function postPaths(): Promise<{ params: { slug: string }; props: { post: BlogPost } }[]> {
    const posts = await getAllPosts()
    return posts.map((post) => {
        return { params: { slug: post.path }, props: { post } }
    })
}

/** The paths of every page of the index, in every language, for a
 *  `[...index].astro` at the blog's address. */
export async function indexPagePaths(): Promise<
    { params: { index: string | undefined }; props: { page: number; locale: string } }[]
> {
    const paths = await Promise.all(
        builtLocales(BLOG).map(async (locale) => {
            const posts = await getPosts(locale)
            const pages = pageCount(posts.length, BLOG.perPage)

            return Array.from({ length: pages }, (_, at) => {
                const page = at + 1
                const index = localisedPath(indexSlug(page), locale, BLOG.defaultLocale)
                return { params: { index: index || undefined }, props: { page, locale } }
            })
        }),
    )
    return paths.flat()
}

/** A page of the index, counted from 1: the first in the default language when unset. */
export async function getBlogIndex({
    page = 1,
    locale: language = BLOG.defaultLocale,
}: { page?: number; locale?: string } = {}): Promise<BlogIndexPage> {
    const locale = localeCode(BLOG.locales, language)
    const urls = blogUrls(locale)
    const t = ui(locale)
    const posts = await getPosts(locale)
    const pages = pageCount(posts.length, BLOG.perPage)
    const isFirst = page === 1

    // `blog/index.md` introduces the first page; the others carry its title only.
    const intro = await getIntro(locale)
    const heading = intro.title ?? t('blog.label')
    const Content = intro.entry && isFirst ? (await render(intro.entry as never)).Content : null
    const ownHeading = Content !== null && renderedTitle(intro.entry?.rendered) !== null
    const laterTitle = `${heading} · ${fill(t('blog.page'), { page, pages })}`

    const alternates = BLOG.locales.map((other) => {
        return { locale: other, translated: true, href: pageHref('', blogUrls(other.code)) }
    })

    return {
        locale,
        posts: pagePosts(posts, page, BLOG.perPage),
        page,
        pages,
        newerHref: isFirst ? null : pageHref(indexSlug(page - 1), urls),
        olderHref: page < pages ? pageHref(indexSlug(page + 1), urls) : null,
        heading,
        Content,
        ownHeading,
        alternates,
        ...blogHrefs(locale),
        meta: {
            title: documentTitle(isFirst ? (intro.title ?? undefined) : laterTitle),
            description: siteDescription(intro.description),
            // A later page has no translation, while the switcher still leads to each index.
            ...languageMeta(locale, isFirst ? alternates : []),
            ...pageImage(undefined, 'index', urls),
        },
    }
}

/** From the site's home to `post`, for its structured data. */
function breadcrumbsOf(post: BlogPost): Breadcrumb[] {
    const home = import.meta.env.BASE_URL
    const index = pageHref('', blogUrls(post.locale))

    const crumbs: Breadcrumb[] = [{ label: config.title, href: home }]
    // At the site's root, the blog's index is the home itself.
    if (index !== home) {
        crumbs.push({ label: ui(post.locale)('blog.label'), href: index })
    }
    crumbs.push({ label: post.title, href: post.href })
    return crumbs
}

/** The page of `post`, one of `getPosts` or of `postPaths`, in its language. */
export async function getPost(post: BlogPost): Promise<BlogPostPage> {
    const { entry, locale, tags } = post
    const { data, rendered } = entry
    const urls = blogUrls(locale)

    const alternates = pageAlternates(post, await getAllPosts(), BLOG.locales, urls)
    const { Content } = await render(entry as never)

    return {
        post,
        Content,
        headings: pageHeadings(rendered),
        ownHeading: renderedTitle(rendered) !== null,
        alternates,
        ...blogHrefs(locale),
        meta: {
            title: documentTitle(post.title),
            description: siteDescription(post.description),
            ...languageMeta(locale, alternates),
            keywords: [...data.keywords, ...tags],
            authors: post.authors,
            ...pageImage(data.ogImage, post.slug, urls),
            modified: data.lastUpdated,
            markdown: post.markdownHref ?? undefined,
            article: { published: post.date, tags },
            structuredData: {
                type: 'BlogPosting',
                headline: post.title,
                breadcrumbs: breadcrumbsOf(post),
            },
        },
    }
}
