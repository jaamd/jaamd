import type { DocsPage } from '../model/tree.ts'
import type { DocsSourceEntry } from '../pages.ts'
import type { APIRoute } from 'astro'
import { pageMarkdown } from '../endpoints.ts'
import { docsFilePaths } from '../pages.ts'

/** The page as Markdown at its own url plus `.md`, for readers and for LLMs. */
export const getStaticPaths = docsFilePaths

export const GET: APIRoute = async ({ props, site }) => {
    const { page } = props as { page: DocsPage<DocsSourceEntry> }

    return new Response(await pageMarkdown(page, site), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    })
}
