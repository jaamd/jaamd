/// <reference path="../env.d.ts" />

import type { ContentPage } from './pages.ts'
import type { PartConfig } from './part-config.ts'
import config from 'virtual:jaamd/site'

/** What the docs and the blog each give the files for language models. */
export interface Part {
    /** Its heading in the site's `llms.txt`. */
    label: string
    config: PartConfig
    /** The pages of a language, the default one's when unset, in the order of the site. */
    getPages: (locale?: string) => Promise<ContentPage[]>
    /** Every page of every language. */
    getAllPages: () => Promise<ContentPage[]>
    /** `pages` as lists for `llms.txt`, headed from `level` down; `line` writes one page. */
    outline: (pages: ContentPage[], level: number, line: (page: ContentPage) => string) => string[]
}

/** What the site publishes: its docs, then its blog. Each reads its own config
 *  as it loads, so only where the site has it. */
export async function siteParts(): Promise<Part[]> {
    const parts: Part[] = []
    if (config.docs) {
        const { docsPart } = await import('./docs/part.ts')
        parts.push(docsPart)
    }
    if (config.blog) {
        const { blogPart } = await import('./blog/part.ts')
        parts.push(blogPart)
    }
    return parts
}
