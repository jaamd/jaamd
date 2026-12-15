import type { BlogPost } from '../posts.ts'
import type { OgImagePage } from '@jaamd/site/og-image.ts'
import type { APIRoute, GetStaticPaths } from 'astro'
import { localisedPath } from '@jaamd/site/locales.ts'
import { ogImageResponse } from '@jaamd/site/og-image.ts'
import config from 'virtual:jaab/config'
import renderer from 'virtual:jaamd/og-image-renderer'
import { indexCard, postCard } from '../og-image.ts'
import { getAllPosts } from '../posts.ts'
import { blogLocales } from '../runtime.ts'

type CardProps = { post: BlogPost; locale?: undefined } | { post?: undefined; locale: string }

/** Each post's social card at its own url plus `.png`, as its Markdown is at
 *  `.md`, and the index's at `index.png`. Injected only when the site has an
 *  `ogImageRenderer`. */
export const getStaticPaths: GetStaticPaths = async () => {
    const posts = await getAllPosts()
    const postPaths = posts.map((post) => {
        return { params: { slug: post.path }, props: { post } satisfies CardProps }
    })

    const indexPaths = blogLocales().map((locale) => {
        const slug = localisedPath('index', locale, config.defaultLocale)
        return { params: { slug }, props: { locale } satisfies CardProps }
    })

    return [...indexPaths, ...postPaths]
}

export const GET: APIRoute = async ({ props }) => {
    if (!renderer) {
        return new Response('Not found', { status: 404 })
    }

    const { post, locale } = props as CardProps
    const card: OgImagePage = post ? postCard(post) : await indexCard(locale)

    return ogImageResponse(renderer, card)
}
