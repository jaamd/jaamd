import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { parseConfig } from '../../../src/config.ts'
import { projectAt, resolveBlog, resolveIn } from '../../resolve.ts'

test('a misspelt option is named, with the one meant', () => {
    assert.throws(() => {
        return parseConfig({ title: 'Blog', blog: { perpage: 5 } } as never)
    }, /jaamd: unknown option blog\.perpage \(did you mean blog\.perPage\?\)\n {2}available in blog: dir/)
})

test('an invalid option names its key', () => {
    assert.throws(() => {
        return parseConfig({ title: 'Blog', blog: { perPage: 0 } })
    }, /jaamd: invalid configuration\n {2}blog\.perPage:/)
})

test('the default author must be in authors', () => {
    assert.throws(() => {
        return parseConfig({ title: 'Blog', blog: { author: 'ada' } })
    }, /jaamd: blog\.author is "ada", which authors does not list/)
})

test('the feed carries the last 20 posts, unless told how many or none', () => {
    assert.deepEqual(resolveBlog({}, '/').feed, { limit: 20 })
    assert.deepEqual(resolveBlog({ feed: { limit: 5 } }, '/').feed, { limit: 5 })
    assert.equal(resolveBlog({ feed: false }, '/').feed, null)
})

test('a site without an address has no feed', () => {
    const config = resolveIn(projectAt('/'), { title: 'Blog', blog: {} }, false)
    assert.equal(config.blog?.feed, null)
    assert.deepEqual(config.feeds, [])
})

/** A project with `files` below its root, removed after `check`. */
function withProject(files: string[], check: (root: string) => void): void {
    const root = mkdtempSync(join(tmpdir(), 'jaamd-blog-config-'))
    try {
        for (const file of files) {
            mkdirSync(dirname(join(root, file)), { recursive: true })
            writeFileSync(join(root, file), '# Post\n')
        }
        check(root)
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
}

test('two language directories below blogDir make the blog localised', () => {
    withProject(['blog/en/hello.md', 'blog/it/ciao.md'], (root) => {
        const config = resolveBlog({}, root, 'en')
        assert.deepEqual(
            config.locales.map((locale) => {
                return locale.code
            }),
            ['en', 'it'],
        )
        assert.equal(config.defaultLocale, 'en')
    })
})

test('a blog in one language keeps no languages, and its lang as written', () => {
    withProject(['blog/hello.md', 'blog/it/ciao.md'], (root) => {
        const config = resolveBlog({}, root, 'pt-BR')
        assert.deepEqual(config.locales, [])
        assert.equal(config.defaultLocale, 'pt-BR')
    })
})

test('once localised, an entry outside the language directories stops the build', () => {
    withProject(['blog/en/hello.md', 'blog/it/ciao.md', 'blog/index.md'], (root) => {
        assert.throws(() => {
            return resolveBlog({}, root, 'en')
        }, /^Error: jaamd: mixed blog tree\n {2}blog\/index\.md is not a locale, but en, it are\nMove every post, and the index\.md of the blog, under a language directory, or set blog\.locales: false\.$/)
    })
})

test('locales: false keeps directories that look like languages as directories of posts', () => {
    withProject(['blog/it/kubernetes.md', 'blog/id/passkeys.md'], (root) => {
        assert.throws(() => {
            return resolveBlog({}, root, 'en')
        }, /or set blog\.locales: false\.$/)

        const config = resolveBlog({ locales: false }, root, 'en')
        assert.deepEqual(config.locales, [])
    })
})

test('the blog directory is named without ./ or a trailing slash', () => {
    assert.equal(resolveBlog({ dir: './posts/' }, '/').dir, 'posts')
})
