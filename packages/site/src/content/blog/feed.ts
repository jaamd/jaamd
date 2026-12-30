/// <reference path="../../env.d.ts" />

import type { BlogPost } from './posts.ts'
import type { RSSFeedItem } from '@astrojs/rss'
import rss from '@astrojs/rss'
import config from 'virtual:jaamd/site'
import { entryHtml } from '../entry-html.ts'
import { escapeHtml } from '../helpers.ts'
import { languageOf, siteDescription } from '../runtime.ts'
import { fileHref, pageHref } from '../urls.ts'
import { absoluteUrls, feedContent } from './model/html.ts'
import { getPosts } from './posts.ts'
import { BLOG, blogUrls } from './runtime.ts'

const DUBLIN_CORE = 'http://purl.org/dc/elements/1.1/'
const ATOM = 'http://www.w3.org/2005/Atom'

/** A post's authors as the feed names them: RSS's own `<author>` is an email
 *  address, so each is a Dublin Core `<dc:creator>`, as feeds commonly write it.
 *  Only `&` and `<` are escaped: @astrojs/rss parses this back as XML, which
 *  leaves the `&#39;` of escapeHtml undecoded, to be escaped a second time. */
function creators(post: BlogPost): string {
    return post.authors
        .map((author) => {
            const name = author.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
            return `<dc:creator>${name}</dc:creator>`
        })
        .join('')
}

/** A post in full. */
async function feedItem(post: BlogPost, site: URL): Promise<RSSFeedItem> {
    const html = await entryHtml(post.entry)
    return {
        title: post.title,
        link: new URL(post.href, site).href,
        pubDate: post.date,
        description: post.description ?? undefined,
        content: absoluteUrls(feedContent(html), site.origin),
        categories: post.tags,
        customData: creators(post),
    }
}

/** The `rss.xml` of `locale`: its newest posts. */
export async function rssResponse(site: URL, locale: string = BLOG.defaultLocale): Promise<Response> {
    const urls = blogUrls(locale)
    // Its own address, which feed validators ask for.
    const self = new URL(fileHref('rss.xml', urls), site).href
    // The channel's link: what readers open for the blog itself.
    const index = new URL(pageHref('', urls), site).href

    const posts = await getPosts(locale)
    const items = await Promise.all(
        posts.slice(0, BLOG.feed?.limit).map((post) => {
            return feedItem(post, site)
        }),
    )

    return rss({
        title: config.title,
        description: siteDescription(),
        site: index,
        items,
        customData:
            `<language>${languageOf(locale)}</language>` +
            `<atom:link href="${escapeHtml(self)}" rel="self" type="application/rss+xml"/>`,
        xmlns: { dc: DUBLIN_CORE, atom: ATOM },
        trailingSlash: BLOG.trailingSlash,
    })
}
