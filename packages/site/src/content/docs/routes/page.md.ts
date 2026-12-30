import type { ContentPage } from '../../pages.ts'
import type { APIRoute } from 'astro'
import { markdownResponse } from '../../llms-files.ts'
import { filePaths } from '../../pages.ts'
import { getAllPages } from '../pages.ts'
import { DOCS } from '../runtime.ts'

/** Each page as Markdown at its own url plus `.md`, for readers and for LLMs. */
export const getStaticPaths = async () => {
    return filePaths(await getAllPages(), DOCS.defaultLocale)
}

export const GET: APIRoute = ({ props, site }) => {
    return markdownResponse(props.page as ContentPage, site)
}
