import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shellFonts } from '../../src/fonts.ts'

const variables = (fonts: { cssVariable: string }[]) => {
    return fonts.map((font) => {
        return font.cssVariable
    })
}

test('the shell adds its fonts to a project that sets none', () => {
    assert.deepEqual(variables(shellFonts(undefined)), ['--font-inter', '--font-merriweather'])
    assert.deepEqual(variables(shellFonts([])), ['--font-inter', '--font-merriweather'])
})

test("a project's own font for a variable is kept, and the shell's left out", () => {
    const own = [{ cssVariable: '--font-inter' }, { cssVariable: '--font-poppins' }]
    assert.deepEqual(variables(shellFonts(own)), ['--font-merriweather'])
})
