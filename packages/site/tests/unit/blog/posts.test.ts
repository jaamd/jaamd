import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { readPostFiles } from '../../../src/content/blog/model/frontmatter.ts'
import {
    comparePosts,
    formatPostDay,
    isBuiltPath,
    pageCount,
    pagePosts,
    parsePostDate,
    postErrors,
    postSlug,
    writtenDay,
    type PostFile,
    type PostLocales,
} from '../../../src/content/blog/model/posts.ts'

test('a slug is the file name, without its date prefix', () => {
    assert.equal(postSlug('2026-11-22-introducing-jaab.md'), 'introducing-jaab')
    assert.equal(postSlug('introducing-jaab.md'), 'introducing-jaab')
    assert.equal(postSlug('Hello World.md'), 'hello-world')
})

test('a post with images beside it is named by its directory', () => {
    assert.equal(postSlug('2026-11-22-introducing-jaab/index.md'), 'introducing-jaab')
})

test("the blog's own index.md is no post", () => {
    assert.equal(postSlug('index.md'), null)
})

test('a date is a day, or a time with its offset', () => {
    assert.equal(parsePostDate('2026-11-22')?.toISOString(), '2026-11-22T00:00:00.000Z')
    assert.equal(parsePostDate('2026-11-22T09:30:00+01:00')?.toISOString(), '2026-11-22T08:30:00.000Z')
    assert.equal(parsePostDate(new Date('2026-11-22'))?.toISOString(), '2026-11-22T00:00:00.000Z')
    assert.equal(parsePostDate(new Date('not a day')), null)
})

test('a time without an offset, or words, are no date', () => {
    assert.equal(parsePostDate('2026-11-22T09:30'), null)
    assert.equal(parsePostDate('Nov 22, 2026'), null)
    assert.equal(parsePostDate('2026-13-45'), null)
    // `Date` would roll it over to March 2.
    assert.equal(parsePostDate('2026-02-30'), null)
    assert.equal(parsePostDate(20261122), null)
})

test('a post is dated the day it is written on, whatever the offset', () => {
    assert.equal(writtenDay('2026-11-23T00:30:00+01:00'), '2026-11-23')
    assert.equal(writtenDay('2026-11-22'), '2026-11-22')
    assert.equal(writtenDay(new Date('2026-11-22')), '2026-11-22')
    assert.equal(writtenDay('2026-02-30'), null)
})

test('a day reads the same in every zone', (t) => {
    // West of Greenwich, the midnight a day starts at in UTC is still the day before.
    const zone = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    t.after(() => {
        if (zone === undefined) {
            delete process.env.TZ
        } else {
            process.env.TZ = zone
        }
    })

    assert.equal(formatPostDay('2026-11-22', 'en'), 'Nov 22, 2026')
    assert.equal(formatPostDay('2026-11-22', 'it'), '22 nov 2026')
})

const ordered = (posts: { slug: string; day: string; date: Date }[]) => {
    return posts.toSorted(comparePosts).map((post) => {
        return post.slug
    })
}

test('posts run newest first, and by slug on the same day', () => {
    const posts = [
        { slug: 'b', day: '2026-11-20', date: new Date('2026-11-20') },
        { slug: 'c', day: '2026-11-22', date: new Date('2026-11-22') },
        { slug: 'a', day: '2026-11-20', date: new Date('2026-11-20') },
    ]
    assert.deepEqual(ordered(posts), ['c', 'a', 'b'])
})

test('posts run by the day they show, then by time within it', () => {
    // Late on the 21st in New York is already the 22nd in UTC: it still shows,
    // and so sorts, as the 21st.
    const posts = [
        { slug: 'evening', day: '2026-11-21', date: new Date('2026-11-21T23:30:00-05:00') },
        { slug: 'next-day', day: '2026-11-22', date: new Date('2026-11-22') },
        { slug: 'morning', day: '2026-11-21', date: new Date('2026-11-21T08:00:00-05:00') },
    ]
    assert.deepEqual(ordered(posts), ['next-day', 'evening', 'morning'])
})

