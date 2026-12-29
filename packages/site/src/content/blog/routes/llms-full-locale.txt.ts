import type { APIRoute, GetStaticPaths } from 'astro'
import { llmsFullResponse } from '../endpoints.ts'
import { prefixedBlogLocales } from '../runtime.ts'

export const getStaticPaths: GetStaticPaths = () => {
    return prefixedBlogLocales().map((locale) => {
        return { params: { locale } }
    })
}

export const GET: APIRoute = ({ site, params }) => {
    return llmsFullResponse(site, params.locale)
}
