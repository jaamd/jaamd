import { markdownPathFor, prefersMarkdown } from '@jaamd/site/negotiation'

interface Env {
    ASSETS: { fetch(request: Request | URL | string): Promise<Response> }
}

const MARKDOWN = 'text/markdown; charset=utf-8'

/** The opening pages, whose Markdown is at their named url. */
export const MARKDOWN_SOURCES: Record<string, string> = {
    '/': '/welcome.md',
    '/jaamd': '/jaamd/overview.md',
    '/react': '/react/overview.md',
    '/site': '/site/overview.md',
}

/** Pages that moved, by their old path. Any other page of JAAD and of JAAB
 *  keeps its path below `/site`. */
export const MOVED: Record<string, string> = {
    '/jaamd/markdown': '/jaamd/getting-started/markdown',
    '/jaamd/getting-started/options': '/jaamd/configuration/options',
    '/jaamd/configuration/defaultvariables': '/jaamd/styling/variables',

    '/jaad': '/site',
    '/jaad/markdown': '/jaamd/getting-started/markdown',
    '/jaad/getting-started/creating-pages': '/site/getting-started/pages',
    '/jaad/getting-started/keyboard-shortcuts': '/site/guides/search',
    '/jaad/guides/themes': '/site/guides/styles',
    '/jaad/guides/custom-pages': '/site/guides/own-pages',
    '/jaad/guides/advanced-layout': '/site/guides/own-pages',
    '/jaad/configuration/title': '/site/configuration/site',
    '/jaad/configuration/description': '/site/configuration/site',
    '/jaad/configuration/lang': '/site/configuration/site',
    '/jaad/configuration/authors': '/site/configuration/site',
    '/jaad/configuration/author': '/site/configuration/site',
    '/jaad/configuration/head': '/site/configuration/site',
    '/jaad/configuration/logo': '/site/configuration/header-and-footer',
    '/jaad/configuration/homelink': '/site/configuration/header-and-footer',
    '/jaad/configuration/nav': '/site/configuration/header-and-footer',
    '/jaad/configuration/social': '/site/configuration/header-and-footer',
    '/jaad/configuration/footer': '/site/configuration/header-and-footer',
    '/jaad/configuration/appearance': '/site/configuration/theme',
    '/jaad/configuration/docsdir': '/site/configuration/docs-and-blog',
    '/jaad/configuration/routebase': '/site/configuration/docs-and-blog',
    '/jaad/configuration/locales': '/site/configuration/docs-and-blog',
    '/jaad/configuration/readingtime': '/site/configuration/docs-and-blog',
    '/jaad/configuration/editlink': '/site/configuration/docs-and-blog',
    '/jaad/configuration/llms': '/site/configuration/docs-and-blog',
    '/jaad/configuration/collapsiblesidebar': '/site/configuration/docs-and-blog',
    '/jaad/configuration/site': '/site/getting-started/deployment',
    '/jaad/configuration/base': '/site/getting-started/deployment',
    '/jaad/configuration/astro': '/site/getting-started/installation',
    '/jaad/configuration/tailwind': '/site/guides/styles',
    '/jaad/configurations/structure': '/site/getting-started/pages',
    '/jaad/configurations/frontmatter': '/site/getting-started/frontmatter',
    '/jaad/configurations/reference': '/site/configuration/options',
    '/jaad/configurations/i18n': '/site/guides/languages',
    '/jaad/configurations/search': '/site/guides/search',
    '/jaad/configurations/fonts': '/site/guides/styles',
    '/jaad/configurations/styles': '/site/guides/styles',
    '/jaad/configurations/themes': '/site/guides/styles',
    '/jaad/configurations/custom-pages': '/site/guides/own-pages',
    '/jaad/configurations/advanced-layout': '/site/guides/own-pages',
    '/jaad/configurations/llms': '/site/guides/llms',

    '/jaab': '/site',
    '/jaab/guides/migrating': '/site/getting-started/posts',
    '/jaab/guides/layout': '/site/guides/own-pages',
    '/jaab/configuration/author': '/site/configuration/site',
    '/jaab/configuration/blogdir': '/site/configuration/docs-and-blog',
    '/jaab/configuration/routebase': '/site/configuration/docs-and-blog',
    '/jaab/configuration/locales': '/site/configuration/docs-and-blog',
    '/jaab/configuration/readingtime': '/site/configuration/docs-and-blog',
    '/jaab/configuration/editlink': '/site/configuration/docs-and-blog',
    '/jaab/configuration/llms': '/site/configuration/docs-and-blog',
    '/jaab/configuration/perpage': '/site/configuration/docs-and-blog',
    '/jaab/configuration/feed': '/site/configuration/docs-and-blog',
    '/jaab/configuration/layout': '/site/guides/own-pages',
}

