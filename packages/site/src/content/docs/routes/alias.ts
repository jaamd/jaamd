import type { APIRoute } from 'astro'
import { aliasPaths } from '../../pages.ts'
import { getAllPages } from '../pages.ts'

/** The other addresses of each page, such as the opening page's own name. */
export const getStaticPaths = async () => {
    return aliasPaths(await getAllPages())
}

export const GET: APIRoute = ({ props, redirect }) => {
    return redirect((props as { href: string }).href, 301)
}
