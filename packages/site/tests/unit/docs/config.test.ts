import assert from 'node:assert/strict'
import { test } from 'node:test'
import { temporaryTree } from '../../../../../tests/tree.ts'
import { resolveDocs } from '../../resolve.ts'

const SECTIONS = { guide: { dir: './guide', label: 'The Guide' }, api: { dir: '../shared/api' } }

test('the docs are in ./docs, or in their sections, or in both when dir is set', () => {
    const dirsOf = (options: Parameters<typeof resolveDocs>[0]) => {
        return resolveDocs(options, '/project').roots.map(({ dir }) => {
            return dir
        })
    }
    assert.deepEqual(dirsOf({}), ['./docs'])
    assert.deepEqual(dirsOf({ sections: SECTIONS }), ['./guide', '../shared/api'])
    assert.deepEqual(dirsOf({ sections: SECTIONS, dir: './intro' }), ['./intro', './guide', '../shared/api'])
})

test('a section takes its label from its key unless it has one', () => {
    const { roots } = resolveDocs({ sections: SECTIONS }, '/project')
    assert.deepEqual(
        roots.map(({ section }) => {
            return section
        }),
        [
            { key: 'guide', label: 'The Guide' },
            { key: 'api', label: 'Api' },
        ],
    )
})

test('a section inside another, or inside dir, is refused', () => {
    const overlap = /jaamd: docs sections overlap\n {2}api: docs\/api is, or is inside, another/
    assert.throws(() => {
        resolveDocs({ sections: { guide: { dir: './docs' }, api: { dir: './docs/api' } } }, '/project')
    }, overlap)
    assert.throws(() => {
        resolveDocs({ dir: './docs', sections: { api: { dir: './docs/api' } } }, '/project')
    }, overlap)
})

test('a section key is a url segment', () => {
    assert.throws(() => {
        resolveDocs({ sections: { 'My Guide': { dir: './guide' } } }, '/project')
    }, /a section key is its url segment: lowercase letters, digits and dashes/)
})

test('a section cannot have the name of a language of the docs', () => {
    const root = temporaryTree({
        'guide/en/01-a.md': '# A',
        'guide/it/01-a.md': '# A',
        'it/en/01-b.md': '# B',
        'it/it/01-b.md': '# B',
    })
    assert.throws(() => {
        resolveDocs({ sections: { guide: { dir: './guide' }, it: { dir: './it' } } }, root)
    }, /section "it" has the name of a language/)
})

test('sections are written in the same languages', () => {
    const root = temporaryTree({ 'guide/en/01-a.md': '# A', 'guide/it/01-a.md': '# A', 'api/01-b.md': '# B' })
    assert.throws(() => {
        resolveDocs({ sections: { guide: { dir: './guide' }, api: { dir: './api' } } }, root)
    }, /jaamd: docs sections disagree on their languages\n {2}found en, it and none/)
})
