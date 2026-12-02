import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { detectLocales, resolveLocaleTree, validateLocaleTree } from '../../src/locale-tree.ts'
import {
    defaultLocaleOf,
    describeLocale,
    hreflangLinks,
    isLocale,
    localeTag,
    localisedPath,
    openGraphLocale,
    localePrefix,
    prefixedLocales,
    routedLocales,
    splitLocale,
} from '../../src/locales.ts'

/** The names JAAD's errors give its tree. */
const NAMES = {
    product: 'jaad',
    content: 'documentation',
    dir: 'docs',
    remedy: 'Move every page under a locale directory, or set locales: false.',
}

function docsTree(entries: string[]): string {
    const dir = mkdtempSync(join(tmpdir(), 'jaad-locales-'))
    for (const entry of entries) {
        if (entry.endsWith('.md')) {
            mkdirSync(join(dir, entry, '..'), { recursive: true })
            writeFileSync(join(dir, entry), '# Page')
        } else {
            mkdirSync(join(dir, entry), { recursive: true })
        }
    }
    return dir
}

// ── What counts as a locale ──────────────────────────────────────────────────

test('a two-letter language, with an optional script and region, is a locale', () => {
    assert.equal(isLocale('it'), true)
    assert.equal(isLocale('pt-br'), true)
    assert.equal(isLocale('zh-hans'), true)
    assert.equal(isLocale('zh-hans-cn'), true)
})

// A three-letter directory is the common case: docs/api must stay a chapter.
test('anything that is not an ISO 639-1 language is a chapter', () => {
    assert.equal(isLocale('api'), false)
    assert.equal(isLocale('guides'), false)
    assert.equal(isLocale('xx'), false)
    assert.equal(isLocale('reference'), false)
})

test('a locale code becomes its BCP-47 tag', () => {
    assert.equal(localeTag('pt-br'), 'pt-BR')
    assert.equal(localeTag('zh-hans'), 'zh-Hans')
    assert.equal(localeTag('it'), 'it')
})

// ── Flags ────────────────────────────────────────────────────────────────────

test('an explicit region names the flag, whatever the language', () => {
    assert.equal(describeLocale('pt-br').flag, '🇧🇷')
    assert.equal(describeLocale('en-us').flag, '🇺🇸')
})

test('a language without a region falls back to its listed one', () => {
    assert.equal(describeLocale('it').flag, '🇮🇹')
    assert.equal(describeLocale('en').flag, '🇬🇧')
    assert.equal(describeLocale('ja').flag, '🇯🇵')
})

// Uppercasing the language would produce "AA", which draws an empty box.
test('a language with no listed region gets no flag rather than a wrong one', () => {
    assert.equal(describeLocale('aa').flag, null)
})

test("the menu label is the language's own name", () => {
    assert.equal(describeLocale('it').name, 'Italiano')
    assert.equal(describeLocale('en').name, 'English')
})

// ── Detection ────────────────────────────────────────────────────────────────

