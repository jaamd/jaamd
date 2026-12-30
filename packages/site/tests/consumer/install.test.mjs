import assert from 'node:assert/strict'
import { join } from 'node:path'
import { before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { installedProject, lowestAstro, run } from '../../../../tests/consumer.mjs'
import { openBuild } from '../../../../tests/dist.mjs'

const FIXTURE = fileURLToPath(new URL('./fixture', import.meta.url))

/**
 * What only an install can break: transitive resolution, the closed list of
 * exports, sources shipped as they are. What the site does with the docs and
 * the posts is tested on the fixtures, in tests/build. With pnpm, whose strict
 * layout hides what a package uses without depending on it.
 */
describe('a pnpm project that installed the packed tarball', () => {
    let project
    let site
    let home

    before(() => {
        project = installedProject('site', {
            fixture: FIXTURE,
            dependencies: { astro: lowestAstro('site'), typescript: '^6.0.0' },
            manager: 'pnpm',
        })
        run('npx', ['astro', 'build'], project)
        site = openBuild(join(project, 'dist'))
        home = site.read('index.html')
    })

    test('the docs, the blog and the 404 are built', () => {
        for (const page of ['guides/deep-dive/index.html', 'blog/hello/index.html', '404.html']) {
            assert.ok(site.pages.includes(page), `${page} was not built`)
        }
    })

    // As strict as Astro's presets go: a project checks the sources with its own options.
    test('the published sources type-check under strictest', () => {
        run('npx', ['tsc', '--noEmit'], project)
    })

    test('the config reaches the head of the page', () => {
        assert.match(home, /<link rel="canonical" href="https:\/\/example\.dev\/">/)
        assert.match(home, /<meta name="consumer-probe" content="ok"/)
        // A missing social image is not advertised.
        assert.doesNotMatch(home, /property="og:image"/)
        assert.match(home, /name="twitter:card" content="summary"/)
    })

    test("a page of the project's own keeps its layout", () => {
        const about = site.read('about/index.html')
        assert.match(about, /<body data-site-layout>/)
        assert.doesNotMatch(about, /site-header/)
    })

    test('the styles of the shell and of JAAMD are in the page', () => {
        const css = site.cssOf('index.html')
        assert.match(css, /\.site-header\b/)
        assert.match(css, /\.jaamd-content\b/)
        assert.match(css, /var\(--shiki-light\)/)
    })

    test('src/jaamd.css comes after the tokens it overrides', () => {
        const css = site.cssOf('index.html')
        for (const token of ['--color-primary', '--site-content-width']) {
            const [first, last] = [css.indexOf(`${token}:`), css.lastIndexOf(`${token}:`)]
            assert.ok(first < last, `${token} is set once`)
        }
        assert.match(css.slice(css.lastIndexOf('--color-primary:')), /^--color-primary:\s*#3b5bdb/)
        assert.match(css.slice(css.lastIndexOf('--site-content-width:')), /^--site-content-width:\s*71rem/)
    })
})
