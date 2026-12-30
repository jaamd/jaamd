import assert from 'node:assert/strict'
import { test } from 'node:test'
import { namedSlug, parseDocPath, slugPath, slugToTitle } from '../../../src/content/docs/model/ids.ts'

test('the number before a name is its order, and no part of its slug', () => {
    assert.deepEqual(parseDocPath('02-guides/03-advanced'), {
        slug: 'advanced',
        order: 3,
        chapter: 'guides',
        orderChapter: 2,
    })
    assert.equal(namedSlug('02-guides/03-advanced'), 'guides/advanced')
    assert.equal(namedSlug('02-guides/03-advanced', 'api'), 'api/guides/advanced')
})

test('a page without a number sorts last, a chapter without one says so', () => {
    assert.equal(parseDocPath('about').order, 999)
    assert.deepEqual(parseDocPath('guides/01-intro'), {
        slug: 'intro',
        order: 1,
        chapter: 'guides',
        orderChapter: undefined,
    })
})

test('a file is a slug segment by segment', () => {
    assert.equal(slugPath('03-markdown/08-Images & Videos.md'), '03-markdown/08-images--videos')
})

test('slugs become titles', () => {
    assert.equal(slugToTitle('getting-started'), 'Getting Started')
    assert.equal(slugToTitle('images--videos'), 'Images Videos')
    assert.equal(slugToTitle('api_reference'), 'Api Reference')
})
