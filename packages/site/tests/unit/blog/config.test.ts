import assert from 'node:assert/strict'
import { test } from 'node:test'
import { temporaryTree } from '../../../../../tests/tree.ts'
import { projectAt, resolveBlog, resolveIn } from '../../resolve.ts'

test('the feed carries the last 20 posts, unless told how many or none', () => {
    assert.deepEqual(resolveBlog({}, '/project').feed, { limit: 20 })
    assert.deepEqual(resolveBlog({ feed: { limit: 5 } }, '/project').feed, { limit: 5 })
    assert.equal(resolveBlog({ feed: false }, '/project').feed, null)
})

test('a site without an address has no feed: its links would lead nowhere', () => {
    const config = resolveIn(projectAt('/project', { hasSite: false }), { title: 'Blog', blog: {} })
    assert.equal(config.blog?.feed, null)
    assert.deepEqual(config.feeds, [])
})

test('a localised blog has a feed for each language, the default one without its code', () => {
    const root = temporaryTree({ 'blog/en/hello.md': '# Hello', 'blog/pt-BR/ola.md': '# Olá' })
    const { feeds } = resolveIn(projectAt(root), { title: 'Blog', blog: { routeBase: '/blog' } })
    assert.deepEqual(feeds, [
        { title: 'Blog', path: '/blog/rss.xml', language: 'en' },
        { title: 'Blog', path: '/blog/pt-br/rss.xml', language: 'pt-BR' },
    ])
})
