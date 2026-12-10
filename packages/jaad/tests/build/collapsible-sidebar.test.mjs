/** collapsibleSidebar: the sidebar's top level folds, the group of the current page open. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { build } from 'astro'
import jaad from '../../index.ts'
import { built, inline, project, removeProjects } from './projects.mjs'

after(removeProjects)

const SECTIONED = {
    'docs/01-welcome.md': '# Welcome\n\nThe opening page.\n',
    'guide/01-intro.md': '# Intro\n\nThe guide.\n',
    'guide/02-setup/01-install.md': '# Install\n\nInstall it.\n',
    'api/01-client.md': '# Client\n\nThe client.\n',
}
const SECTIONS = {
    guide: { dir: './guide', label: 'The Guide' },
    api: { dir: './api', label: 'API' },
}

const CHAPTERED = {
    'docs/01-welcome.md': '# Welcome\n\nThe opening page.\n',
    'docs/02-setup/01-install.md': '# Install\n\nInstall it.\n',
    'docs/03-reference/01-options.md': '# Options\n\nEvery option.\n',
}

const buildWith = async (files, options) => {
    const root = project(files)
    await build(inline(root, jaad({ title: 'Folding', ...options })))
    return built(root)
}

/** The desktop sidebar of a page. */
const sidebar = (html) => {
    const start = html.indexOf('<aside class="docs-sidebar-left')
    return html.slice(start, html.indexOf('</aside>', start))
}

/** The documentation tree of the mobile menu. */
const mobileTree = (html) => {
    const start = html.indexOf('class="docs-mobile-tree"')
    return html.slice(start, html.indexOf('</nav>', start))
}

/** Each folding group in `html`, by key, and whether it is open. */
const groups = (html) => {
    return [...html.matchAll(/<details class="[^"]*docs-sidebar-group[^"]*" data-group="([^"]+)"( open)?/g)].map(
        (match) => {
            return [match[1], match[2] !== undefined]
        },
    )
}

test('without the option, the sidebar does not fold', async () => {
    const site = await buildWith(SECTIONED, { docsDir: './docs', sections: SECTIONS })
    const html = site.read('guide/setup/install/index.html')

    assert.doesNotMatch(sidebar(html), /<details/)
    assert.doesNotMatch(mobileTree(html), /<details/)
})

describe('with sections', () => {
    let site

    before(async () => {
        site = await buildWith(SECTIONED, { docsDir: './docs', sections: SECTIONS, collapsibleSidebar: true })
    })

    test('every section folds, and the one holding the page is open', () => {
        assert.deepEqual(groups(sidebar(site.read('guide/setup/install/index.html'))), [
            ['guide', true],
            ['api', false],
        ])
        assert.deepEqual(groups(sidebar(site.read('api/index.html'))), [
            ['guide', false],
            ['api', true],
        ])
    })

    test('the section title is the summary, and the chapters inside stay open', () => {
        const html = sidebar(site.read('api/index.html'))

        assert.match(
            html,
            /<summary class="docs-sidebar-section-title docs-sidebar-summary">\s*The Guide\s*<svg class="docs-sidebar-chevron"/,
        )
        assert.match(html, /<p class="docs-sidebar-chapter-title">Setup<\/p>/)
    })

    test('on a page outside the sections, they stay plain links and every section is closed', () => {
        const html = sidebar(site.read('index.html'))

        assert.match(html, /^[^]*?<a href="\/"[^>]*aria-current="page"[^]*?<details/)
        assert.deepEqual(groups(html), [
            ['guide', false],
            ['api', false],
        ])
    })

    test('the mobile menu folds the same way', () => {
        assert.deepEqual(groups(mobileTree(site.read('guide/setup/install/index.html'))), [
            ['guide', true],
            ['api', false],
        ])
    })
})

describe('without sections', () => {
    let site

    before(async () => {
        site = await buildWith(CHAPTERED, { collapsibleSidebar: true })
    })

    test('the chapters fold, and the one holding the page is open', () => {
        assert.deepEqual(groups(sidebar(site.read('reference/options/index.html'))), [
            ['setup', false],
            ['reference', true],
        ])
    })

    test('the chapter title is the summary, and the pages outside chapters stay links', () => {
        const html = sidebar(site.read('index.html'))

        assert.match(html, /<summary class="docs-sidebar-chapter-title docs-sidebar-summary">\s*Setup\s*<svg/)
        assert.match(html, /<li>\s*<a href="\/"[^>]*aria-current="page"/)
    })
})
