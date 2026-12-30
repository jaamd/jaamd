import type { APIRoute } from 'astro'
import { aliasPaths } from '../../pages.ts'
import { getAllPosts } from '../posts.ts'

/** The old addresses of each post. */
export const getStaticPaths = async () => {
    return aliasPaths(await getAllPosts())
}

export const GET: APIRoute = ({ props, redirect }) => {
    return redirect((props as { href: string }).href, 301)
}
