/// <reference path="./env.d.ts" />

import type { BlogPost } from './posts.ts'
import type { MetaProps } from '@jaamd/site/meta.ts'
import type { StructuredDataProps } from '@jaamd/site/structured-data.ts'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { fill } from '@jaamd/site/helpers.ts'
import { hreflangLinks, type LocaleAlternate } from '@jaamd/site/locales.ts'
import { cardImageSize } from '@jaamd/site/og-image.ts'
import { pageDescription, pageHeadings, renderedTitle, type PageHeading } from '@jaamd/site/rendered.ts'
import { languageOf, ui } from '@jaamd/site/runtime.ts'
import { render } from 'astro:content'
import config from 'virtual:jaab/config'
import { pageCount, pagePosts } from './model/posts.ts'
import { getAlternates, getIntro, getPosts } from './posts.ts'
import { blogCardHref, blogUrls } from './runtime.ts'
import { blogFileHref, blogPageHref, indexPageHref } from './urls.ts'

export type { BlogPost } from './posts.ts'

/** What `BlogMeta` writes in a layout's `<head>`. */
export interface BlogMeta {
    /** For `<meta>`, `<link>` and Open Graph; `title` is the whole page title. */
    head: MetaProps
    /** JSON-LD, on a post. */
    structuredData?: StructuredDataProps | undefined
}

/** What every page of the blog hands its layout. */
interface BlogPageProps {
    /** The page's own title, without the site's; none on an index with no title of its own. */
    title?: string | undefined
    description?: string | undefined
    /** The code of the page's language; the site's `lang` for a blog in one. */
    locale: string
    /** The page in each of the blog's languages, for a language switcher.
     *  Empty for a blog without language directories. */
    alternates: LocaleAlternate[]
    /** The blog's index, its first page. */
    indexHref: string
    /** `rss.xml`, when the blog writes one. */
    feedHref: string | null
    meta: BlogMeta
}

/** A page of the index. The slot holds `blog/index.md` on the first page. */
export interface BlogIndexProps extends BlogPageProps {
    kind: 'index'
    /** The posts on this page, newest first. */
    posts: BlogPost[]
    /** Counted from 1. */
    page: number
    pages: number
    newerHref: string | null
    olderHref: string | null
    /** The title of `blog/index.md`, else "Blog". */
    heading: string
    /** True when the slot opens with that title itself. */
    ownHeading: boolean
}

/** A post. The slot holds its Markdown, rendered. */
export interface BlogPostProps extends BlogPageProps {
    kind: 'post'
    post: BlogPost
    headings: PageHeading[]
    /** True when the slot opens with the post's title itself. */
    ownHeading: boolean
}

/** The props of the blog's layout, its own or a project's. */
export type BlogLayoutProps = BlogIndexProps | BlogPostProps

/** A page's props, and the Markdown its layout puts in the slot. */
export interface BlogPage<Props extends BlogLayoutProps> {
    props: Props
    Content: AstroComponentFactory | null
}

/** The page's whole title and description, as the site's shell writes them. */
function documentText(title: string | undefined, description: string | undefined) {
    return {
        title: title ? `${title} | ${config.title}` : config.title,
        description: description ?? config.description ?? config.title,
    }
}

/** What `<head>` says of a page's languages: its own, and its translations. */
function languageMeta(locale: string, alternates: LocaleAlternate[]) {
    return { language: languageOf(locale), ...hreflangLinks(alternates, config.defaultLocale) }
}

const feedHref = (locale: string): string | null => {
    return config.blog.feed ? blogFileHref('rss.xml', blogUrls(locale)) : null
}

/** What every page of the index of `locale` says: `blog/index.md`'s title,
 *  else "Blog", and its description. */
export async function indexIntro(locale: string = config.defaultLocale) {
    const intro = await getIntro(locale)
    const introTitle = intro ? (intro.data.title ?? renderedTitle(intro.rendered)) : null
    const heading = introTitle ?? ui(locale)('blog.label')
    const description = intro?.data.description ?? pageDescription(intro?.rendered, heading) ?? undefined

    return { intro, introTitle, heading, description }
}