/** A page of JAAD or of JAAB, with its path below the section. */
const MERGED = /^\/jaa[db](\/.+)$/

/** Where the notes on each release are, breaking changes included. */
const RELEASES = 'https://github.com/jaamd/jaamd/releases'

/** Pages taken down. Old release notes and posts link to them, so their
 *  readers go to the release notes instead of a 404. */
export const RETIRED: string[] = [
    '/jaamd/upgrading',
    '/jaamd/advanced/frontmatter',
    '/jaad/upgrading',
    '/jaab/upgrading',
    '/jaad/upgrade/upgrading',
    '/jaad/upgrade/migrating',
]

/** The release notes, for a retired page or its Markdown; otherwise null. */
export function retiredTo(path: string): string | null {
    const page = path.endsWith('.md') ? path.slice(0, -'.md'.length) : path
    return RETIRED.includes(page) ? RELEASES : null
}

/** The new path of a moved page, of its Markdown or of its card, or null. */
export function movedTo(path: string): string | null {
    const file = /\.(?:md|png)$/.exec(path)?.[0] ?? ''
    const page = file ? path.slice(0, -file.length) : path

    const merged = MERGED.exec(page)
    const target = MOVED[page] ?? (merged ? `/site${merged[1]}` : null)
    if (!target) {
        return null
    }
    return file ? `${target}${file}` : `${target}/`
}

/** The response, varying on Accept besides whatever it already varies on. */
function withHeaders(response: Response, headers: Record<string, string> = {}): Response {
    const copy = new Response(response.body, response)
    for (const [name, value] of Object.entries(headers)) {
        copy.headers.set(name, value)
    }

    const vary = copy.headers.get('Vary')
    const varies = vary?.split(',').some((name) => {
        return ['accept', '*'].includes(name.trim().toLowerCase())
    })
    if (!varies) {
        copy.headers.append('Vary', 'Accept')
    }

    return copy
}

function markdownNotFound(url: URL): Response {
    // A path cannot hold a backtick: the URL parser percent-encodes it.
    const body = `# Not found\n\nNothing is published at \`${url.pathname}\`. The documentation index is ${url.origin}/llms.txt.\n`
    return new Response(body, { status: 404, headers: { 'Content-Type': MARKDOWN, Vary: 'Accept' } })
}

/** The same request, for another path on this site. `new URL(path, url)`
 *  would read a path starting with `//` as another host. */
function requestFor(request: Request, path: string): Request {
    const url = new URL(request.url)
    url.pathname = path
    url.search = ''
    return new Request(url, request)
}

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const url = new URL(request.url)
        const path = url.pathname.replace(/\/+$/, '') || '/'

        const retired = retiredTo(path)
        if (retired) {
            return Response.redirect(retired, 301)
        }

        const moved = movedTo(path)
        if (moved) {
            return Response.redirect(new URL(`${moved}${url.search}`, url).href, 301)
        }

        if (prefersMarkdown(request)) {
            const source = markdownPathFor(path, MARKDOWN_SOURCES)
            if (source) {
                const markdown = await env.ASSETS.fetch(requestFor(request, source))
                if (markdown.ok) {
                    return withHeaders(markdown, { 'Content-Type': MARKDOWN })
                }
            }
            const response = await env.ASSETS.fetch(request)
            return response.status === 404 ? markdownNotFound(url) : withHeaders(response)
        }

        return withHeaders(await env.ASSETS.fetch(request))
    },
}
