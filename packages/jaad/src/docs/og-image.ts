import type { DocsSourceEntry } from './collection.ts'
import type { DocsPage } from './model/tree.ts'
import type { OgImagePage } from '@jaamd/site/og-image.ts'
import { pageDescription } from '@jaamd/site/rendered.ts'
import { DEFAULT_LOCALE } from '@jaamd/site/runtime.ts'
import config from 'virtual:jaad/config'
import { getSectionLinks } from './collection.ts'
import { slugToTitle } from './model/ids.ts'
import { docsUrls } from './runtime.ts'
import { docsImageHref } from './urls.ts'

type Page = DocsPage<DocsSourceEntry>

/** The page's description: its frontmatter's, else its first paragraph, else the site's. */
export function docsPageDescription(page: Page): string {
    const fromContent = pageDescription(page.source.rendered, page.title)

    return page.data.description ?? fromContent ?? config.description ?? config.title
}

/** The page's card, below the deployment base as `ogImage` is written; none
 *  when the site draws no cards. */
export function docsCardHref(page: Page): string | undefined {
    if (!config.ogImageRenderer) {
        return undefined
    }
    return docsImageHref(page.slug, docsUrls(page.locale))
}

/** Where the page sits, as the breadcrumbs name it: its section, then its chapter. */
async function docsTrail(page: Page): Promise<string[]> {
    const trail: string[] = []

    if (page.section) {
        const sections = await getSectionLinks(page.locale)
        const section = sections.find((link) => {
            return link.key === page.section
        })
        if (section) {
            trail.push(section.label)
        }
    }

    if (page.chapter) {
        trail.push(slugToTitle(page.chapter))
    }

    return trail
}

/** What the renderer draws for `page`. */
export async function docsCard(page: Page): Promise<OgImagePage> {
    return {
        kind: 'docs',
        title: page.title || config.title,
        description: docsPageDescription(page),
        siteTitle: config.title,
        path: page.href,
        locale: page.locale ?? DEFAULT_LOCALE,
        trail: await docsTrail(page),
    }
}
