/** `collapsibleSidebar` with sections: each folds, open on its own pages alone. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { buildSite } from '../helpers.mjs'

const FILES = {
    'docs/01-welcome.md': '# Welcome\n\nThe opening page.\n',
    'guide/01-intro.md': '# Intro\n\nThe guide.\n',
    'guide/02-setup/01-install.md': '# Install\n\nInstall it.\n',
    'api/01-client.md': '# Client\n\nThe client.\n',
}
const DOCS = {
    dir: './docs',
    sections: {
        guide: { dir: './guide', label: 'The Guide' },
        api: { dir: './api', label: 'API' },
    },
    collapsibleSidebar: true,
}

describe('a folding sidebar with sections', () => {
    let site

    before(async () => {
        site = await buildSite(FILES, { docs: DOCS })
    })

    const sidebarOf = (page) => {
        return site.read(page).match(/<aside class="docs-sidebar-left[\s\S]*?<\/aside>/)[0]
    }

    /** Each group that folds, by key, and whether it is open. */
    const groupsIn = (html) => {
        const groups = html.matchAll(
            /<details class="docs-sidebar-section docs-sidebar-group" data-group="(\w+)"( open)?>/g,
        )
        return Object.fromEntries(
            [...groups].map(([, key, open]) => {
                return [key, open !== undefined]
            }),
        )
    }

    test('the section that holds the page is open, in the sidebar and in the mobile menu', () => {
        const page = 'guide/setup/install/index.html'
        const mobile = site.read(page).match(/<nav [^>]*class="docs-mobile-tree"[\s\S]*?<\/nav>/)[0]

        assert.deepEqual(groupsIn(sidebarOf(page)), { guide: true, api: false })
        assert.deepEqual(groupsIn(mobile), { guide: true, api: false })
        assert.deepEqual(groupsIn(sidebarOf('api/index.html')), { guide: false, api: true })
    })

    test('its title is what folds it, and the chapters inside stay open', () => {
        const html = sidebarOf('api/index.html')
        assert.match(html, /<summary class="docs-sidebar-section-title docs-sidebar-summary">\s*The Guide\s*<svg/)
        assert.match(html, /<p class="docs-sidebar-chapter-title">Setup<\/p>/)
    })

    test('a page outside the sections is a link above them, and opens none', () => {
        const html = sidebarOf('index.html')
        assert.match(html, /<a href="\/"[^>]*aria-current="page">Welcome<\/a>[\s\S]*<details/)
        assert.deepEqual(groupsIn(html), { guide: false, api: false })
    })
})
