import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shellFonts } from '../../src/fonts.ts'

const variables = (fonts: { cssVariable: string }[]) => {
    return fonts.map((font) => {
        return font.cssVariable
    })
}

const IN_SHELL = [{ shell: true }]

test('the shell adds its fonts to a project that sets none', () => {
    assert.deepEqual(variables(shellFonts(undefined, IN_SHELL)), ['--font-inter', '--font-merriweather'])
    assert.deepEqual(variables(shellFonts([], IN_SHELL)), ['--font-inter', '--font-merriweather'])
})

test("a project's own font for a variable is kept, and the shell's left out", () => {
    const own = [{ cssVariable: '--font-inter' }, { cssVariable: '--font-poppins' }]
    assert.deepEqual(variables(shellFonts(own, IN_SHELL)), ['--font-merriweather'])
})

test('no package in the shell, no shell fonts', () => {
    assert.deepEqual(shellFonts(undefined, [{ shell: false }]), [])
})

test('one package in the shell is enough for its fonts', () => {
    const members = [{ shell: false }, { shell: true }]
    assert.deepEqual(variables(shellFonts(undefined, members)), ['--font-inter', '--font-merriweather'])
})
