import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { allCss, packageClasses, missingFrom, themeTokens } from '../../docs-dist.mjs'

const SHELL = join(dirname(fileURLToPath(import.meta.url)), '../../../src/shell')

/** What a documentation page renders: the shell's own markup and the docs'. */
const MARKUP = ['components', 'layouts', 'docs']

/** Every class the markup of the docs and of the shell uses. */
const allClasses = () => {
    return new Set(
        MARKUP.flatMap((directory) => {
            return [...packageClasses(join(SHELL, directory))]
        }),
    )
}

test('every class used by the package ships in the built CSS', () => {
    const classes = allClasses()
    assert.ok(classes.size > 0, 'no classes found; did the source move?')

    assert.deepEqual(missingFrom(allCss(), classes), [], 'a class used in markup has no rule in the package CSS')
})

const siteSource = (name) => {
    return readFileSync(join(SHELL, name), 'utf8')
}

// Tokens are public: emitted even when no package rule uses them.
test('every @theme token ships in the site stylesheet', () => {
    const dist = siteSource('../../dist/site.css')
    assert.deepEqual(
        themeTokens(siteSource('styles/global.css')).filter((t) => {
            return !dist.includes(`${t}:`)
        }),
        [],
    )
})

// Components stay semantic: styling lives in CSS, not in utilities.
test('package markup uses only site-* and docs-* classes', () => {
    const allowed = /^(site-|docs-|font-brand$|dark$)/
    const utilities = [...allClasses()].filter((c) => {
        return !allowed.test(c)
    })
    assert.deepEqual(utilities.toSorted(), [])
})

// An unlayered rule beats every Tailwind utility, including the consumer's own.
test('the package styles no bare element outside a cascade layer', () => {
    const css = allCss()

    // Layered rules are overridable; keyframe steps only look like selectors.
    const spans = []
    for (const m of css.matchAll(/@(?:layer|keyframes)\s+[a-zA-Z-]+\s*\{/g)) {
        let depth = 0
        for (let i = m.index + m[0].length - 1; i < css.length; i++) {
            if (css[i] === '{') {
                depth++
            } else if (css[i] === '}' && --depth === 0) {
                spans.push([m.index, i])
                break
            }
        }
    }
    const layered = (at) => {
        return spans.some(([a, b]) => {
            return at >= a && at <= b
        })
    }

    const offenders = []
    for (const m of css.matchAll(/(^|[{}])\s*([a-z][a-z0-9,\s]*?)\s*\{/gi)) {
        const at = m.index + m[0].indexOf(m[2])
        if (layered(at)) {
            continue
        }
        const selectors = m[2].split(',').map((s) => {
            return s.trim()
        })
        if (
            selectors.every((s) => {
                return /^(html|body)$/.test(s)
            })
        ) {
            continue
        }
        offenders.push(m[2].replace(/\s+/g, ' '))
    }

    assert.deepEqual([...new Set(offenders)], [])
})

// The bare-element check above reads the bundle, where a class selector is
// indistinguishable from a utility. Unlayered, docs.css would outrank every
// utility a consumer writes on a .docs-* box.
test('the documentation stylesheet is layered as a whole', () => {
    const source = readFileSync(join(SHELL, 'docs/styles/docs.css'), 'utf8')

    const outside = source
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/@layer[^{]*\{[\s\S]*\n\}/, '')
        .trim()

    assert.equal(outside, '', 'these rules sit outside @layer')
})
