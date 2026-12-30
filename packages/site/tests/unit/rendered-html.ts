import type { RenderedMarkdown } from '../../src/content/rendered.ts'
import { htmlText } from '../../src/content/rendered.ts'

/** What Astro's renderer leaves on an entry whose HTML is `html`, its headings read off it. */
export function renderedAs(html: string): RenderedMarkdown {
    const headings = [...html.matchAll(/<h([1-6]) id="([^"]*)">(.*?)<\/h\1>/g)].map(
        ([, depth, slug = '', text = '']) => {
            return {
                depth: Number(depth),
                slug,
                text: htmlText(text),
            }
        },
    )
    return { html, metadata: { headings } }
}
