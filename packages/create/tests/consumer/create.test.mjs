/** Every template, built on the packed site. */

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { installedProject, run } from '../../../../tests/consumer.mjs'
import { openBuild } from '../../../../tests/dist.mjs'
import { TEMPLATES } from '../../templates.mjs'

const CLI = fileURLToPath(new URL('../../index.mjs', import.meta.url))

let parent

// They have the same dependencies: one install beside them serves all four.
before(() => {
    parent = installedProject('site', { dependencies: { astro: '^7.4.2' } })
})

/** Writes the project of a template, builds it and gives what it built. */
function buildTemplate(template) {
    run('node', [CLI, template, '--template', template, '--title', 'Scaffolded', '--no-install'], parent)

    const project = join(parent, template)
    run('npx', ['astro', 'build'], project)
    return openBuild(join(project, 'dist'))
}

test('docs: the documentation at the root', () => {
    const site = buildTemplate('docs')
    assert.deepEqual(site.pages.toSorted(), ['404.html', 'index.html', 'introduction/index.html'])

    const home = site.read('index.html')
    assert.match(home, /<title>Scaffolded<\/title>/)
    assert.match(home, /Write Markdown in <code>docs\/<\/code>/)
    // Until `site` is set, no address of the build machine takes its place.
    assert.doesNotMatch(home, /rel="canonical"|property="og:url"|localhost/)
})

test('site: a landing page of its own, and the documentation at /docs', () => {
    const site = buildTemplate('site')
    assert.deepEqual(site.pages.toSorted(), [
        '404.html',
        'docs/index.html',
        'docs/introduction/index.html',
        'index.html',
    ])

    const landing = site.read('index.html')
    assert.match(landing, /<title>Home \| Scaffolded<\/title>/)
    assert.match(landing, /href="\/docs\/"[^>]*>\s*Read the documentation/)
    assert.doesNotMatch(landing, /site-header/)
    for (const page of ['index.html', 'docs/index.html']) {
        assert.match(site.read(page), /rel="icon" href="\/favicon\.svg"/, page)
    }
})

test('blog: the posts at the root', () => {
    const site = buildTemplate('blog')
    assert.deepEqual(site.pages.toSorted(), ['404.html', 'hello-world/index.html', 'index.html'])
    assert.match(site.read('index.html'), /<title>Blog \| Scaffolded<\/title>[\s\S]*href="\/hello-world\/"/)
})

test('docs-blog: the documentation at the root, the posts at /blog', () => {
    const site = buildTemplate('docs-blog')
    assert.deepEqual(site.pages.toSorted(), [
        '404.html',
        'blog/hello-world/index.html',
        'blog/index.html',
        'index.html',
        'introduction/index.html',
    ])
    assert.match(site.read('index.html'), /href="\/blog\/"[^>]*>Blog</)
})

test('every guide AGENTS.md cites is installed with the site', () => {
    const agents = readFileSync(join(parent, Object.keys(TEMPLATES)[0], 'AGENTS.md'), 'utf8')
    const guides = [...agents.matchAll(/node_modules\/@jaamd\/site\/docs\/[\w./-]+\.md/g)].map((match) => {
        return match[0]
    })
    assert.ok(guides.length > 0)

    const missing = guides.filter((guide) => {
        return !existsSync(join(parent, guide))
    })
    assert.deepEqual(missing, [])
})