test('two locale directories switch the docs to being localised', () => {
    const dir = docsTree(['en/01-intro.md', 'it/01-intro.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), ['en', 'it'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('markdown anywhere inside the directory counts', () => {
    const dir = docsTree(['en/01-intro.md', 'it/02-guide/01-setup.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), ['en', 'it'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// The tree stays localised, so en/ keeps being stripped and no url moves.
test('one locale left with content still owns the unprefixed urls', () => {
    const dir = docsTree(['en/01-intro.md', 'it'])
    try {
        const locales = detectLocales(dir, 'en')
        assert.deepEqual(locales, ['en'])
        assert.doesNotThrow(() => {
            validateLocaleTree(dir, locales, 'en', NAMES)
        })
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('lang naming a locale that has no pages is reported', () => {
    const dir = docsTree(['en/01-intro.md', 'it'])
    try {
        assert.throws(() => {
            validateLocaleTree(dir, detectLocales(dir, 'en'), 'it', NAMES)
        }, /lang is "it", which has no directory; found en/)
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// One directory that happens to read as a language is far more likely to be a
// chapter — an "IT" section — than a translation of nothing.
test('a single locale directory lang does not name stays a chapter', () => {
    const dir = docsTree(['it/01-guida.md', '01-intro.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), [])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// Starting a translation: docs/en/ alone, with lang "en", is deliberate. Read
// as a chapter it would break, since its own chapters would nest two deep.
test('a single locale directory lang names is the first language', () => {
    const dir = docsTree(['en/01-intro.md', 'en/02-guides/01-setup.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), ['en'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('the match is case-insensitive, like the directory names', () => {
    const dir = docsTree(['pt-br/01-intro.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'pt-BR'), ['pt-br'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a directory written with capitals is read from disk as written', () => {
    // On a case-sensitive file system, `pt-br` would not find `pt-BR`.
    const dir = docsTree(['en/01-intro.md', 'pt-BR/01-intro.md', 'zh-Hans/01-intro.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), ['en', 'pt-br', 'zh-hans'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a pinned list matches lang whatever its case', () => {
    const dir = docsTree(['en/01-intro.md', 'pt-BR/01-intro.md'])
    try {
        assert.doesNotThrow(() => {
            return validateLocaleTree(dir, ['en', 'pt-BR'], 'pt-BR', NAMES)
        })
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a tree with no locale directories is left alone', () => {
    const dir = docsTree(['01-intro.md', '02-guides'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), [])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// ── The mixed tree ───────────────────────────────────────────────────────────

test('a stray directory beside locales stops the build and is named', () => {
    const dir = docsTree(['en/01-a.md', 'it/01-a.md', 'guides'])
    try {
        assert.throws(
            () => {
                validateLocaleTree(dir, ['en', 'it'], 'en', NAMES)
            },
            (error: Error) => {
                assert.match(error.message, /docs\/guides is not a locale/)
                assert.match(error.message, /en, it/)
                return true
            },
        )
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a page left outside the locale directories is reported too', () => {
    const dir = docsTree(['en/01-a.md', 'it/01-a.md', '01-orphan.md'])
    try {
        assert.throws(() => {
            validateLocaleTree(dir, ['en', 'it'], 'en', NAMES)
        }, /01-orphan\.md is not a locale/)
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('lang has to name one of the directories', () => {
    const dir = docsTree(['it/01-a.md', 'fr/01-a.md'])
    try {
        assert.throws(() => {
            validateLocaleTree(dir, ['fr', 'it'], 'en', NAMES)
        }, /lang is "en", which has no directory; found fr, it/)
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a package names its own tree in the error', () => {
    const dir = docsTree(['en/01-a.md', 'it/01-a.md', 'index.md'])
    try {
        assert.throws(() => {
            validateLocaleTree(dir, ['en', 'it'], 'en', {
                product: 'jaab',
                content: 'blog',
                dir: 'posts',
                remedy: 'Move every post under a language directory.',
            })
        }, /^Error: jaab: mixed blog tree\n {2}posts\/index\.md is not a locale, but en, it are\nMove every post under a language directory\.$/)
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('hidden entries, such as .DS_Store, are no part of the tree', () => {
    const dir = docsTree(['en/01-a.md', 'it/01-a.md', '.DS_Store'])
    try {
        assert.doesNotThrow(() => {
            validateLocaleTree(dir, ['en', 'it'], 'en', NAMES)
        })
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a locale directory with hidden pages only is not detected', () => {
    const dir = docsTree(['en/01-a.md', 'it/.drafts/01-a.md'])
    try {
        assert.deepEqual(detectLocales(dir, 'en'), ['en'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a localised tree with a matching lang passes', () => {
    const dir = docsTree(['en/01-a.md', 'it/01-a.md'])
    try {
        assert.doesNotThrow(() => {
            validateLocaleTree(dir, ['en', 'it'], 'en', NAMES)
        })
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// ── Resolving a package's tree ───────────────────────────────────────────────

test('locales: false leaves even a localised tree unlocalised', () => {
    const dir = docsTree(['en/01-a.md', 'it/01-a.md'])
    try {
        assert.deepEqual(resolveLocaleTree(dir, false, 'en', NAMES), [])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

test('a pinned list wins over detection, in lower case and sorted', () => {
    const dir = docsTree(['en/01-a.md', 'fr/01-a.md', 'it/01-a.md'])
    try {
        assert.deepEqual(resolveLocaleTree(dir, ['IT', 'en'], 'en', NAMES), ['en', 'it'])
        assert.deepEqual(resolveLocaleTree(dir, undefined, 'en', NAMES), ['en', 'fr', 'it'])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// The package warns about a missing directory itself.
test('a missing directory resolves to no locales, pinned or not', () => {
    const dir = docsTree([])
    try {
        const missing = join(dir, 'missing')
        assert.deepEqual(resolveLocaleTree(missing, ['en', 'it'], 'en', NAMES), [])
        assert.deepEqual(resolveLocaleTree(missing, undefined, 'en', NAMES), [])
    } finally {
        rmSync(dir, { recursive: true })
    }
})

// ── The one place the default locale's missing prefix is decided ─────────────

const locale = (code: string) => {
    return { code, tag: code, name: code, flag: null }
}

test('the default locale carries no prefix and the others do', () => {
    assert.equal(localePrefix('en', 'en'), '')
    assert.equal(localePrefix('it', 'en'), 'it/')
    assert.equal(localePrefix(undefined, 'en'), '')
})

test('only the prefixed locales get a route of their own', () => {
    assert.deepEqual(prefixedLocales([locale('en'), locale('it')], 'en'), ['it'])
    assert.deepEqual(prefixedLocales([], 'en'), [])
})

test('a localised path carries the prefix of a locale other than the default', () => {
    assert.equal(localisedPath('hello', 'it', 'en'), 'it/hello')
    assert.equal(localisedPath('hello', 'en', 'en'), 'hello')
    assert.equal(localisedPath('', 'it', 'en'), 'it')
    assert.equal(localisedPath('', undefined, 'en'), '')
})

test('a path splits at its locale directory, matched in lower case', () => {
    assert.deepEqual(splitLocale('it/2026-11-22-ciao.md', ['en', 'it']), {
        locale: 'it',
        path: '2026-11-22-ciao.md',
    })
    assert.deepEqual(splitLocale('pt-BR/ola.md', ['en', 'pt-br']), { locale: 'pt-br', path: 'ola.md' })
})

test('a first segment that is not a configured locale is left in place', () => {
    assert.deepEqual(splitLocale('guides/01-setup', ['en', 'it']), { locale: undefined, path: 'guides/01-setup' })
    assert.deepEqual(splitLocale('it/ciao.md', []), { locale: undefined, path: 'it/ciao.md' })
    assert.deepEqual(splitLocale('it', ['en', 'it']), { locale: undefined, path: 'it' })
})

test('lang becomes the default locale in lower case once there are locales', () => {
    assert.equal(defaultLocaleOf(['en', 'pt-br'], 'pt-BR'), 'pt-br')
    assert.equal(defaultLocaleOf([], 'pt-BR'), 'pt-BR')
})

// An unlocalised site still has to be built once.
test('a site with no locales is built in a single unlocalised pass', () => {
    assert.deepEqual(routedLocales([]), [undefined])
    assert.deepEqual(routedLocales([locale('en'), locale('it')]), ['en', 'it'])
})

// ── Open Graph ───────────────────────────────────────────────────────────────

// og:locale is language_TERRITORY, not a BCP-47 tag: "it" alone is invalid.
test('an open graph locale carries a territory', () => {
    assert.equal(openGraphLocale('it'), 'it_IT')
    assert.equal(openGraphLocale('en'), 'en_GB')
})

test('a code that names its own region keeps it', () => {
    assert.equal(openGraphLocale('pt-br'), 'pt_BR')
    assert.equal(openGraphLocale('en-us'), 'en_US')
})

test('a language with no listed region stays bare rather than invented', () => {
    assert.equal(openGraphLocale('aa'), 'aa')
})

// ── hreflang ─────────────────────────────────────────────────────────────────

const alternate = (code: string, href: string, translated: boolean) => {
    return { locale: locale(code), href, translated }
}

test('hreflang names only the real translations', () => {
    const links = hreflangLinks(
        [alternate('en', '/a/', true), alternate('it', '/it/', false), alternate('fr', '/fr/a/', true)],
        'en',
    )

    assert.deepEqual(links.alternates, [
        { code: 'en', tag: 'en', href: '/a/' },
        { code: 'fr', tag: 'fr', href: '/fr/a/' },
    ])
})

test("x-default is the default locale's entry, translated or not", () => {
    const alternates = [alternate('en', '/a/', true), alternate('it', '/it/', false)]

    assert.equal(hreflangLinks(alternates, 'en').xDefault, '/a/')
    assert.equal(hreflangLinks(alternates, 'it').xDefault, '/it/')
    assert.equal(hreflangLinks(alternates, 'fr').xDefault, undefined)
})
