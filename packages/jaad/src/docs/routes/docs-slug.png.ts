import type { APIRoute, GetStaticPaths } from 'astro'
import { ogImageResponse } from '@jaamd/site/og-image.ts'
import { localePrefix } from '@jaamd/site/runtime.ts'
import renderer from 'virtual:jaamd/og-image-renderer'
import { getDocsTree } from '../collection.ts'
import { docsCard } from '../og-image.ts'
import { docsBuildLocales } from '../runtime.ts'

/** The page's social card at its own url plus `.png`, as its Markdown is at `.md`.
 *  Injected only when the site has an `ogImageRenderer`. */
export const getStaticPaths: GetStaticPaths = async () => {
    const paths: {
        params: { slug: string }
        props: { id: string; locale?: string | undefined }
    }[] = []

    for (const locale of docsBuildLocales()) {
        const { pages } = await getDocsTree(locale)
        const prefix = localePrefix(locale)

        for (const page of pages) {
            paths.push({
                params: { slug: `${prefix}${page.slug}` },
                props: { id: page.id, locale },
            })
        }
    }

    return paths
}

export const GET: APIRoute = async ({ props }) => {
    const { id, locale } = props as { id: string; locale?: string }
    const page = (await getDocsTree(locale)).byId.get(id)
    if (!page || !renderer) {
        return new Response('Not found', { status: 404 })
    }

    return ogImageResponse(renderer, await docsCard(page))
}
