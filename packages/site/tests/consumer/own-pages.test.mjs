import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { installedProject, lowestAstro, run } from '../../../../tests/consumer.mjs'
import { openBuild } from '../../../../tests/dist.mjs'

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

<html lang={meta.language}>
    <head>
        <title>{meta.title}</title>
        <Meta {...meta} />
    </head>
    <body><Content /></body>
</html>
`,
    'blog/hello.md': '---\ndate: 2026-11-22\n---\n\n# Hello\n\nFrom a project of its own.\n',
}

// pnpm: its strict layout hides what a package uses without depending on it.
test('a blog on its own pages builds in a pnpm project', () => {
    const project = installedProject('site', {
        files: FILES,
        dependencies: { astro: lowestAstro('site') },
        manager: 'pnpm',
    })
    run('npx', ['astro', 'build'], project)

    const post = openBuild(join(project, 'dist')).read('hello/index.html')
    assert.match(post, /<title>Hello \| Own pages<\/title>/)
    assert.match(post, /<link rel="canonical" href="https:\/\/example\.dev\/hello\/">/)
    assert.match(post, /From a project of its own\./)
})