test('the index has one page even without posts, and slices the rest', () => {
    assert.equal(pageCount(0, 10), 1)
    assert.equal(pageCount(10, 10), 1)
    assert.equal(pageCount(11, 10), 2)
    assert.deepEqual(pagePosts([1, 2, 3, 4, 5], 2, 2), [3, 4])
    assert.deepEqual(pagePosts([1, 2, 3, 4, 5], 3, 2), [5])
})

const post = (file: string, data: Record<string, unknown> = {}): PostFile => {
    return { file: `blog/${file}`, slug: postSlug(file)!, data: { date: '2026-11-22', ...data } }
}

const errorsOf = (posts: PostFile[]) => {
    return postErrors(posts)
}

test("errors name each address below the blog's own base", () => {
    const errors = postErrors([post('2026-01-01-hello.md'), post('hello.md', { aliases: ['page'] })], '/blog')
    assert.ok(
        errors.includes(
            'blog/2026-01-01-hello.md and blog/hello.md are both served at /blog/hello. Rename one of them.',
        ),
    )
    assert.ok(errors.includes("blog/hello.md has the alias /blog/page, a route of the blog's own. Remove it."))
})

test("a post named index would take the index's social card", () => {
    const [error] = errorsOf([post('2026-01-01-index.md')])
    assert.equal(
        error,
        "blog/2026-01-01-index.md would be served at /index, a route of the blog's own. Rename the file.",
    )
})

test('well-formed posts pass', () => {
    const posts = [post('a.md', { authors: ['luca'], aliases: ['/old-a/'] }), post('b.md')]
    assert.deepEqual(errorsOf(posts), [])
})

test('a missing or wrong date says how to write one', () => {
    const [missing] = errorsOf([post('a.md', { date: undefined })])
    assert.match(missing, /blog\/a\.md has no date\. Add one to its frontmatter, as date: 2026-11-22\./)

    const [wrong] = errorsOf([post('a.md', { date: 'yesterday' })])
    assert.match(wrong, /blog\/a\.md has the date "yesterday", which is not one\. Write a day/)
})

test('two posts on one slug name both files', () => {
    const [error] = errorsOf([post('2026-01-01-hello.md'), post('hello/index.md')])
    assert.match(error, /blog\/2026-01-01-hello\.md and blog\/hello\/index\.md are both served at \/hello/)
})

