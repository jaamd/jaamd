import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { localDay, newPost, parseArgs, writePost } from '../../../bin/new-post.mjs'

const cwd = mkdtempSync(join(tmpdir(), 'jaab-new-'))
// Midday, so the day is the same in every zone the tests may run in.
const TODAY = new Date('2026-11-26T12:00:00Z')

after(() => {
    rmSync(cwd, { recursive: true, force: true })
})

test('a post is named after its title, and dated today', () => {
    const post = newPost(parseArgs(['new', 'Introducing JAAB: a blog']), cwd, TODAY)
    assert.equal(post.file, join(cwd, 'blog', 'introducing-jaab-a-blog.md'))
    assert.equal(post.source, '---\ntitle: "Introducing JAAB: a blog"\ndate: 2026-11-26\n---\n\n')
})

test('--dir makes a directory for the images beside the post', () => {
    const post = newPost(parseArgs(['new', 'Photos', '--dir', '--blog-dir', 'posts']), cwd, TODAY)
    assert.equal(post.file, join(cwd, 'posts', 'photos', 'index.md'))
})

test('an existing post is left alone', () => {
    const post = newPost(parseArgs(['new', 'Twice']), cwd, TODAY)
    assert.equal(writePost(post, cwd), 'Wrote blog/twice.md')
    assert.equal(readFileSync(post.file, 'utf8'), post.source)
    assert.throws(() => {
        return writePost(post, cwd)
    }, /blog\/twice\.md already exists/)
})

// The build would stop on two posts served at one url.
test('a title whose url a post already has is refused, dated or in a directory', () => {
    const blogDir = join('taken', 'blog')
    mkdirSync(join(cwd, blogDir, 'photos'), { recursive: true })
    writeFileSync(join(cwd, blogDir, '2026-11-23-oxlint.md'), '')
    writeFileSync(join(cwd, blogDir, 'photos', 'index.md'), '')
    mkdirSync(join(cwd, blogDir, 'notes'))

    assert.throws(() => {
        return newPost(parseArgs(['new', 'Oxlint', '--blog-dir', blogDir]), cwd, TODAY)
    }, /taken\/blog\/2026-11-23-oxlint\.md has that url already/)
    assert.throws(() => {
        return newPost(parseArgs(['new', 'Photos', '--blog-dir', blogDir]), cwd, TODAY)
    }, /taken\/blog\/photos has that url already/)
    // A directory without an index.md holds posts of its own: it is no post.
    assert.equal(
        newPost(parseArgs(['new', 'Notes', '--blog-dir', blogDir]), cwd, TODAY).file,
        join(cwd, blogDir, 'notes.md'),
    )
})

test('without a title, or with two, it says how to call it', () => {
    assert.match(parseArgs(['new']).error, /^Usage: jaab new/)
    assert.match(parseArgs(['publish']).error, /^Usage: jaab new/)
    assert.match(parseArgs(['new', 'Hello', 'world']).error, /one title only: quote it, as jaab new "Hello world"/)
    assert.match(parseArgs(['new', 'Hello', '--draft']).error, /Unknown option '--draft'/)
    assert.match(parseArgs(['new', 'Hello', '--blog-dir', '']).error, /--blog-dir needs a directory/)
})

test("a post is dated the author's day, not UTC's", (t) => {
    // Kiritimati is UTC+14: its first hours of a day are the day before in UTC.
    const zone = process.env.TZ
    process.env.TZ = 'Pacific/Kiritimati'
    t.after(() => {
        if (zone === undefined) {
            delete process.env.TZ
        } else {
            process.env.TZ = zone
        }
    })

    assert.equal(localDay(new Date('2026-11-27T00:30:00+14:00')), '2026-11-27')
})

test('--lang puts the post in its language directory, as written on disk', () => {
    const blogDir = join('multi', 'blog')
    mkdirSync(join(cwd, blogDir, 'en'), { recursive: true })
    mkdirSync(join(cwd, blogDir, 'pt-BR'), { recursive: true })

    const post = newPost(parseArgs(['new', 'Ola mundo', '--lang', 'pt-br', '--blog-dir', blogDir]), cwd, TODAY)
    assert.equal(post.file, join(cwd, blogDir, 'pt-BR', 'ola-mundo.md'))

    const added = newPost(parseArgs(['new', 'Ciao', '--lang', 'it', '--blog-dir', blogDir]), cwd, TODAY)
    assert.equal(added.file, join(cwd, blogDir, 'it', 'ciao.md'))
})

test('a blog in several languages needs --lang', () => {
    const blogDir = join('needs-lang', 'blog')
    mkdirSync(join(cwd, blogDir, 'en'), { recursive: true })
    mkdirSync(join(cwd, blogDir, 'it'), { recursive: true })

    assert.throws(() => {
        return newPost(parseArgs(['new', 'Hello', '--blog-dir', blogDir]), cwd, TODAY)
    }, /holds language directories only \(en, it\)\. Add --lang with the post's language\./)
    assert.match(parseArgs(['new', 'Hello', '--lang']).error, /'--lang <value>' argument missing/)
    assert.match(parseArgs(['new', 'Hello', '--lang', 'italian']).error, /--lang needs a language code/)
    // Shaped like a code, but no language: a typo would make a directory the build refuses.
    assert.match(parseArgs(['new', 'Hello', '--lang', 'iy']).error, /--lang needs a language code/)
})

test('two-letter directories that are no language are topics, not languages', () => {
    const blogDir = join('topics', 'blog')
    mkdirSync(join(cwd, blogDir, 'js'), { recursive: true })
    mkdirSync(join(cwd, blogDir, 'go'), { recursive: true })

    const post = newPost(parseArgs(['new', 'Hello', '--blog-dir', blogDir]), cwd, TODAY)
    assert.equal(post.file, join(cwd, blogDir, 'hello.md'))
})

test('one language directory alone is a localised blog too, and needs --lang', () => {
    const blogDir = join('one-language', 'blog')
    mkdirSync(join(cwd, blogDir, 'en'), { recursive: true })

    assert.throws(() => {
        return newPost(parseArgs(['new', 'Hello', '--blog-dir', blogDir]), cwd, TODAY)
    }, /holds language directories only \(en\)\. Add --lang/)
})

test('directories beside posts are directories of posts, whatever their names', () => {
    // Named like languages: a post beside them still makes them directories of posts.
    const blogDir = join('mixed', 'blog')
    mkdirSync(join(cwd, blogDir, 'en'), { recursive: true })
    mkdirSync(join(cwd, blogDir, 'it'), { recursive: true })
    writeFileSync(join(cwd, blogDir, 'hello.md'), '')

    const post = newPost(parseArgs(['new', 'Generics', '--blog-dir', blogDir]), cwd, TODAY)
    assert.equal(post.file, join(cwd, blogDir, 'generics.md'))
})
