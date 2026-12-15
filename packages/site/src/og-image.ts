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

/** The default export of the `ogImageRenderer` module: a PNG of `OG_IMAGE_SIZE`. */
export type OgImageRenderer = (page: OgImagePage) => Uint8Array | Promise<Uint8Array>

/** The size Open Graph and X expect of a large card. */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const

/** The size a page's image is announced with: the card's when the page uses
 *  it, unknown for an image of the page's or the site's own. */
export function cardImageSize(own: string | false | undefined, card: string | undefined) {
    return own === undefined && card !== undefined ? OG_IMAGE_SIZE : undefined
}

/** The PNG `renderer` draws for `page`, as the response of its route. */
export async function ogImageResponse(renderer: OgImageRenderer, page: OgImagePage): Promise<Response> {
    const png = await renderer(page)

    return new Response(png as BodyInit, {
        headers: { 'Content-Type': 'image/png' },
    })
}
