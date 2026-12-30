/** The shell's markup and its stylesheets: every class of one is in the other. */

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SHELL = fileURLToPath(new URL('../../src/shell', import.meta.url))

/** The text of the shell's files that end with one of `extensions`, as one string. */
const sourcesOf = (...extensions: string[]) => {
    return readdirSync(SHELL, { recursive: true, encoding: 'utf8' })
        .filter((name) => {
            return extensions.some((extension) => {
                return name.endsWith(extension)
            })
        })
        .map((name) => {
            return readFileSync(join(SHELL, name), 'utf8')
        })
        .join('\n')
}

const matches = (text: string, pattern: RegExp) => {
    return [...text.matchAll(pattern)].map((match) => {
        return match[1]
    })
}

const MARKUP = sourcesOf('.astro', '.ts')
const STYLED = new Set(matches(sourcesOf('.css').replace(/\/\*[\s\S]*?\*\/|@import[^;]*;/g, ''), /\.([a-z][\w-]*)/g))

test('every class of the markup has a rule', () => {
    const lists = matches(MARKUP, /\bclass(?:Name)?\s*=\s*["']([^"']+)["']/g)
    const expressions = matches(MARKUP, /\b(?:class:list=\{|classList\.add\()([^})]*)/g)
    const written = [...lists, ...matches(expressions.join('\n'), /'([^']+)'/g)].flatMap((list) => {
        return list.split(/\s+/)
    })

    const missing = written.filter((name) => {
        return !STYLED.has(name)
    })
    assert.deepEqual([...new Set(missing)], [])
})

test('every rule is for a class that the markup or a script names', () => {
    const words = new Set(matches(MARKUP, /(?<![\w-])([a-z][\w-]*)/g))
    const unused = [...STYLED].filter((name) => {
        return !words.has(name)
    })
    assert.deepEqual(unused, [])
})
