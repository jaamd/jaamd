import type { APIRoute } from 'astro'
import { rootLlmsResponse } from '../llms-files.ts'

export const GET: APIRoute = ({ site }) => {
    return rootLlmsResponse(site)
}
