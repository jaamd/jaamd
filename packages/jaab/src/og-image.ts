import type { BlogPost } from './posts.ts'
import type { OgImagePage } from '@jaamd/site/og-image.ts'
import config from 'virtual:jaab/config'
import { indexIntro } from './layout.ts'
import { blogUrls } from './runtime.ts'
import { indexPageHref } from './urls.ts'

/** What the renderer draws for `post`. */
export function postCard(post: BlogPost): OgImagePage {
    return {
        kind: 'post',
        title: post.title,
        description: post.description ?? config.description ?? config.title,
        siteTitle: config.title,
        path: post.href,
        locale: post.locale,
        trail: [],
        date: post.date,
        tags: post.tags,
    }
}

/** What the renderer draws for the index of `locale`, the same for each of its pages. */
export async function indexCard(locale: string): Promise<OgImagePage> {
    const { heading, description } = await indexIntro(locale)

    return {
        kind: 'index',
        title: heading,
        description: description ?? config.description ?? config.title,
        siteTitle: config.title,
        path: indexPageHref(1, blogUrls(locale)),
        locale,
        trail: [],
    }
}
