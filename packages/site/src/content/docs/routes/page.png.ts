/// <reference path="../../../env.d.ts" />

import type { DocsPage } from '../model/pages.ts'
import type { APIRoute } from 'astro'
import config from 'virtual:jaamd/site'
import { ogImageResponse } from '../../og-image.ts'
import { filePaths } from '../../pages.ts'
import { siteDescription } from '../../runtime.ts'
import { getAllPages } from '../pages.ts'
import { DOCS } from '../runtime.ts'

/** Each page's social card at its own url plus `.png`, as its Markdown is at `.md`.
 *  Injected only when the site has an `ogImageRenderer`. */
export const getStaticPaths = async () => {
    return filePaths(await getAllPages(), DOCS.defaultLocale)
}

export const GET: APIRoute = ({ props }) => {
    const page = props.page as DocsPage
    const trail = page.breadcrumbs.map(({ label }) => {
        return label
    })

    return ogImageResponse({
        kind: 'docs',
        title: page.title,
        description: siteDescription(page.description),
        siteTitle: config.title,
        path: page.href,
        locale: page.locale,
        trail,
    })
}
