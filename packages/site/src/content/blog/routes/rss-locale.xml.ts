import type { APIRoute, GetStaticPaths } from 'astro'
import { rssResponse } from '../endpoints.ts'
import { prefixedBlogLocales } from '../runtime.ts'

export const getStaticPaths: GetStaticPaths = () => {
    return prefixedBlogLocales().map((locale) => {
        return { params: { locale } }
    })
}

// Routed only when the site has `site`: a feed needs absolute URLs.
export const GET: APIRoute = ({ site, params }) => {
    if (!site) {
        throw new Error('jaamd: rss.xml needs site')
    }
    return rssResponse(site, params.locale)
}
