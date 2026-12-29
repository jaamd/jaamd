import assert from 'node:assert/strict'
import { test } from 'node:test'
import worker, { MOVED, movedTo, retiredTo } from '../worker.ts'

const FILES: Record<string, string> = {
    '/site/getting-started/installation/': '<html>installation</html>',
    '/site/getting-started/installation.md': '# Installation',
    '/site/overview.md': '# JAAD and JAAB',
    '/jaamd/overview.md': '# JAAMD',
    '/welcome.md': '# Welcome to JAAMD',
    '/search-index.json': '{}',
}

/** Every url the Worker asked the assets for. */
const fetched: string[] = []

const env = {
    ASSETS: {
        async fetch(input: Request | URL | string) {
            const url = new URL(input instanceof Request ? input.url : input)
            fetched.push(url.href)

            const body = FILES[url.pathname] ?? FILES[`${url.pathname}/`]
            if (body === undefined) {
                return new Response('<html>404</html>', { status: 404, headers: { 'Content-Type': 'text/html' } })
            }
            const type = url.pathname.endsWith('.json') ? 'application/json' : 'text/html'
            return new Response(body, { headers: { 'Content-Type': type, Vary: 'Accept-Encoding' } })
        },
    },
}

const get = (path: string, accept = 'text/html', method = 'GET') => {
    return worker.fetch(new Request(`https://docs.jaamd.org${path}`, { method, headers: { Accept: accept } }), env)
}

test('a browser gets the HTML page, varying on Accept as well', async () => {
    const response = await get('/site/getting-started/installation/', 'text/html,application/xhtml+xml,*/*;q=0.8')
    assert.equal(await response.text(), '<html>installation</html>')
    assert.equal(response.headers.get('Vary'), 'Accept-Encoding, Accept')
})

test('an agent asking for Markdown gets the page source', async () => {
    const response = await get('/site/getting-started/installation', 'text/markdown, text/html;q=0.5')
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8')
    assert.equal(await response.text(), '# Installation')
})

test('a HEAD request for Markdown is answered as Markdown', async () => {
    const response = await get('/site/getting-started/installation', 'text/markdown', 'HEAD')
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8')
})

test('a path that starts with // is looked up on this site, not on another host', async () => {
    fetched.length = 0
    await get('//evil.example/page', 'text/markdown')

    assert.ok(fetched.length > 0)
    assert.deepEqual(
        fetched.filter((url) => {
            return new URL(url).host !== 'docs.jaamd.org'
        }),
        [],
    )
})

test('the opening pages map to their own Markdown', async () => {
    assert.equal(await (await get('/', 'text/markdown')).text(), '# Welcome to JAAMD')
    assert.equal(await (await get('/jaamd/', 'text/markdown')).text(), '# JAAMD')
    assert.equal(await (await get('/site', 'text/markdown')).text(), '# JAAD and JAAB')
})

test('files keep their own type when Markdown is preferred', async () => {
    const response = await get('/search-index.json', 'text/markdown')
    assert.equal(response.headers.get('Content-Type'), 'application/json')
    assert.equal(await response.text(), '{}')
})

test('a missing page answers an agent in Markdown, its path as code', async () => {
    const response = await get('/site/missing', 'text/markdown')
    assert.equal(response.status, 404)
    assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8')
    assert.match(await response.text(), /^# Not found[\s\S]*`\/site\/missing`[\s\S]*\/llms\.txt/)
})

test('a moved page redirects to its new url, query kept', async () => {
    const response = await get('/jaad/configurations/structure/?q=x')
    assert.equal(response.status, 301)
    assert.equal(response.headers.get('Location'), 'https://docs.jaamd.org/site/getting-started/pages/?q=x')
})

test('the pages of JAAD and of JAAB keep their path below /site', () => {
    assert.equal(movedTo('/jaad/guides/search'), '/site/guides/search/')
    assert.equal(movedTo('/jaab/getting-started/posts'), '/site/getting-started/posts/')
    assert.equal(movedTo('/jaadx/guides/search'), null)
    assert.equal(movedTo('/site/guides/search'), null)
})

test('the Markdown and the card of a moved page redirect to the new ones', () => {
    assert.equal(movedTo('/jaad/markdown.md'), '/jaamd/getting-started/markdown.md')
    assert.equal(movedTo('/jaad/configurations/reference.md'), '/site/configuration/options.md')
    assert.equal(movedTo('/jaab/getting-started/posts.png'), '/site/getting-started/posts.png')
    assert.equal(movedTo('/jaamd/getting-started/markdown'), null)
})

test('a retired page, and its Markdown, redirect to the release notes', async () => {
    const response = await get('/jaad/upgrading/')
    assert.equal(response.status, 301)
    assert.equal(response.headers.get('Location'), 'https://github.com/jaamd/jaamd/releases')

    assert.equal(retiredTo('/jaamd/upgrading.md'), 'https://github.com/jaamd/jaamd/releases')
    assert.equal(retiredTo('/jaad/upgrade/migrating'), 'https://github.com/jaamd/jaamd/releases')
    assert.equal(retiredTo('/jaad/overview'), null)
})

test('no moved page points at another moved page', () => {
    for (const target of Object.values(MOVED)) {
        assert.equal(movedTo(target), null, target)
    }
})
