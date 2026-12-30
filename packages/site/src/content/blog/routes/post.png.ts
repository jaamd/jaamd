/// <reference path="../../../env.d.ts" />

import type { BlogPost } from '../posts.ts'
import type { APIRoute } from 'astro'
import config from 'virtual:jaamd/site'
import { builtLocales, localisedPath } from '../../locales.ts'
import { ogImageResponse, type OgImagePage } from '../../og-image.ts'
import { siteDescription, ui } from '../../runtime.ts'
import { pageHref } from '../../urls.ts'
import { postPaths } from '../index.ts'
import { getIntro } from '../posts.ts'
import { BLOG, blogUrls } from '../runtime.ts'

function postCard(post: BlogPost): OgImagePage {
    return {
        kind: 'post',
        title: post.title,
        description: siteDescription(post.description),
        siteTitle: config.title,
        path: post.href,
        locale: post.locale,
        trail: [],
        date: post.date,
        tags: post.tags,
    }
}

/** The card of the index of `locale`, the same for each of its pages. */
async function indexCard(locale: string): Promise<OgImagePage> {
    const { title, description } = await getIntro(locale)
    return {
        kind: 'index',
        title: title ?? ui(locale)('blog.label'),
        description: siteDescription(description),
        siteTitle: config.title,
        path: pageHref('', blogUrls(locale)),
        locale,
        trail: [],
    }
}

/** Each post's social card at its own url plus `.png`, as its Markdown is at
 *  `.md`, and the index's at `index.png`. Injected only when the site has an
 *  `ogImageRenderer`. */
export const getStaticPaths = async () => {
    const posts = await postPaths()
    const indexes = builtLocales(BLOG).map((locale) => {
        return { params: { slug: localisedPath('index', locale, BLOG.defaultLocale) }, props: { locale } }
    })
    return [...posts, ...indexes]
}

export const GET: APIRoute = async ({ props }) => {
    const { post, locale } = props as { post?: BlogPost; locale: string }
    return ogImageResponse(post ? postCard(post) : await indexCard(locale))
}
