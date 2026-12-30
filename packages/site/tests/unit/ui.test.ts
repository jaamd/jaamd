import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { UI_CATALOGS, UI_DEFAULTS, UI_KEYS, uiString } from '../../src/content/ui.ts'
import { ITALIAN_UI } from '../../src/content/ui/it.ts'

test('an unsupported locale falls back to the english default', () => {
    assert.equal(uiString({}, 'fr', 'search.trigger'), UI_DEFAULTS['search.trigger'])
    assert.equal(uiString({ it: { home: 'Inizio' } }, 'en', 'home'), UI_DEFAULTS.home)
})

test('a language has its catalogue, and lends it to its regions, whatever their case', () => {
    for (const locale of ['it', 'it-IT', 'IT-ch']) {
        assert.equal(uiString({}, locale, 'page.copy'), ITALIAN_UI['page.copy'], locale)
    }
})

test('exact and base overrides precede bundled catalogues', () => {
    const overrides = {
        IT: { home: 'Inizio' },
        'it-IT': { home: 'Partenza' },
    }

    assert.equal(uiString(overrides, 'it-IT', 'home'), 'Partenza')
    assert.equal(uiString(overrides, 'it-CH', 'home'), 'Inizio')
    assert.equal(uiString(overrides, 'it-IT', 'page.edit'), ITALIAN_UI['page.edit'])
})

test('every bundled catalogue is complete and non-empty', () => {
    assert.ok('en' in UI_CATALOGS, 'English is the fallback')

    for (const [code, catalogue] of Object.entries(UI_CATALOGS)) {
        assert.deepEqual(Object.keys(catalogue), UI_KEYS, code)
        for (const key of UI_KEYS) {
            assert.ok(catalogue[key].length > 0, `${code}.${key}`)
        }
    }
})

test('the ui page lists every string of the site, with its English text', () => {
    const page = readFileSync(new URL('../../docs/03-configuration/06-ui.md', import.meta.url), 'utf8')
    const strings = page.slice(page.indexOf('## The strings'))
    const listed = [...strings.matchAll(/^ {8}'?([\w.]+)'?: (['"])(.*)\2,$/gm)].map(([, key, , text]) => {
        return [key, text]
    })
    assert.deepEqual(listed, Object.entries(UI_DEFAULTS))
})
