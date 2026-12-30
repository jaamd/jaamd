import type { DocsRoot } from '../../../src/content/docs/config.ts'
import { buildPages, type DocsPageOptions, type DocsSource } from '../../../src/content/docs/model/pages.ts'
import { docsPageSchema } from '../../../src/content/frontmatter.ts'
import { partUrls } from '../../../src/content/urls.ts'
import { renderedAs } from '../rendered-html.ts'

/** The docs' own directory. */
export const DOCS_ROOT: DocsRoot = { dir: './docs', editBase: null }

/** The directory of a section. */
export const sectionRoot = (key: string, label: string): DocsRoot => {
    return { dir: `./${key}`, editBase: null, section: { key, label } }
}

interface SourceOptions {
    root?: DocsRoot
    locale?: string
    /** The frontmatter, as written. */
    data?: Record<string, unknown>
    html?: string
}

/** A file of the docs, by its path below its directory and its language. */
export function source(
    path: string,
    { root = DOCS_ROOT, locale = 'en', data = {}, html = '' }: SourceOptions = {},
): DocsSource {
    const entry = {
        id: `${path}.md`,
        filePath: `${root.dir}/${path}.md`,
        data: docsPageSchema.parse(data),
        rendered: renderedAs(html),
    }
    return { entry, root, locale, path }
}

/** The pages of `sources`, served at the site's root unless told otherwise. */
export function pagesOf(sources: DocsSource[], options: Partial<DocsPageOptions> = {}) {
    return buildPages(sources, {
        roots: [DOCS_ROOT],
        urls: partUrls({ base: '', defaultLocale: 'en', trailingSlash: false }, '/'),
        people: {},
        author: null,
        ...options,
    })
}
