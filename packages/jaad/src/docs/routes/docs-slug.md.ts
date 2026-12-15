import type { DocsSourceEntry } from '../collection.ts'
import type { DocsPage } from '../model/tree.ts'
import type { APIRoute } from 'astro'
import { getDocsPagePaths } from '../collection.ts'
import { pageMarkdown } from '../endpoints.ts'

/** The page as Markdown at its own url plus `.md`, for readers and for LLMs. */
export const getStaticPaths = getDocsPagePaths

export const GET: APIRoute = async ({ props, site }) => {
    const { page } = props as { page: DocsPage<DocsSourceEntry> }

    return new Response(await pageMarkdown(page, site), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    })
}
