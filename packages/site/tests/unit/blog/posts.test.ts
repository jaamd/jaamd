import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comparePosts, indexSlug, pageCount, pagePosts, postSlug } from '../../../src/content/blog/model/posts.ts'

test('a slug is the file name, without its date', () => {
    assert.equal(postSlug('2026-11-22-introducing-jaab.md'), 'introducing-jaab')
    assert.equal(postSlug('Hello World.md'), 'hello-world')
    assert.equal(postSlug('releases/2026-11-22-v1.md'), 'releases/v1')
})

test('a post with images beside it is named by its directory', () => {
    assert.equal(postSlug('2026-11-22-introducing-jaab/index.md'), 'introducing-jaab')
})

test("the blog's own index.md is no post", () => {
    assert.equal(postSlug('index.md'), null)
})

test('posts run newest first, and by slug at the same time', () => {
    const posts = [
        { slug: 'b', date: new Date('2026-11-20') },
        { slug: 'c', date: new Date('2026-11-22') },
        { slug: 'a', date: new Date('2026-11-20') },
    ]
    const slugs = posts.toSorted(comparePosts).map((post) => {
        return post.slug
    })
    assert.deepEqual(slugs, ['c', 'a', 'b'])
})

test('the index has a page even without posts, its first at its own address', () => {
    assert.equal(pageCount(0, 10), 1)
    assert.equal(pageCount(10, 10), 1)
    assert.equal(pageCount(11, 10), 2)

    assert.equal(indexSlug(1), '')
    assert.equal(indexSlug(2), 'page/2')

    assert.deepEqual(pagePosts([1, 2, 3, 4, 5], 1, 2), [1, 2])
    assert.deepEqual(pagePosts([1, 2, 3, 4, 5], 3, 2), [5])
})
