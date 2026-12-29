import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { ASTRO, cleanupTemporaryDirectories, jaamdOverride, packPackage, run, temporaryDirectory } from './helpers.mjs'

const PKG = fileURLToPath(new URL('../..', import.meta.url))

const FILES = {
    'astro.config.mjs': `import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [site({ title: 'Own pages', blog: { pages: false } })],
})
`,
    'src/content.config.ts': "export { collections } from '@jaamd/site/collections'\n",
    'src/pages/[...slug].astro': `---
import { getPost, postPaths } from '@jaamd/site/blog'
import Meta from '@jaamd/site/Meta.astro'

export const getStaticPaths = postPaths

const { Content, meta } = await getPost(Astro.props.post)
---

<html lang={meta.head.language}>
    <head>
        <title>{meta.head.title}</title>
        <Meta {...meta} />
    </head>
    <body><Content /></body>
</html>
`,
    'blog/hello.md': '---\ndate: 2026-11-22\n---\n\n# Hello\n\nFrom a project of its own.\n',
}

// pnpm: its strict layout hides what a package uses without depending on it.
describe('a blog on its own pages in a pnpm project', () => {
    let project

    before(() => {
        project = temporaryDirectory('jaamd-own-pages-')
        for (const [path, content] of Object.entries(FILES)) {
            const file = join(project, path)
            mkdirSync(dirname(file), { recursive: true })
            writeFileSync(file, content)
        }

        const manifest = {
            name: 'own-pages-test',
            private: true,
            type: 'module',
            dependencies: { astro: ASTRO, '@jaamd/site': packPackage(PKG) },
        }
        writeFileSync(join(project, 'package.json'), JSON.stringify(manifest))

        const overrides = Object.entries(jaamdOverride()).map(([name, spec]) => {
            return `  '${name}': '${spec}'\n`
        })
        writeFileSync(
            join(project, 'pnpm-workspace.yaml'),
            `allowBuilds:\n  esbuild: true\noverrides:\n${overrides.join('')}`,
        )

        run('pnpm', ['install', '--config.minimum-release-age=0'], project)
        run('pnpm', ['exec', 'astro', 'build'], project)
    })

    after(cleanupTemporaryDirectories)

    test('the methods and Meta build its pages', () => {
        const post = readFileSync(join(project, 'dist/hello/index.html'), 'utf8')
        assert.match(post, /<title>Hello \| Own pages<\/title>/)
        assert.match(post, /<link rel="canonical" href="https:\/\/example\.dev\/hello\/">/)
        assert.match(post, /From a project of its own\./)
    })
})
