import type { APIRoute } from 'astro'
import { llmsFullResponse } from '../../llms-files.ts'
import { llmsPaths } from '../../runtime.ts'
import { blogPart } from '../part.ts'
import { BLOG } from '../runtime.ts'

export const getStaticPaths = () => {
    return llmsPaths(BLOG)
}

export const GET: APIRoute = async ({ site, params }) => {
    return llmsFullResponse(blogPart, site, params.locale)
}
