import type { SiteUserConfig } from '../../src/config.ts'
import type { AstroConfig } from 'astro'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { temporaryTree } from '../../../../tests/tree.ts'
import { entrypointOf, siteRoutes } from '../../src/setup/routes.ts'
import { projectAt, resolveIn } from '../resolve.ts'

interface RoutesOptions {
    /** The project's own files. */
    files?: string[]
    command?: string
    format?: string
}

/** The routes of a site with `options`: the file serving each, by pattern. */
const routesOf = (
    options: Omit<SiteUserConfig, 'title'>,
    { files = [], command = 'build', format = 'directory' }: RoutesOptions = {},
) => {
    const tree = files.map((file) => {
        return [file, '']
    })
    const root = temporaryTree(Object.fromEntries(tree))
    const astroConfig = {
        srcDir: pathToFileURL(join(root, 'src/')),
        publicDir: pathToFileURL(join(root, 'public/')),
        build: { format },
    } as AstroConfig

    const config = resolveIn(projectAt(root), { title: 'T', ...options })
    return Object.fromEntries(siteRoutes(config, astroConfig, command))
}

const BOTH = { docs: { routeBase: '/docs' }, blog: { routeBase: '/blog' }, ogImageRenderer: './card.ts' }

test('every route is served by a file of the package', () => {
    for (const file of Object.values(routesOf(BOTH))) {
        assert.ok(existsSync(entrypointOf(file)), file)
    }
})

test('without its ready-made pages, a part keeps every other file', () => {
    const removed = (options: Omit<SiteUserConfig, 'title'>) => {
        const routes = routesOf({ ...BOTH, ...options })
        return Object.keys(routesOf(BOTH)).filter((pattern) => {
            return !(pattern in routes)
        })
    }

    assert.deepEqual(removed({ docs: { routeBase: '/docs', pages: false } }), ['/docs/[...slug]'])
    assert.deepEqual(removed({ blog: { routeBase: '/blog', pages: false } }), ['/blog/[...index]', '/blog/[...slug]'])
})

test('llms: false keeps the Markdown of the docs, which their copy button fetches', () => {
    const routes = routesOf({ docs: { llms: false }, blog: { routeBase: '/blog', llms: false } })
    assert.ok('/[...slug].md' in routes)
    assert.ok(!('/blog/[...slug].md' in routes))
    assert.ok(!('/llms.txt' in routes))
})

test('the llms files at the root are the site, whichever part is there', () => {
    assert.equal(routesOf({ docs: {} })['/llms.txt'], 'content/routes/llms.txt.ts')
    assert.equal(routesOf(BOTH)['/llms.txt'], 'content/routes/llms.txt.ts')
})

test("one llms file of the project's stands for both, in public or as a route", () => {
    for (const file of ['public/llms.txt', 'src/pages/llms-full.txt.ts']) {
        const routes = routesOf({ docs: {} }, { files: [file] })
        assert.ok(!('/llms.txt' in routes) && !('/llms-full.txt' in routes), file)
    }
})

test('the 404 comes with the ready-made pages, unless the project has its own', () => {
    assert.ok('/404' in routesOf({ docs: { pages: false }, blog: { routeBase: '/blog' } }))
    assert.ok(!('/404' in routesOf({ docs: { pages: false } })))
    for (const file of ['src/pages/404.md', 'public/404.html']) {
        assert.ok(!('/404' in routesOf({ docs: {} }, { files: [file] })), file)
    }
    assert.ok('/404' in routesOf({ docs: {} }, { files: ['public/404/cat.png'] }))
})

// Written under its whole name, an alias is an endpoint: a sitemap lists pages alone.
test('an alias is written where the page it stands for would be', () => {
    assert.ok('/[...alias]/index.html' in routesOf({ docs: {} }))
    assert.ok('/[...alias].html' in routesOf({ docs: {} }, { format: 'file' }))
    assert.ok('/[...alias]' in routesOf({ docs: {} }, { command: 'dev' }))
})
