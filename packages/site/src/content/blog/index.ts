/// <reference path="../../env.d.ts" />

import type { LocaleAlternate } from '../locales.ts'
import type { PageMeta } from '../meta.ts'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { render } from 'astro:content'
import config from 'virtual:jaamd/site'
import { fill } from '../helpers.ts'
import { hreflangLinks, localisedPath } from '../locales.ts'
import { pageImage } from '../og-image.ts'
import { pageHeadings, renderedTitle, type PageHeading } from '../rendered.ts'
import { documentTitle, languageOf, siteDescription, ui } from '../runtime.ts'
import { pageCount, pagePosts } from './model/posts.ts'
import { getAllPosts, getAlternates, getPosts, indexIntro, laterIndexPages, type BlogPost } from './posts.ts'
import { BLOG, blogCardHref, blogLocales, blogUrls } from './runtime.ts'
import { blogFileHref, blogPageHref, indexPageHref } from './urls.ts'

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
    /** The code of the page's language; the site's `lang` for a blog in one. */
    locale: string
    /** The page in each of the blog's languages, for a language switcher.
     *  Empty for a blog without language directories. */
    alternates: LocaleAlternate[]
    /** The blog's index, its first page. */
    indexHref: string
    /** `rss.xml`, when the blog writes one. */
    feedHref: string | null
    /** The props of `Meta.astro`; `meta.head.title` is the page's whole title. */
    meta: PageMeta
}

/** A page of the index. */
export interface BlogIndexPage extends BlogPageBase {
    /** The posts on this page, newest first. */
    posts: BlogPost[]
    /** Counted from 1. */
    page: number
    pages: number
    newerHref: string | null
    olderHref: string | null
    /** The title of `blog/index.md`, else "Blog". */
    heading: string
    /** The page's own title, without the site's; none on an index with no title of its own. */
    title: string | undefined
    description: string | undefined
    /** The Markdown of `blog/index.md`, on the first page only. */
    Content: AstroComponentFactory | null
    /** True when `Content` opens with `heading` itself. */
    ownHeading: boolean
}

/** A post's page. */
export interface BlogPostPage extends BlogPageBase {
    post: BlogPost
    description: string
    /** The post's Markdown, rendered. */
    Content: AstroComponentFactory
    /** Its h2 and h3, for a table of contents. */
    headings: PageHeading[]
    /** True when `Content` opens with the post's title itself. */
    ownHeading: boolean
}

/** What `<head>` says of a page's languages: its own, and its translations. */
function languageMeta(locale: string, alternates: LocaleAlternate[]) {
    return { language: languageOf(locale), ...hreflangLinks(alternates, BLOG.defaultLocale) }
}

const feedHref = (locale: string): string | null => {
    return BLOG.feed ? blogFileHref('rss.xml', blogUrls(locale)) : null
}

/** The paths of every post, in every language, for a `[...slug].astro` below
 *  the blog's address: `export const getStaticPaths = postPaths`. */
export async function postPaths(): Promise<{ params: { slug: string }; props: { post: BlogPost } }[]> {
    const posts = await getAllPosts()
    // A post's aliases are Astro redirects, set up by the integration.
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
        blogLocales().map(async (locale) => {
            const pages = [1, ...(await laterIndexPages(locale))]
            return pages.map((page) => {
                const index = localisedPath(page === 1 ? '' : `page/${page}`, locale, BLOG.defaultLocale)
                return { params: { index: index || undefined }, props: { page, locale } }
            })
        }),
    )
    return paths.flat()
}

/** A page of the index, counted from 1: the first in the default language when unset. */
export async function getBlogIndex({
    page = 1,
    locale = BLOG.defaultLocale,
}: { page?: number; locale?: string } = {}): Promise<BlogIndexPage> {
    const posts = await getPosts(locale)
    const pages = pageCount(posts.length, BLOG.perPage)
    const urls = blogUrls(locale)
    const alternates = await getAlternates(null)

    // `blog/index.md` introduces the first page; the others carry its title only.
    const { intro, introTitle, heading, description } = await indexIntro(locale)
    const Content = intro && page === 1 ? (await render(intro as never)).Content : null
    const ownHeading = Content !== null && renderedTitle(intro?.rendered) !== null

    const pageLabel = fill(ui(locale)('blog.page'), { page, pages })
    const title = page === 1 ? (introTitle ?? undefined) : `${heading} · ${pageLabel}`
    // Each language's first page is the other's translation; a later page has none,
    // so its head names no alternates, while the switcher still leads to each index.
    const headAlternates = page === 1 ? alternates : []

    return {
        posts: pagePosts(posts, page, BLOG.perPage),
        page,
        pages,
        newerHref: page > 1 ? indexPageHref(page - 1, urls) : null,
        olderHref: page < pages ? indexPageHref(page + 1, urls) : null,
        heading,
        title,
        description,
        Content,
        ownHeading,
        locale,
        alternates,
        indexHref: indexPageHref(1, urls),
        feedHref: feedHref(locale),
        meta: {
            head: {
                title: documentTitle(title),
                description: siteDescription(description),
                ...languageMeta(locale, headAlternates),
                ...pageImage(undefined, blogCardHref('index', locale)),
            },
        },
    }
}

/** From the site's home to `post`, for its structured data. */
function postCrumbs(post: BlogPost) {
    const site = import.meta.env.SITE
    const absolute = (href: string): string | null => {
        return site ? new URL(href, site).href : null
    }

    const home = absolute(import.meta.env.BASE_URL)
    const index = absolute(blogPageHref('', blogUrls(post.locale)))
    // At the site's root, the blog's index is the home itself: one crumb, not two.
    return [
        { name: config.title, url: home },
        ...(index === home ? [] : [{ name: ui(post.locale)('blog.label'), url: index }]),
        { name: post.title, url: absolute(post.href) },
    ]
}

/** The page of `post`, one of `getPosts` or of `postPaths`, in its language. */
export async function getPost(post: BlogPost): Promise<BlogPostPage> {
    const { entry, locale } = post
    const alternates = await getAlternates(post)
    const { Content } = await render(entry as never)

    const keywords = [...post.keywords, ...post.tags]
    const description = siteDescription(post.description)
    const { image, imageSize } = pageImage(entry.data.ogImage, blogCardHref(post.slug, locale))
    const modified = post.updated ?? undefined

    return {
        post,
        description,
        Content,
        headings: pageHeadings(entry.rendered),
        ownHeading: renderedTitle(entry.rendered) !== null,
        locale,
        alternates,
        indexHref: indexPageHref(1, blogUrls(locale)),
        feedHref: feedHref(locale),
        meta: {
            head: {
                title: documentTitle(post.title),
                description,
                ...languageMeta(locale, alternates),
                keywords,
                authors: post.authors,
                image,
                imageSize,
                modified,
                markdown: BLOG.llms ? post.markdownHref : undefined,
                article: { published: post.date, tags: post.tags },
            },
            structuredData: {
                type: 'BlogPosting',
                title: post.title,
                description,
                crumbs: postCrumbs(post),
                keywords,
                authors: post.authors,
                published: post.date,
                modified,
                image,
                language: languageOf(locale),
            },
        },
    }
}
