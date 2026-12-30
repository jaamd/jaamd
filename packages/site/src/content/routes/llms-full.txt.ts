import type { APIRoute } from 'astro'
import { rootLlmsFullResponse } from '../llms-files.ts'

export const GET: APIRoute = ({ site }) => {
    return rootLlmsFullResponse(site)
}
