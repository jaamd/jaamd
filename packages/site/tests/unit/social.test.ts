import type { SiteResolvedConfig } from '../../src/config.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FORGES } from '../../src/content/forges.ts'
import { buildSocialLinks } from '../../src/shell/social.ts'

const linksOf = (social: SiteResolvedConfig['social'], repoUrl: string | null = null) => {
    return buildSocialLinks({ social, repoUrl } as SiteResolvedConfig)
}

/** The labels of the links. */
const labelsOf = (social: SiteResolvedConfig['social'], repoUrl: string | null = null) => {
    return linksOf(social, repoUrl).map(({ label }) => {
        return label
    })
}

test('a forge brings its name and its icon, any other key itself', () => {
    const href = 'https://github.com/o/r'
    const [github, discord] = linksOf({ github: href, discord: { href: 'https://discord.gg/x', svg: '<svg/>' } })

    assert.deepEqual(github, { href, label: 'GitHub', icon: FORGES.github?.icon, svg: undefined })
    assert.deepEqual(discord, { href: 'https://discord.gg/x', label: 'discord', icon: undefined, svg: '<svg/>' })
})

test('a label of its own wins over the name of the forge', () => {
    assert.deepEqual(labelsOf({ github: { href: 'https://github.com/o/r', label: 'Source' } }), ['Source'])
})

test('the repository comes last, with a name even on a host that is no known forge', () => {
    const social = { discord: 'https://discord.gg/x' }
    assert.deepEqual(labelsOf(social, 'https://github.com/o/r'), ['discord', 'GitHub'])
    assert.deepEqual(labelsOf(social, 'https://git.example.dev/o/r'), ['discord', 'Repository'])
})

test('a link to a forge, or to the repository under any name, stands for it', () => {
    const repository = 'https://github.com/o/product.website'
    assert.deepEqual(labelsOf({ github: 'https://github.com/o/product' }, repository), ['GitHub'])
    assert.deepEqual(labelsOf({ gitlab: 'https://gitlab.com/o/r' }, repository), ['GitLab'])
    assert.deepEqual(labelsOf({ source: repository }, repository), ['source'])
})
