import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { installedProject, lowestAstro, run } from '../../../../tests/consumer.mjs'
import { filesIn, openBuild } from '../../../../tests/dist.mjs'

const FIXTURE = fileURLToPath(new URL('./fixture', import.meta.url))
const DOCS = fileURLToPath(new URL('../../docs', import.meta.url))
const CORE_STYLES = fileURLToPath(new URL('../../../core/dist', import.meta.url))

// pnpm: strict layout, so `@jaamd/core` is reachable only through `@jaamd/astro`.
describe('a pnpm project that installed the packed tarballs', () => {
    let project
    let site
    let html

    before(() => {
        project = installedProject('astro', {
            fixture: FIXTURE,
            dependencies: { astro: lowestAstro('astro') },
            manager: 'pnpm',
        })
        run('npx', ['astro', 'build'], project)
        site = openBuild(join(project, 'dist'))
        html = site.read('index.html')
    })

    test('the plugins ran', () => {
        assert.match(html, /class="markdown-alert markdown-alert-note"/)
        assert.match(html, /class="jaamd-table-wrapper"/)
        assert.match(html, /<h2 id="setup">Setup<a class="jaamd-heading-link" href="#setup"/)
    })

    test('the labels reach the build and the client script', () => {
        assert.match(html, /aria-label="Lien vers la section: Setup"/)

        const [, script] = html.match(/<script type="module" src="\/([^"]+)"/)
        assert.match(site.read(script), /Lien vers la section/)
    })

    test('the only copy of @astrojs/markdown-satteri is the one Astro installs', () => {
        const copies = readdirSync(join(project, 'node_modules/.pnpm')).filter((directory) => {
            return directory.startsWith('@astrojs+markdown-satteri@')
        })
        assert.equal(copies.length, 1, copies.join(', '))
    })

    test('the documentation is installed with the package', () => {
        const missing = filesIn(DOCS).filter((file) => {
            return !existsSync(join(project, 'node_modules/@jaamd/astro/docs', file))
        })
        assert.deepEqual(missing, [])
    })

    // Injected by the integration, imported by <MarkdownContent> and by the page.
    test('each stylesheet reaches the page once', () => {
        const css = site.cssOf('index.html')
        for (const [file, marker] of [
            ['styles.css', /\.jaamd-heading-link \{/g],
            ['default.css', /--jaamd-bg:/g],
        ]) {
            const source = readFileSync(join(CORE_STYLES, file), 'utf8')
            assert.equal(css.match(marker)?.length, source.match(marker).length, file)
        }
    })
})
