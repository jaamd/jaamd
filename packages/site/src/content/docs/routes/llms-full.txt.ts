import type { APIRoute } from 'astro'
import { llmsFullResponse } from '../../llms-files.ts'
import { llmsPaths } from '../../runtime.ts'
import { docsPart } from '../part.ts'
import { DOCS } from '../runtime.ts'

export const getStaticPaths = () => {
    return llmsPaths(DOCS)
}

export const GET: APIRoute = async ({ site, params }) => {
    return llmsFullResponse(docsPart, site, params.locale)
}
