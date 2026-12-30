import type { Part } from '../parts.ts'
import { getAllPosts, getPosts } from './posts.ts'
import { BLOG } from './runtime.ts'

/** The blog, as the files for language models list it. */
export const blogPart: Part = {
    label: 'Blog',
    config: BLOG,
    getAllPages: getAllPosts,
    getPages: getPosts,

    /** One list, newest first. */
    outline(posts, _level, line) {
        return posts.length > 0 ? [posts.map(line).join('\n')] : []
    },
}
