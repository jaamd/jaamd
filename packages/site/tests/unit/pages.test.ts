import type { ContentPage } from '../../src/content/pages.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeLocale } from '../../src/content/locales.ts'
import { assertDistinct, pageAlternates, pagesIn } from '../../src/content/pages.ts'
import { partUrls } from '../../src/content/urls.ts'

/** A page at `path`, in English unless told otherwise. */
const pageAt = (path: string, more: Partial<ContentPage> = {}): ContentPage => {
    return {
        slug: path,
        path,
        aliases: [],
        locale: 'en',
        translationKey: path,
        title: path,
        description: null,
        authors: [],
        readingTime: 1,
        href: `/${path}/`,
        markdownHref: null,
        editHref: null,
        entry: { id: `${path}.md`, filePath: `docs/${path}.md`, data: {} },
        ...more,
    }
}

test('a language is asked for as its directory or as its code', () => {
    const page = pageAt('pt-br/ola', { locale: 'pt-br' })
    assert.deepEqual(pagesIn([page, pageAt('hello')], 'pt-BR'), [page])
    assert.deepEqual(pagesIn([page, pageAt('hello')], 'pt-br'), [page])
})

test('two pages at one address stop the build, an alias included', () => {
    assert.doesNotThrow(() => {
        assertDistinct([pageAt('a', { aliases: ['old-a'] }), pageAt('b')])
    })
    assert.throws(() => {
        const twin = pageAt('a')
        twin.entry.filePath = 'docs/01-a.md'
        assertDistinct([pageAt('a'), twin])
    }, /jaamd: docs\/a\.md and docs\/01-a\.md are both served at \/a\. Rename a file, or remove an alias\./)
    assert.throws(() => {
        assertDistinct([pageAt('a', { aliases: ['b'] }), pageAt('b')])
    }, /docs\/a\.md and docs\/b\.md are both served at \/b/)
})

test('two pages of one language with one translationKey stop the build', () => {
    const italian = pageAt('it/a', { locale: 'it', translationKey: 'a' })
    assert.doesNotThrow(() => {
        assertDistinct([pageAt('a'), italian])
    })
    assert.throws(() => {
        assertDistinct([pageAt('a'), italian, pageAt('b', { translationKey: 'a' })])
    }, /jaamd: docs\/a\.md and docs\/b\.md are both the page "a" of one language\./)
})

test('a page leads to its translation, or to the page a language without one opens with', () => {
    const urls = partUrls({ base: '/docs', defaultLocale: 'en', trailingSlash: true }, '/')
    const page = pageAt('setup')
    const translation = pageAt('it/installazione', { locale: 'it', translationKey: 'setup' })
    const locales = ['en', 'it', 'fr'].map(describeLocale)

    const alternates = pageAlternates(page, [page, translation], locales, urls)
    assert.deepEqual(
        alternates.map(({ locale, href, translated }) => {
            return [locale.code, href, translated]
        }),
        [
            ['en', '/setup/', true],
            ['it', '/it/installazione/', true],
            ['fr', '/docs/fr/', false],
        ],
    )
})