/** Index page `page` of `locale`, counted from 1. */
export async function indexPage(
    page: number,
    locale: string = config.defaultLocale,
): Promise<BlogPage<BlogIndexProps>> {
    const t = ui(locale)
    const posts = await getPosts(locale)
    const pages = pageCount(posts.length, config.blog.perPage)
    const urls = blogUrls(locale)
    const alternates = await getAlternates(null)

    // `blog/index.md` introduces the first page; the others carry its title only.
    const { intro, introTitle, heading, description } = await indexIntro(locale)
    const Content = intro && page === 1 ? (await render(intro as never)).Content : null
    const ownHeading = Content !== null && renderedTitle(intro?.rendered) !== null

    const pageLabel = fill(t('blog.page'), { page, pages })
    const title = page === 1 ? (introTitle ?? undefined) : `${heading} · ${pageLabel}`
    const card = blogCardHref('index', locale)
    // Each language's first page is the other's translation; a later page has none,
    // so its head names no alternates, while the switcher still leads to each index.
    const headAlternates = page === 1 ? alternates : []

    return {
        Content,
        props: {
            kind: 'index',
            title,
            description,
            locale,
            alternates,
            posts: pagePosts(posts, page, config.blog.perPage),
            page,
            pages,
            newerHref: page > 1 ? indexPageHref(page - 1, urls) : null,
            olderHref: page < pages ? indexPageHref(page + 1, urls) : null,
            heading,
            ownHeading,
            indexHref: indexPageHref(1, urls),
            feedHref: feedHref(locale),
            meta: {
                head: {
                    ...documentText(title, description),
                    ...languageMeta(locale, headAlternates),
                    image: card,
                    imageSize: cardImageSize(undefined, card),
                },
            },
        },
    }
}

/** The page of `post`, in its language. */
export async function postPage(post: BlogPost): Promise<BlogPage<BlogPostProps>> {
    const { entry, locale } = post
    const t = ui(locale)
    const site = import.meta.env.SITE
    const urls = blogUrls(locale)
    const alternates = await getAlternates(post)

    const keywords = [...post.keywords, ...post.tags]
    const description = post.description ?? config.description ?? config.title

    const absolute = (href: string): string | null => {
        return site ? new URL(href, site).href : null
    }
    const home = absolute(import.meta.env.BASE_URL)
    const index = absolute(blogPageHref('', urls))
    // At the site's root, the blog's index is the home itself: one crumb, not two.
    const crumbs = [
        { name: config.title, url: home },
        ...(index === home ? [] : [{ name: t('blog.label'), url: index }]),
        { name: post.title, url: absolute(post.href) },
    ]

    // The post's own image, else its card when the site draws them, else the site's.
    const card = blogCardHref(post.slug, locale)
    const image = entry.data.ogImage ?? card

    const { Content } = await render(entry as never)

    return {
        Content,
        props: {
            kind: 'post',
            title: post.title,
            description,
            locale,
            alternates,
            post,
            headings: pageHeadings(entry.rendered),
            ownHeading: renderedTitle(entry.rendered) !== null,
            indexHref: indexPageHref(1, urls),
            feedHref: feedHref(locale),
            meta: {
                head: {
                    ...documentText(post.title, description),
                    ...languageMeta(locale, alternates),
                    keywords,
                    authors: post.authors,
                    image,
                    imageSize: cardImageSize(entry.data.ogImage, card),
                    modified: post.updated ?? undefined,
                    markdown: config.blog.llms ? post.markdownHref : undefined,
                    article: { published: post.date, tags: post.tags },
                },
                structuredData: {
                    type: 'BlogPosting',
                    title: post.title,
                    description,
                    crumbs,
                    keywords,
                    authors: post.authors,
                    published: post.date,
                    modified: post.updated ?? undefined,
                    image,
                },
            },
        },
    }
}
