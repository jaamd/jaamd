import type { PartUrls } from '../../src/content/urls.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
    editUrl,
    fileHref,
    normaliseBasePath,
    pageHref,
    pageUrlsEndWithSlash,
    withDeploymentBase,
} from '../../src/content/urls.ts'

/** A part at `/docs`, in its default language, with no deployment base. */
const urls = (over: Partial<PartUrls> = {}): PartUrls => {
    return {
        base: '/docs',
        defaultLocale: 'en',
        locale: 'en',
        trailingSlash: false,
        deploymentBase: '/',
        ...over,
    }
}

test('base paths are normalised without a trailing slash', () => {
    assert.equal(normaliseBasePath('/'), '')
    assert.equal(normaliseBasePath('repo/'), '/repo')
    assert.equal(normaliseBasePath('/repo/docs/'), '/repo/docs')
})

test('a deployment base prefixes only root-relative urls', () => {
    assert.equal(withDeploymentBase('/', '/repo/'), '/repo/')
    assert.equal(withDeploymentBase('/guide', '/repo/'), '/repo/guide')
    assert.equal(withDeploymentBase('https://example.dev/a', '/repo/'), 'https://example.dev/a')
    assert.equal(withDeploymentBase('//cdn.example.dev/a', '/repo/'), '//cdn.example.dev/a')
    assert.equal(withDeploymentBase('#section', '/repo/'), '#section')
})

test('a page is below its part, the opening one at its address', () => {
    assert.equal(pageHref('guide', urls()), '/docs/guide')
    assert.equal(pageHref('', urls()), '/docs')
    assert.equal(pageHref('guide', urls({ base: '' })), '/guide')
    assert.equal(pageHref('', urls({ base: '' })), '/')
})

test('a language other than the default is below its code', () => {
    assert.equal(pageHref('guida', urls({ locale: 'it' })), '/docs/it/guida')
    assert.equal(pageHref('', urls({ locale: 'it' })), '/docs/it')
    assert.equal(pageHref('', urls({ base: '', locale: 'it' })), '/it')
    assert.equal(fileHref('rss.xml', urls({ locale: 'it' })), '/docs/it/rss.xml')
})

test('the deployment base comes before everything else', () => {
    const deployed = { deploymentBase: '/repo/' }
    assert.equal(pageHref('guida', urls({ ...deployed, locale: 'it' })), '/repo/docs/it/guida')
    assert.equal(pageHref('', urls({ ...deployed, base: '' })), '/repo/')
    assert.equal(fileHref('guide.md', urls(deployed)), '/repo/docs/guide.md')
})

test('pages end with a slash where Astro builds them so, files never do', () => {
    const slashed = { trailingSlash: true }
    assert.equal(pageHref('guide', urls(slashed)), '/docs/guide/')
    assert.equal(pageHref('', urls(slashed)), '/docs/')
    assert.equal(pageHref('', urls({ ...slashed, base: '' })), '/')
    assert.equal(fileHref('guide.md', urls(slashed)), '/docs/guide.md')
})

test("the slash follows Astro's trailingSlash and build format", () => {
    const astro = (trailingSlash: string, format: string) => {
        return { trailingSlash, build: { format } }
    }
    assert.equal(pageUrlsEndWithSlash(astro('ignore', 'directory')), true)
    assert.equal(pageUrlsEndWithSlash(astro('ignore', 'file')), false)
    assert.equal(pageUrlsEndWithSlash(astro('always', 'file')), true)
    assert.equal(pageUrlsEndWithSlash(astro('never', 'directory')), false)
})

test("a page's edit link fills :path, or else follows the base after one slash", () => {
    assert.equal(editUrl('https://cms.example/edit?file=:path', 'docs/a.md'), 'https://cms.example/edit?file=docs/a.md')

    const expected = 'https://github.com/o/r/edit/main/docs/a.md'
    assert.equal(editUrl('https://github.com/o/r/edit/main/docs', 'a.md'), expected)
    assert.equal(editUrl('https://github.com/o/r/edit/main/docs/', 'a.md'), expected)
})
