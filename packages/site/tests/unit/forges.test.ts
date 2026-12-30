import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FORGES, forgeOf } from '../../src/content/forges.ts'

// A malformed path draws nothing and fails silently in the browser.
test('every icon is a path of real svg commands', () => {
    for (const [name, { icon }] of Object.entries(FORGES)) {
        assert.match(icon, /^[Mm][MmZzLlHhVvCcSsQqTtAa\d\s.,-]+$/, name)
        assert.doesNotMatch(icon, /[Zz]\s*[Zz]/, `${name} closes twice`)
    }
})

test('a repository is on the forge its host names, a self-hosted one included', () => {
    const labelOf = (repository: string) => {
        return forgeOf(repository)?.label
    }
    assert.equal(labelOf('https://github.com/o/r'), 'GitHub')
    assert.equal(labelOf('https://gitlab.com/group/sub/r'), 'GitLab')
    assert.equal(labelOf('https://codeberg.org/o/r'), 'Codeberg')
    assert.equal(labelOf('https://git.sr.ht/~o/r'), 'SourceHut')
    assert.equal(labelOf('https://gitlab.example.dev/o/r'), 'GitLab')
})

test('a host that does not say is on none', () => {
    assert.equal(forgeOf('https://git.example.dev/o/r'), undefined)
    assert.equal(forgeOf('https://mygithubmirror.dev/o/r'), undefined)
    assert.equal(forgeOf('not a url'), undefined)
})
