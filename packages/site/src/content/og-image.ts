/// <reference path="../env.d.ts" />

import renderer from 'virtual:jaamd/og-image-renderer'

/** Social cards drawn at build time by a module of the project's own, the
 *  `ogImageRenderer` option: one PNG next to each page, as its Markdown is. */

/** What a renderer knows of the page it draws. */
export interface OgImagePage {
    /** A documentation page, a post, or the blog's index. */
    kind: 'docs' | 'post' | 'index'
    /** The page's own title, without the site's. */
    title: string
    /** The one its `<meta name="description">` has. */
    description: string
    siteTitle: string
    /** The page's path, with the deployment base, such as `/manual/setup/installation`. */
    path: string
    /** The code of the page's language. */
    locale: string
    /** Where the page sits: its section and chapter in the docs, empty elsewhere. */
    trail: string[]
    /** A post's publication. */
    date?: Date | undefined
    tags?: string[] | undefined
}

/** The default export of the `ogImageRenderer` module: a PNG of 1200×630. */
export type OgImageRenderer = (page: OgImagePage) => Uint8Array | Promise<Uint8Array>

/** The PNG the renderer draws for `page`, as the response of its route. Only
 *  the routes of the cards import this module: they exist only with a renderer. */
export async function ogImageResponse(page: OgImagePage): Promise<Response> {
    const png = await renderer(page)

    return new Response(png as BodyInit, {
        headers: { 'Content-Type': 'image/png' },
    })
}
