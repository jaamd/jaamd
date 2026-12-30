/** Docs split into sections, each with a directory of its own. */

import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { unified } from '@astrojs/markdown-remark'
import { buildSite, jsonLdOf } from '../helpers.mjs'

// Two sections, one directory in the project and one beside it, after one with
// no Markdown in it yet.
const FILES = {
    'guide/01-intro.md':
        '# Intro\n\n[Install](./02-setup/01-install.md#steps), [Client](../../shared/api/01-client.md), [Astro](https://astro.build).\n',
    'guide/02-setup/01-install.md': '# Install\n\n## Steps\n\n[Back](../01-intro.md)\n',
    '../shared/api/01-client.md': '# Client\n\nThe client.\n',
    '../shared/api/02-server.md': '# Server\n\nThe server.\n',
    'later/notes.txt': 'Pages to come.\n',
}

const SECTIONS = {
    later: { dir: './later' },
    guide: { dir: './guide', label: 'The Guide' },
    api: { dir: '../shared/api' },
}

describe('docs in sections', () => {
    let site
    let home
    let install

    before(async () => {
        site = await buildSite(FILES, { docs: { sections: SECTIONS } })
        home = site.read('index.html')
        install = site.read('guide/setup/install/index.html')
    })

    test('the first page opens the docs, and the first of each other section its address', () => {
        assert.match(home, /<h1[^>]*>Intro/)
        assert.match(site.read('api/index.html'), /<h1[^>]*>Client/)

        const redirects = { 'guide/index.html': '/', 'guide/intro/index.html': '/', 'api/client/index.html': '/api/' }
        for (const [page, target] of Object.entries(redirects)) {
            assert.ok(site.read(page).includes(`url=${target}"`), page)
        }
    })

    test('the sidebar has each section with its pages, and none for one without', () => {
        const [sidebar] = install.match(/<aside class="docs-sidebar-left[\s\S]*?<\/aside>/)
        const labels = [
            ...sidebar.matchAll(/class="docs-sidebar-section-title">([^<]*)<\/p>|<a [^>]*>([^<]*)<\/a>/g),
        ].map(([, section, page]) => {
            return section ?? page
        })
        assert.deepEqual(labels, ['The Guide', 'Intro', 'Install', 'Api', 'Client', 'Server'])
        assert.match(sidebar, /<a href="\/guide\/setup\/install\/"[^>]*aria-current="page">/)
        assert.doesNotMatch(sidebar, /<details/)
        assert.deepEqual(
            site.files.filter((file) => {
                return file.startsWith('later')
            }),
            [],
        )
    })

    test('a page is followed by the next section, and has its own in the breadcrumbs', () => {
        assert.match(install, /<a href="\/api\/" rel="next"/)

        const [breadcrumbs] = install.match(/<nav [^>]*class="docs-breadcrumbs"[\s\S]*?<\/nav>/)
        assert.match(breadcrumbs, /The Guide[\s\S]*Setup/)
        const steps = jsonLdOf(install).breadcrumb.itemListElement.map((step) => {
            return step.name
        })
        assert.deepEqual(steps, ['Site', 'The Guide', 'Setup', 'Install'])
    })

    test('a link to a Markdown file leads to its page', () => {
        assert.match(home, /<a href="\/guide\/setup\/install\/#steps">Install<\/a>/)
        assert.match(home, /<a href="\/api\/">Client<\/a>/)
        assert.match(home, /<a href="https:\/\/astro\.build"/)
        assert.match(install, /<a href="\/">Back<\/a>/)
    })

    test('llms.txt and the search index have the pages by section', () => {
        const llms = site.read('llms.txt')
        assert.match(llms, /## The Guide\n\n- \[Intro\]\(https:\/\/example\.dev\/guide\/intro\.md\)/)
        assert.match(llms, /### Setup\n\n- \[Install\]/)
        assert.match(llms, /## Api\n\n- \[Client\]\(https:\/\/example\.dev\/api\/client\.md\)/)

        const index = JSON.parse(site.read('search-index.json'))
        assert.deepEqual(index.sections, [
            { key: 'guide', label: 'The Guide' },
            { key: 'api', label: 'Api' },
        ])
        assert.deepEqual(
            index.pages.map(({ href, section }) => {
                return [href, section]
            }),
            [
                ['/', 'guide'],
                ['/guide/setup/install/', 'guide'],
                ['/api/', 'api'],
                ['/api/server/', 'api'],
            ],
        )
    })
})

describe('folding sections after a page outside them, in two languages, on unified', () => {
    let site

    before(async () => {
        const files = {}
        for (const locale of ['en', 'it']) {
            files[`docs/${locale}/01-welcome.md`] =
                `# Welcome ${locale}\n\n[Next](../../guide/${locale}/01-setup/01-next.md)\n`
            files[`guide/${locale}/01-setup/01-next.md`] = `# Next ${locale}\n`
            files[`../shared/api/${locale}/01-client.md`] = `# Client ${locale}\n`
        }
        const { guide, api } = SECTIONS
        const docs = { dir: './docs', sections: { guide, api }, collapsibleSidebar: true }
        site = await buildSite(files, { docs }, { markdown: { processor: unified() } })
    })

    test('each language opens on its own first page', () => {
        assert.match(site.read('index.html'), /<h1[^>]*>Welcome en/)
        assert.match(site.read('it/index.html'), /<h1[^>]*>Welcome it/)
        assert.match(site.read('it/api/index.html'), /<h1[^>]*>Client it/)
    })

    test('a link to a Markdown file stays in its language', () => {
        assert.match(site.read('index.html'), /<a href="\/guide\/">Next<\/a>/)
        assert.match(site.read('it/index.html'), /<a href="\/it\/guide\/">Next<\/a>/)
    })

    test('a section folds by its title, open on its own pages alone, and its chapters do not', () => {
        /** The sections of a page's mobile menu, then those of its sidebar. */
        const groupsOf = (page) => {
            return site.read(page).match(/data-group="\w+"( open)?/g)
        }
        const onGuide = ['data-group="guide" open', 'data-group="api"']
        assert.deepEqual(groupsOf('guide/index.html'), [...onGuide, ...onGuide])

        const outside = ['data-group="guide"', 'data-group="api"']
        assert.deepEqual(groupsOf('index.html'), [...outside, ...outside])

        const [sidebar] = site.read('index.html').match(/<aside class="docs-sidebar-left[\s\S]*?<\/aside>/)
        assert.match(sidebar, /aria-current="page">Welcome en<\/a>[\s\S]*<summary [^>]*>\s*The Guide/)
        assert.match(sidebar, /<p class="docs-sidebar-chapter-title">Setup<\/p>/)
    })
})
