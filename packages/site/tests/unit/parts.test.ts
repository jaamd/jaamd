import type { BlogResolvedConfig } from '../../src/content/blog/config.ts'
import type { DocsResolvedConfig } from '../../src/content/docs/config.ts'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { notFoundPart, rootLlmsServer } from '../../src/integration.ts'
import { baseInside, hasProjectPage, pathInside, projectClashes, projectFileAt } from '../../src/setup/parts.ts'
import { resolveBlog, resolveDocs } from '../resolve.ts'

const docsAt = (routeBase: string, over: Partial<DocsResolvedConfig> = {}): DocsResolvedConfig => {
    return { ...resolveDocs({ routeBase }, tmpdir()), ...over }
}

const blogAt = (routeBase: string, over: Partial<BlogResolvedConfig> = {}): BlogResolvedConfig => {
    return { ...resolveBlog({ routeBase }, tmpdir()), ...over }
}

test('a base inside another is named from it, one that only starts alike is not inside', () => {
    assert.equal(baseInside('/blog', ''), 'blog')
    assert.equal(baseInside('/docs/news', '/docs'), 'news')
    assert.equal(baseInside('', '/blog'), null)
    assert.equal(baseInside('/blogroll', '/blog'), null)
})

test('the root llms files are the only writer at the root, the site otherwise', () => {
    assert.equal(rootLlmsServer({ docs: docsAt('/'), blog: null }), 'docs')
    assert.equal(rootLlmsServer({ docs: null, blog: blogAt('/') }), 'blog')
    assert.equal(rootLlmsServer({ docs: docsAt('/docs'), blog: null }), 'site')
    assert.equal(rootLlmsServer({ docs: docsAt('/'), blog: blogAt('/blog') }), 'site')
    assert.equal(rootLlmsServer({ docs: docsAt('/'), blog: blogAt('/blog', { llms: false }) }), 'docs')
    assert.equal(rootLlmsServer({ docs: docsAt('/', { llms: false }), blog: null }), null)
})

test('the 404 is of the part at the root, else of any with ready-made pages', () => {
    assert.equal(notFoundPart({ docs: docsAt('/'), blog: blogAt('/blog') }), 'docs')
    assert.equal(notFoundPart({ docs: docsAt('/docs'), blog: blogAt('/') }), 'blog')
    assert.equal(notFoundPart({ docs: docsAt('/docs'), blog: blogAt('/blog') }), 'docs')
    assert.equal(notFoundPart({ docs: docsAt('/', { pages: false }), blog: blogAt('/blog') }), 'blog')
    assert.equal(notFoundPart({ docs: null, blog: blogAt('/', { pages: false }) }), null)
})

const route = (pattern: string, origin: 'project' | 'external', entrypoint: string) => {
    return { pattern, origin, entrypoint, type: 'page' as const }
}

test('a project page on the route of a ready-made one is a clash, any other route is not', () => {
    const clashes = projectClashes(
        [
            route('/blog/', 'project', 'src/pages/blog/index.astro'),
            route('/blog/[...slug]', 'external', 'shell/blog/routes/post.astro'),
            route('/about', 'project', 'src/pages/about.astro'),
        ],
        { blog: ['/blog', '/blog/[...slug]'] },
    )
    assert.deepEqual(clashes, ['src/pages/blog/index.astro takes /blog/, a page of the blog'])
})

test('a page of the project at an address, or below it, is found', () => {
    const routes = [route('/blog/[...slug]', 'project', 'src/pages/blog/[...slug].astro')]
    assert.equal(hasProjectPage(routes, '/blog'), true)
    assert.equal(hasProjectPage(routes, ''), true)
    assert.equal(hasProjectPage(routes, '/docs'), false)
    assert.equal(hasProjectPage([route('/blog/x', 'external', 'x.astro')], '/blog'), false)
})

test("a project's own page, or a file in public, answers at a path", () => {
    const root = mkdtempSync(join(tmpdir(), 'jaamd-project-file-'))
    const srcDir = pathToFileURL(join(root, 'src/'))
    const publicDir = pathToFileURL(join(root, 'public/'))

    try {
        assert.equal(projectFileAt('404', ['astro', 'md'], srcDir), null)

        mkdirSync(join(root, 'src/pages'), { recursive: true })
        writeFileSync(join(root, 'src/pages/404.md'), '# Mine')
        assert.equal(projectFileAt('404', ['astro', 'md'], srcDir), join(root, 'src/pages/404.md'))

        mkdirSync(join(root, 'public'))
        writeFileSync(join(root, 'public/llms.txt'), '# Mine')
        assert.equal(projectFileAt('llms.txt', ['ts'], srcDir), null)
        assert.equal(projectFileAt('llms.txt', ['ts'], srcDir, publicDir), join(root, 'public/llms.txt'))
    } finally {
        rmSync(root, { recursive: true })
    }
})

// Docs pages and posts both stay out of the other's base by this rule.
test('a path is inside a reserved one when it is it or below it, not when it only starts alike', () => {
    assert.equal(pathInside(['guide', 'blog/first'], 'blog'), 'blog/first')
    assert.equal(pathInside(['blog'], 'blog'), 'blog')
    assert.equal(pathInside(['blogroll', 'blog-old/x'], 'blog'), undefined)
})
