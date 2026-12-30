import type { APIRoute } from 'astro'
import { localePaths } from '../../runtime.ts'
import { getPages } from '../pages.ts'
import { DOCS, SECTIONS } from '../runtime.ts'
import { buildSearchIndex } from '../search-index.ts'

export const getStaticPaths = () => {
    return localePaths(DOCS)
}

export const GET: APIRoute = async ({ params }) => {
    const pages = await getPages(params.locale)
    return new Response(JSON.stringify(buildSearchIndex(pages, SECTIONS)), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
}
