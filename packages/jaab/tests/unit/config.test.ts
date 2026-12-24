import type { ProjectPaths } from '@jaamd/site/paths.ts'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { siteOptionsOf } from '@jaamd/site/config.ts'
import { parseConfig, resolveConfig } from '../../src/config.ts'

/** A project with Astro's default directories below `root`. */
function projectAt(root: string): ProjectPaths {
    return { root, publicDir: join(root, 'public'), srcDir: join(root, 'src') }
}

test('a misspelt option is named, with the one meant', () => {
    assert.throws(() => {
        return parseConfig({ title: 'Blog', perpage: 5 } as never)
    }, /jaab: unknown option perpage \(did you mean perPage\?\)\n {2}available: title/)
})

test('an invalid option names its key', () => {
    assert.throws(() => {
        return parseConfig({ title: 'Blog', perPage: 0 })
    }, /jaab: invalid configuration\n {2}perPage:/)
})

test('the default author must be in authors', () => {
    assert.throws(() => {
        return parseConfig({ title: 'Blog', author: 'ada' })
    }, /jaab: author is "ada", which authors does not list/)
})

test("the site's options leave the blog's out", () => {
    const site = siteOptionsOf(parseConfig({ title: 'Blog', perPage: 5, routeBase: '/blog' }))
    assert.equal(site.title, 'Blog')
    assert.equal('perPage' in site, false)
    assert.equal('routeBase' in site, false)
})

test('the feed carries the last 20 posts, unless told how many or none', () => {
    const feedOf = (feed?: boolean | { limit: number }) => {
        return resolveConfig({ title: 'Blog', ...(feed === undefined ? {} : { feed }) }, projectAt('/')).blog.feed
    }
    assert.deepEqual(feedOf(), { limit: 20 })
    assert.deepEqual(feedOf({ limit: 5 }), { limit: 5 })
    assert.equal(feedOf(false), null)
})

/** A project with `files` below its root, removed after `check`. */
function withProject(files: string[], check: (root: string) => void): void {
    const root = mkdtempSync(join(tmpdir(), 'jaab-config-'))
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
        const config = resolveConfig({ title: 'Blog', lang: 'en' }, projectAt(root))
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
        const config = resolveConfig({ title: 'Blog', lang: 'pt-BR' }, projectAt(root))
        assert.deepEqual(config.locales, [])
        assert.equal(config.defaultLocale, 'pt-BR')
    })
})

test('once localised, an entry outside the language directories stops the build', () => {
    withProject(['blog/en/hello.md', 'blog/it/ciao.md', 'blog/index.md'], (root) => {
        assert.throws(() => {
            return resolveConfig({ title: 'Blog', lang: 'en' }, projectAt(root))
        }, /^Error: jaab: mixed blog tree\n {2}blog\/index\.md is not a locale, but en, it are\nMove every post, and the index\.md of the blog, under a language directory, or set locales: false\.$/)
    })
})

test('locales: false keeps directories that look like languages as directories of posts', () => {
    withProject(['blog/it/kubernetes.md', 'blog/id/passkeys.md'], (root) => {
        assert.throws(() => {
            return resolveConfig({ title: 'Blog', lang: 'en' }, projectAt(root))
        }, /or set locales: false\.$/)

        const config = resolveConfig({ title: 'Blog', lang: 'en', locales: false }, projectAt(root))
        assert.deepEqual(config.locales, [])
    })
})

test('the blog directory is named without ./ or a trailing slash', () => {
    assert.equal(resolveConfig({ title: 'Blog', blogDir: './posts/' }, projectAt('/')).blog.dir, 'posts')
})
