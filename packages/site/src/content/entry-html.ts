/// <reference path="../env.d.ts" />

import type { RenderedMarkdown } from './rendered.ts'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { render } from 'astro:content'
import { builtImageUrls } from './markdown-export.ts'

/** A collection entry, as far as rendering it goes. */
interface RenderableEntry {
    rendered?: RenderedMarkdown | undefined
}

let container: Promise<AstroContainer> | undefined

/** An entry's HTML as its page shows it: rendered by Astro, which puts the
 *  built images in place of the collection's placeholders. */
export async function entryHtml(entry: RenderableEntry): Promise<string> {
    container ??= AstroContainer.create()
    const renderer = await container

    const { Content } = await render(entry as never)
    return renderer.renderToString(Content)
}

/** The built URL of each local image of an entry, by the path its Markdown
 *  writes. */
export async function entryImageUrls(entry: RenderableEntry): Promise<Map<string, string>> {
    const { rendered } = entry
    if (!rendered?.metadata?.localImagePaths?.length) {
        return new Map()
    }
    return builtImageUrls(rendered.html, await entryHtml(entry))
}
