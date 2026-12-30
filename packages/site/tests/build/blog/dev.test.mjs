/** The dev server: it takes addresses from the files as they change, and serves every language. */

import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { dev } from 'astro'
import { configOf, project } from '../helpers.mjs'

const post = (title, frontmatter = '') => {
    return `---\ndate: 2026-11-25\n${frontmatter}---\n\n# ${title}\n`
}

const FILES = {
    'blog/en/moved.md': post('Moved'),
    'blog/pt-BR/ola.md': post('Olá', 'aliases: [antigo]\n'),
}

describe('the dev server of a blog in two languages', () => {
    let root
    let server
    let base

    before(async () => {
        root = project(FILES)
        server = await dev(configOf(root, { blog: {} }, { server: { port: 4517 } }))
        base = `http://localhost:${server.address.port}`
    })

    after(async () => {
        await server.stop()
    })

    const htmlOf = async (path) => {
        const response = await fetch(new URL(path, base))
        return response.text()
    }

    /** Where `path` redirects, or its status when it does not. */
    const locationOf = async (path) => {
        const response = await fetch(new URL(path, base), { redirect: 'manual' })
        return response.headers.get('location') ?? response.status
    }

    test('serves each language, its index and its posts', async () => {
        assert.match(await htmlOf('/moved/'), /<html lang="en"/)
        assert.match(await htmlOf('/pt-br/'), /<html lang="pt-BR"[\s\S]*href="\/pt-br\/ola\/"/)
        assert.match(await htmlOf('/pt-br/ola/'), /<html lang="pt-BR"/)
        assert.equal(await locationOf('/ola/'), 404)
        assert.equal(await locationOf('/pt-br/antigo/'), '/pt-br/ola/')
    })

    test('redirects an alias from the moment a post has it', async () => {
        assert.equal(await locationOf('/old/'), 404)
        writeFileSync(join(root, 'blog/en/moved.md'), post('Moved', 'aliases: [old]\n'))

        const deadline = Date.now() + 30_000
        let location
        while (location !== '/moved/' && Date.now() < deadline) {
            await sleep(100)
            location = await locationOf('/old/')
        }
        assert.equal(location, '/moved/')
    })
})
