import type { OgImagePage } from '@jaamd/site/og-image.ts'
import type { APIRoute, GetStaticPaths } from 'astro'
import { ogImageResponse } from '@jaamd/site/og-image.ts'
import renderer from 'virtual:jaamd/og-image-renderer'
import { getDocsPagePaths } from '../collection.ts'
import { docsCard } from '../og-image.ts'

/** The page's social card at its own url plus `.png`, as its Markdown is at `.md`.
 *  Injected only when the site has an `ogImageRenderer`. */
export const getStaticPaths: GetStaticPaths = async () => {
    const paths = await getDocsPagePaths()

    return paths.map(({ params, props }) => {
        return { params, props: { card: docsCard(props.page) } }
    })
}

export const GET: APIRoute = ({ props }) => {
    return ogImageResponse(renderer, (props as { card: OgImagePage }).card)
}
