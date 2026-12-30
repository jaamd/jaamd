import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
    builtLocales,
    describeLocale,
    hreflangLinks,
    isLocale,
    localeCode,
    localeTag,
    localisedPath,
    openGraphLocale,
    splitLocale,
} from '../../src/content/locales.ts'

/** The languages of a part, `en` its default. */
const partIn = (...codes: string[]) => {
    return { locales: codes.map(describeLocale), defaultLocale: 'en' }
}

// ── What counts as a language ────────────────────────────────────────────────

test('a two-letter language, with an optional script and region, is a locale', () => {
    for (const segment of ['it', 'pt-br', 'pt-BR', 'zh-hans', 'zh-hans-cn']) {
        assert.equal(isLocale(segment), true, segment)
    }
})

// A three-letter directory is the common case: docs/api must stay a chapter.
test('anything that is not an ISO 639-1 language is a chapter', () => {
    for (const segment of ['api', 'guides', 'xx', 'reference']) {
        assert.equal(isLocale(segment), false, segment)
    }
})

test('a locale code becomes its BCP-47 tag', () => {
    assert.equal(localeTag('pt-br'), 'pt-BR')
    assert.equal(localeTag('zh-hans'), 'zh-Hans')
    assert.equal(localeTag('it'), 'it')
})

// ── The language menu ────────────────────────────────────────────────────────

test("the menu label is the language's own name", () => {
    assert.equal(describeLocale('it').name, 'Italiano')
    assert.equal(describeLocale('en').name, 'English')
})

test('the flag is of the region a code names, else of the one listed for its language', () => {
    assert.equal(describeLocale('pt-br').flag, '🇧🇷')
    assert.equal(describeLocale('en-us').flag, '🇺🇸')
    assert.equal(describeLocale('en').flag, '🇬🇧')
    assert.equal(describeLocale('ja').flag, '🇯🇵')
})

// Uppercasing the language would produce "AA", which draws an empty box.
test('a language with no listed region gets no flag rather than a wrong one', () => {
    assert.equal(describeLocale('aa').flag, null)
})

// ── Where a language's pages are ─────────────────────────────────────────────

test('the default language carries no prefix, the others their code', () => {
    assert.equal(localisedPath('hello', 'it', 'en'), 'it/hello')
    assert.equal(localisedPath('', 'it', 'en'), 'it')
    assert.equal(localisedPath('hello', 'en', 'en'), 'hello')
    assert.equal(localisedPath('', 'en', 'en'), '')
})

test('a path splits at its language directory, matched in lower case', () => {
    assert.deepEqual(splitLocale('it/ciao.md', partIn('en', 'it')), { locale: 'it', path: 'ciao.md' })
    assert.deepEqual(splitLocale('pt-BR/ola.md', partIn('en', 'pt-br')), { locale: 'pt-br', path: 'ola.md' })
})

test('a directory left out of the languages has no pages', () => {
    assert.equal(splitLocale('fr/bonjour.md', partIn('en', 'it')), null)
})

test('without languages, a directory named as one is a directory like any other', () => {
    assert.deepEqual(splitLocale('it/ciao.md', partIn()), { locale: 'en', path: 'it/ciao.md' })
})

test('docs in one language are built once, in the default one', () => {
    assert.deepEqual(builtLocales(partIn()), ['en'])
    assert.deepEqual(builtLocales(partIn('en', 'it')), ['en', 'it'])
})

test('a language goes by its code in lower case once there are locales', () => {
    assert.equal(localeCode(['en', 'pt-br'], 'pt-BR'), 'pt-br')
    assert.equal(localeCode([], 'pt-BR'), 'pt-BR')
})

// ── In a page's head ─────────────────────────────────────────────────────────

// og:locale is language_TERRITORY, not a BCP-47 tag: "it" alone is invalid.
test('an Open Graph locale carries a territory, its own or the one listed', () => {
    assert.equal(openGraphLocale('pt-br'), 'pt_BR')
    assert.equal(openGraphLocale('it'), 'it_IT')
    assert.equal(openGraphLocale('aa'), 'aa', 'a territory was invented')
})

const alternate = (code: string, href: string, translated: boolean) => {
    return { locale: describeLocale(code), href, translated }
}

test('hreflang names only the real translations', () => {
    const { alternates } = hreflangLinks(
        [alternate('en', '/a/', true), alternate('it', '/it/', false), alternate('pt-br', '/pt-br/a/', true)],
        'en',
    )
    assert.deepEqual(alternates, [
        { tag: 'en', href: '/a/' },
        { tag: 'pt-BR', href: '/pt-br/a/' },
    ])
})

test("x-default is the default language's entry, translated or not", () => {
    const alternates = [alternate('en', '/a/', true), alternate('it', '/it/', false)]

    assert.equal(hreflangLinks(alternates, 'en').xDefault, '/a/')
    assert.equal(hreflangLinks(alternates, 'it').xDefault, '/it/')
    assert.equal(hreflangLinks(alternates, 'fr').xDefault, undefined)
})
