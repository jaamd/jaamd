/// <reference path="../env.d.ts" />

import type { FullPage } from './llms.ts'
import config from 'virtual:jaamd/site'
import { llmsDocument, llmsFullDocument, textResponse } from './llms.ts'

/** What the docs and the blog each give the root files. */
interface LlmsSource {
    /** Its heading in `llms.txt`. */
    label: string
    /** Its part of `llms.txt`, headed from `level` down. */
    llmsSection(site: URL | undefined, level: number): Promise<string[]>
    /** Its pages, in its own order. */
    llmsFullPages(site: URL | undefined): Promise<FullPage[]>
}

/** The parts that write llms files. Imported only when the site has them: each
 *  reads its own config as it loads. */
async function llmsSources(): Promise<LlmsSource[]> {
    const sources: LlmsSource[] = []

    if (config.docs?.llms) {
        const docs = await import('./docs/endpoints.ts')
        sources.push({ label: 'Docs', llmsSection: docs.llmsSection, llmsFullPages: docs.llmsFullPages })
    }
    if (config.blog?.llms) {
        const blog = await import('./blog/endpoints.ts')
        sources.push({ label: 'Blog', llmsSection: blog.llmsSection, llmsFullPages: blog.llmsFullPages })
    }

    return sources
}

/** The site's `llms.txt`: the docs, then the blog, each under its heading. */
export async function rootLlmsResponse(site: URL | undefined): Promise<Response> {
    const sources = await llmsSources()
    const sections = await Promise.all(
        sources.map(async (source) => {
            const blocks = await source.llmsSection(site, 3)
            return [`## ${source.label}`, ...blocks]
        }),
    )
    return textResponse(llmsDocument(config.title, config.description, sections.flat()))
}

/** The site's `llms-full.txt`: every page of the docs, then every post. */
export async function rootLlmsFullResponse(site: URL | undefined): Promise<Response> {
    const sources = await llmsSources()
    const pages = await Promise.all(
        sources.map((source) => {
            return source.llmsFullPages(site)
        }),
    )
    return textResponse(llmsFullDocument(pages.flat()))
}
