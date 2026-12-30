import assert from 'node:assert/strict'
import { test } from 'node:test'
import { docsPageSchema, postSchema } from '../../src/content/frontmatter.ts'

test('a date is a day, or a time with its offset', () => {
    const timeOf = (date: unknown) => {
        return postSchema.parse({ date }).date?.toISOString()
    }

    // YAML makes a `Date` of a day, unless it is quoted.
    assert.equal(timeOf(new Date('2026-11-22')), '2026-11-22T00:00:00.000Z')
    assert.equal(timeOf('2026-11-22'), '2026-11-22T00:00:00.000Z')
    assert.equal(timeOf('2026-11-22T23:30:00+01:00'), '2026-11-22T22:30:00.000Z')
    assert.equal(timeOf(undefined), undefined)
})

// `new Date()` reads them all: some as 1970, some in the time zone of whoever builds.
test('any other date is refused', () => {
    for (const date of [null, true, 20261122, 'Nov 22, 2026', '11/12/2026', '2026-11-22T09:30', '2026-02-30']) {
        assert.throws(
            () => {
                postSchema.parse({ date })
            },
            /not a date: write a day, as 2026-11-22/,
            String(date),
        )
    }
    assert.throws(() => {
        docsPageSchema.parse({ lastUpdated: null })
    }, /not a date/)
})
