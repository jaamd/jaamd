import type { APIRoute } from 'astro'
import { localePaths } from '../../runtime.ts'
import { rssResponse } from '../feed.ts'
import { BLOG } from '../runtime.ts'

export const getStaticPaths = () => {
    return localePaths(BLOG)
}

// Routed only when the site has `site`: a feed needs absolute URLs.
export const GET: APIRoute = ({ site, params }) => {
    if (!site) {
        throw new Error('jaamd: rss.xml needs site')
    }
    return rssResponse(site, params.locale)
}
