import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blogFileHref, blogPageHref, indexPageHref } from '../../../src/content/blog/urls.ts'

test('a post is below the mount, with the slash Astro builds', () => {
    assert.equal(blogPageHref('hello', { base: '/blog', trailingSlash: true }), '/blog/hello/')
    assert.equal(blogPageHref('hello', { base: '', trailingSlash: false }), '/hello')
    assert.equal(blogPageHref('', { base: '' }), '/')
})

test('the first index page is the index itself', () => {
    const urls = { base: '/blog', trailingSlash: true }
    assert.equal(indexPageHref(1, urls), '/blog/')
    assert.equal(indexPageHref(2, urls), '/blog/page/2/')
})

test('files take the deployment base, and no slash', () => {
    assert.equal(blogFileHref('rss.xml', { base: '/blog', deploymentBase: '/repo/' }), '/repo/blog/rss.xml')
})

test('a language other than the default is below its code', () => {
    const urls = { base: '/blog', defaultLocale: 'en', trailingSlash: true }
    assert.equal(blogPageHref('hello', { ...urls, locale: 'en' }), '/blog/hello/')
    assert.equal(blogPageHref('ciao', { ...urls, locale: 'it' }), '/blog/it/ciao/')
    assert.equal(indexPageHref(1, { ...urls, locale: 'it' }), '/blog/it/')
    assert.equal(indexPageHref(2, { ...urls, locale: 'it' }), '/blog/it/page/2/')
    assert.equal(blogFileHref('rss.xml', { base: '', defaultLocale: 'en', locale: 'it' }), '/it/rss.xml')
})
