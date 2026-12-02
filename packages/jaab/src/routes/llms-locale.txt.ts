import type { APIRoute, GetStaticPaths } from 'astro'
import { llmsResponse } from '../endpoints.ts'
import { prefixedBlogLocales } from '../runtime.ts'

export const getStaticPaths: GetStaticPaths = () => {
    return prefixedBlogLocales().map((locale) => {
        return { params: { locale } }
    })
}

export const GET: APIRoute = ({ site, params }) => {
    return llmsResponse(site, params.locale)
}
