import type { APIRoute } from 'astro'
import { llmsResponse } from '../../llms-files.ts'
import { llmsPaths } from '../../runtime.ts'
import { blogPart } from '../part.ts'
import { BLOG } from '../runtime.ts'

export const getStaticPaths = () => {
    return llmsPaths(BLOG)
}

export const GET: APIRoute = async ({ site, params }) => {
    return llmsResponse(blogPart, site, params.locale)
}
