import type { ContentPage } from '../../pages.ts'
import type { APIRoute } from 'astro'
import { markdownResponse } from '../../llms-files.ts'
import { postPaths } from '../index.ts'

/** Each post as Markdown at its own url plus `.md`, for readers and for LLMs. */
export const getStaticPaths = postPaths

export const GET: APIRoute = ({ props, site }) => {
    return markdownResponse(props.post as ContentPage, site)
}
