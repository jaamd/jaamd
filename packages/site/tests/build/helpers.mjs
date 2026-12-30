/** Sites built by the tests, each with the files and the options it is about. */

import assert from 'node:assert/strict'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'astro'
import { openBuild } from '../../../../tests/dist.mjs'
import { temporaryTree } from '../../../../tests/tree.ts'
import jaamdSite from '../../src/index.ts'

export const SITE = 'https://example.dev'

const FIXTURE = fileURLToPath(new URL('../fixture-docs', import.meta.url))

/** A project with `files`, by path from its root: `../` leads beside it. Inside
 *  a fixture, whose node_modules hold astro and @jaamd/site. */
export function project(files) {
    const sources = {
        'src/content.config.ts': "export { collections } from '@jaamd/site/collections'\n",
        ...files,
    }
    const tree = Object.entries(sources).map(([path, content]) => {
        return [join('site', path), content]
    })
    return join(temporaryTree(Object.fromEntries(tree), FIXTURE), 'site')
}

/** Astro's config for the project at `root`, with `options` for site(). */
export function configOf(root, options, astro = {}) {
    return {
        root,
        configFile: false,
        logLevel: 'silent',
        site: SITE,
        integrations: [jaamdSite({ title: 'Site', ...options })],
        ...astro,
    }
}

/** The build of a project with `files` and `options` for site(). */
export async function buildSite(files, options, astro) {
    const root = project(files)
    await build(configOf(root, options, astro))

    const dist = join(root, 'dist')
    return { dist, ...openBuild(dist) }
}

/** The page's JSON-LD, parsed; fails when it has none. */
export function jsonLdOf(html) {
    const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    assert.ok(block, 'no JSON-LD')
    return JSON.parse(block[1])
}

/** The content of the first `<meta>` with the name or the property `key`; null when there is none. */
export function metaOf(html, key) {
    return html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1] ?? null
}