test("a post or an alias on one of the blog's routes is refused", () => {
    const [slug] = errorsOf([post('page.md')])
    assert.match(slug, /blog\/page\.md would be served at \/page, a route of the blog's own/)

    const [alias] = errorsOf([post('a.md', { aliases: ['page/2'] })])
    assert.match(alias, /blog\/a\.md has the alias \/page\/2, a route of the blog's own/)
})

test("an empty slug or alias would take the blog's index", () => {
    const [slug] = errorsOf([{ file: 'blog/!!!.md', slug: '', data: { date: '2026-11-22' } }])
    assert.match(slug, /blog\/!!!\.md would be served as the blog's index/)

    const [alias] = errorsOf([post('a.md', { aliases: ['/'] })])
    assert.match(alias, /blog\/a\.md has the alias \/, the blog's index/)
})

test("an alias on another post's address is refused, wherever that post comes", () => {
    const [error] = errorsOf([post('a.md', { aliases: ['/b/'] }), post('b.md')])
    assert.match(error, /blog\/a\.md has the alias \/b, which is where blog\/b\.md is served/)
})

// ── Languages ────────────────────────────────────────────────────────────────

test("each language's posts are read with it, and its own index.md is no post", () => {
    const root = mkdtempSync(join(tmpdir(), 'jaab-posts-'))
    try {
        for (const file of ['blog/en/index.md', 'blog/en/hello.md', 'blog/pt-BR/index.md', 'blog/pt-BR/ola/index.md']) {
            mkdirSync(dirname(join(root, file)), { recursive: true })
            writeFileSync(join(root, file), '---\ndate: 2026-11-22\n---\n')
        }

        const posts = readPostFiles(join(root, 'blog'), root, ['en', 'pt-br'])
        assert.deepEqual(
            posts.map(({ file, locale, slug }) => {
                return { file, locale, slug }
            }),
            [
                { file: 'blog/en/hello.md', locale: 'en', slug: 'hello' },
                { file: 'blog/pt-BR/ola/index.md', locale: 'pt-br', slug: 'ola' },
            ],
        )
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
})

test('a language left out of a pinned list, and hidden entries, are not read', () => {
    const root = mkdtempSync(join(tmpdir(), 'jaab-posts-'))
    try {
        const files = ['blog/en/hello.md', 'blog/en/.drafts/draft.md', 'blog/fr/index.md', 'blog/fr/bonjour.md']
        for (const file of files) {
            mkdirSync(dirname(join(root, file)), { recursive: true })
            writeFileSync(join(root, file), '---\ndate: 2026-11-22\n---\n')
        }

        const posts = readPostFiles(join(root, 'blog'), root, ['en', 'it'])
        assert.deepEqual(
            posts.map(({ file }) => {
                return file
            }),
            ['blog/en/hello.md'],
        )
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
})

test('a blog in one language builds every path, a localised one its languages only', () => {
    assert.equal(isBuiltPath('fr/bonjour.md', []), true)
    assert.equal(isBuiltPath('it/ciao.md', ['en', 'it']), true)
    assert.equal(isBuiltPath('fr/bonjour.md', ['en', 'it']), false)
})

const LOCALES: PostLocales = { defaultLocale: 'en', prefixed: ['it'] }

const localised = (locale: string, file: string, data: Record<string, unknown> = {}): PostFile => {
    return { ...post(`${locale}/${file}`, data), locale, slug: postSlug(file)! }
}

test('one slug in two languages is two addresses, the default without a prefix', () => {
    const posts = [localised('en', 'hello.md'), localised('it', 'hello.md')]
    assert.deepEqual(postErrors(posts, '/blog', LOCALES), [])

    const [twice] = postErrors([...posts, localised('it', '2026-01-01-hello.md')], '/blog', LOCALES)
    assert.match(twice, /blog\/it\/hello\.md and blog\/it\/2026-01-01-hello\.md are both served at \/blog\/it\/hello\./)
})

test("an alias is below its post's language", () => {
    const [error] = postErrors(
        [localised('it', 'nuovo.md', { aliases: ['page'] }), localised('it', 'vecchio.md', { aliases: ['/nuovo/'] })],
        '',
        LOCALES,
    )
    assert.match(error, /blog\/it\/nuovo\.md has the alias \/it\/page, a route of the blog's own/)
    assert.ok(
        postErrors([localised('it', 'a.md', { aliases: ['/b/'] }), localised('it', 'b.md')], '', LOCALES).some(
            (message) => {
                return message.includes('has the alias /it/b, which is where blog/it/b.md is served')
            },
        ),
    )
})

test("a default-language post may not take another language's prefix", () => {
    const [slug] = postErrors([localised('en', 'it/notes.md')], '', LOCALES)
    assert.match(slug, /blog\/en\/it\/notes\.md would be served at \/it\/notes, a route of the blog's own/)

    const [alias] = postErrors([localised('en', 'a.md', { aliases: ['it'] })], '', LOCALES)
    assert.match(alias, /blog\/en\/a\.md has the alias \/it, a route of the blog's own/)

    // Below its own prefix, the code of the default language is a slug like any other.
    assert.deepEqual(postErrors([localised('it', 'en.md')], '', LOCALES), [])
})

test('two posts of one language pairing as the same key name both files', () => {
    const [error] = postErrors(
        [localised('it', 'setup.md'), localised('it', 'installazione.md', { translationKey: 'setup' })],
        '',
        LOCALES,
    )
    assert.match(
        error,
        /blog\/it\/setup\.md and blog\/it\/installazione\.md both pair with their translations as "setup"/,
    )

    // Across languages, a key is what pairs them.
    const paired = [localised('en', 'setup.md'), localised('it', 'installazione.md', { translationKey: 'setup' })]
    assert.deepEqual(postErrors(paired, '', LOCALES), [])
})
