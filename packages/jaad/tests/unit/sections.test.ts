import type { DocsSource } from '../../src/docs/model/tree.ts'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { rehypeLinks } from '@jaamd/site/link-plugins.ts'
import { resolveConfig } from '../../src/config.ts'
import { findAliases } from '../../src/docs/integration.ts'
import { resolveDocLink } from '../../src/docs/links.ts'
import { collectionIdFor } from '../../src/docs/model/ids.ts'
import { buildDocsTree } from '../../src/docs/model/tree.ts'
import { validateDocsStructure } from '../../src/docs/model/validate.ts'
import { buildDocsNavigation, holdsCurrentPage } from '../../src/docs/navigation.ts'
import { projectAt } from '../project.ts'

/** Pages as the collection hands them over, section attached. */
const inSections = (...ids: string[]): DocsSource[] => {
    return ids.map((id) => {
        const [section, ...rest] = id.split('/')
        return { id, path: rest.join('/'), section, data: {} }
    })
}

const treeOf = (pages: DocsSource[], sections = ['guide', 'api']) => {
    return buildDocsTree(pages, { sections, urls: { docsBase: '' } })
}

function withTree(files: Record<string, string>, run: (root: string) => void) {
    const root = mkdtempSync(join(tmpdir(), 'jaad-sections-'))
    try {
        for (const [file, content] of Object.entries(files)) {
            mkdirSync(join(root, file, '..'), { recursive: true })
            writeFileSync(join(root, file), content)
        }
        run(root)
    } finally {
        rmSync(root, { recursive: true })
    }
}

// ── Ids ──────────────────────────────────────────────────────────────────────

test('a file gets the key of the section its directory is', () => {
    assert.equal(collectionIdFor('02-setup/01-install.md', 'guide', []), 'guide/02-setup/01-install')
    assert.equal(collectionIdFor('02-setup\\01-install.md', 'guide', []), 'guide/02-setup/01-install')
})

test('the locale stays in front of the section', () => {
    assert.equal(collectionIdFor('it/01-intro.md', 'guide', ['en', 'it']), 'it/guide/01-intro')
})

test('without sections the id is the path', () => {
    assert.equal(collectionIdFor('02-guides/01-setup.md', undefined, []), '02-guides/01-setup')
})

// ── Order and urls ───────────────────────────────────────────────────────────

test('sections sort in the declared order, pages by their own inside each', () => {
    const pages = inSections('api/02-server', 'guide/02-setup/01-install', 'api/01-client', 'guide/01-intro')
    assert.deepEqual(
        treeOf(pages).pages.map((page) => {
            return page.id
        }),
        ['guide/01-intro', 'guide/02-setup/01-install', 'api/01-client', 'api/02-server'],
    )
})

test('the slug of a page starts with its section', () => {
    const [install] = treeOf(inSections('guide/02-setup/01-install')).pages
    assert.equal(install.slug, 'guide/setup/install')
})

test('the first page opens the docs, the first of a later section opens the section', () => {
    const pages = inSections('guide/01-intro', 'guide/02-next', 'api/01-client', 'api/02-server')
    assert.deepEqual(
        treeOf(pages).pages.map((page) => {
            return page.canonical
        }),
        ['', 'guide/next', 'api', 'api/server'],
    )
})

test('two sections may hold the same chapter and the same page name', () => {
    assert.doesNotThrow(() => {
        validateDocsStructure(inSections('guide/01-setup/01-install', 'api/01-setup/01-install'))
    })
})

test('a conflict inside a section names the section', () => {
    assert.throws(() => {
        validateDocsStructure(inSections('api/01-client', 'api/02-client'))
    }, /api\/01-client, api\/02-client all resolve to \/api\/client/)
})

test('one chapter level is the limit inside a section too', () => {
    assert.throws(() => {
        validateDocsStructure(inSections('api/01-a/02-b/03-c'))
    }, /api\/01-a\/02-b\/03-c: only one chapter directory is supported/)
})

// ── Pages outside the sections ───────────────────────────────────────────────

const loose = (id: string): DocsSource => {
    return { id, path: id, data: {} }
}

test('a page outside the sections opens the docs, and every section keeps its url', () => {
    const { pages } = treeOf([...inSections('guide/01-intro', 'api/01-client'), loose('01-welcome')])
    assert.deepEqual(
        pages.map((page) => {
            return page.canonical
        }),
        ['', 'guide', 'api'],
    )
    assert.deepEqual(
        pages.flatMap((page) => {
            return page.aliases
        }),
        ['welcome', 'guide/intro', 'api/client'],
    )
})

test('a page outside the sections cannot take a section url', () => {
    assert.throws(() => {
        return validateDocsStructure([...inSections('guide/01-intro'), loose('02-guide')])
    }, /02-guide resolves into section \/guide/)
})

test('the navigation lists the pages outside the sections first', () => {
    const pages = [loose('01-welcome'), ...inSections('guide/01-intro')]
    const { groups, nextPage } = buildDocsNavigation(treeOf(pages, ['guide']), '01-welcome', [
        { key: 'guide', label: 'Guide' },
    ])
    assert.deepEqual(
        groups.map((group) => {
            return group.type
        }),
        ['page', 'section'],
    )
    assert.equal(nextPage?.href, '/guide')
})

// ── Navigation ───────────────────────────────────────────────────────────────

const SECTIONS = [
    { key: 'guide', label: 'Guide' },
    { key: 'api', label: 'API' },
]

test('navigation puts every section at the top, with its pages and chapters below', () => {
    const pages = inSections('guide/01-intro', 'guide/02-setup/01-install', 'api/01-client', 'api/02-server')
    const { groups } = buildDocsNavigation(treeOf(pages), 'guide/01-intro', SECTIONS)

    assert.deepEqual(
        groups.map((group) => {
            return group.type === 'section'
                ? [
                      group.label,
                      group.entries.map((entry) => {
                          return entry.type === 'page' ? entry.item.href : entry.chapter
                      }),
                  ]
                : null
        }),
        [
            ['Guide', ['/', 'setup']],
            ['API', ['/api', '/api/server']],
        ],
    )
})

test('the group that holds the current page is the section, chapter or page it is in', () => {
    const pages = [loose('01-welcome'), ...inSections('guide/01-intro', 'guide/02-setup/01-install', 'api/01-client')]
    const holding = (current: string) => {
        const { groups } = buildDocsNavigation(treeOf(pages), current, SECTIONS)
        return groups.map((group) => {
            return holdsCurrentPage(group)
        })
    }

    assert.deepEqual(holding('guide/02-setup/01-install'), [false, true, false])
    assert.deepEqual(holding('api/01-client'), [false, false, true])
    assert.deepEqual(holding('01-welcome'), [true, false, false])
})

test('without sections, the chapter of the current page holds it', () => {
    const pages = [loose('01-welcome'), loose('02-setup/01-install'), loose('03-api/01-client')]
    const { groups } = buildDocsNavigation(
        buildDocsTree(pages, { sections: [], urls: { docsBase: '' } }),
        '03-api/01-client',
    )

    assert.deepEqual(
        groups.map((group) => {
            return [group.type, holdsCurrentPage(group)]
        }),
        [
            ['page', false],
            ['chapter', false],
            ['chapter', true],
        ],
    )
})

test('a section with no pages has no entry', () => {
    const pages = inSections('guide/01-intro')
    const { groups } = buildDocsNavigation(treeOf(pages), 'guide/01-intro', SECTIONS)
    assert.equal(groups.length, 1)
})

test('previous and next run across the sections', () => {
    const pages = inSections('guide/01-intro', 'guide/02-next', 'api/01-client', 'api/02-server')

    const last = buildDocsNavigation(treeOf(pages), 'guide/02-next', SECTIONS)
    assert.equal(last.previousPage?.href, '/')
    assert.equal(last.nextPage?.href, '/api')

    const opener = buildDocsNavigation(treeOf(pages), 'api/01-client', SECTIONS)
    assert.equal(opener.previousPage?.href, '/guide/next')
})

// ── Configuration ────────────────────────────────────────────────────────────

test('a section keeps its directory, and takes its label from the key', () => {
    const config = resolveConfig(
        { title: 'T', sections: { guide: { dir: './guide', label: 'The Guide' }, api: { dir: '../shared/api' } } },
        projectAt(tmpdir()),
    )
    assert.deepEqual(
        config.docs.sections.map(({ key, label, dir }) => {
            return { key, label, dir }
        }),
        [
            { key: 'guide', label: 'The Guide', dir: './guide' },
            { key: 'api', label: 'Api', dir: '../shared/api' },
        ],
    )
})

test('a section inside another is refused', () => {
    assert.throws(() => {
        return resolveConfig(
            { title: 'T', sections: { docs: { dir: './docs' }, api: { dir: './docs/api' } } },
            projectAt(tmpdir()),
        )
    }, /api: docs\/api is, or is inside, another/)
})

test('docsDir is read alongside sections only when set, and cannot hold one', () => {
    const sections = { guide: { dir: './guide' } }
    assert.equal(resolveConfig({ title: 'T', sections }, projectAt(tmpdir())).docs.dirInUse, false)
    assert.equal(resolveConfig({ title: 'T', sections, docsDir: './intro' }, projectAt(tmpdir())).docs.dirInUse, true)
    assert.equal(resolveConfig({ title: 'T' }, projectAt(tmpdir())).docs.dirInUse, true)
    assert.throws(() => {
        return resolveConfig(
            { title: 'T', docsDir: './docs', sections: { api: { dir: './docs/api' } } },
            projectAt(tmpdir()),
        )
    }, /api: docs\/api is, or is inside, another/)
})

test('a section cannot have the name of a language of the docs', () => {
    withTree(
        { 'guide/en/01-a.md': '# A', 'guide/it/01-a.md': '# A', 'it/en/01-b.md': '# B', 'it/it/01-b.md': '# B' },
        (root) => {
            assert.throws(() => {
                return resolveConfig(
                    { title: 'T', sections: { guide: { dir: './guide' }, it: { dir: './it' } } },
                    projectAt(root),
                )
            }, /section "it" has the name of a language/)
        },
    )
})

test('a section key is a url segment', () => {
    assert.throws(() => {
        return resolveConfig({ title: 'T', sections: { 'My Guide': { dir: './guide' } } }, projectAt(tmpdir()))
    }, /section key/)
})

test('sections have to agree on their languages', () => {
    withTree({ 'guide/en/01-a.md': '# A', 'guide/it/01-a.md': '# A', 'api/01-b.md': '# B' }, (root) => {
        assert.throws(() => {
            return resolveConfig(
                { title: 'T', sections: { guide: { dir: './guide' }, api: { dir: './api' } } },
                projectAt(root),
            )
        }, /sections disagree on their languages/)
    })
})

test("a mixed section names its stray by the section's own directory", () => {
    withTree(
        { 'content/guide/en/01-a.md': '# A', 'content/guide/it/01-a.md': '# A', 'content/guide/notes.md': '# N' },
        (root) => {
            assert.throws(() => {
                return resolveConfig({ title: 'T', sections: { guide: { dir: './content/guide' } } }, projectAt(root))
            }, /content\/guide\/notes\.md is not a locale, but en, it are/)
        },
    )
})

// ── Redirecting urls ─────────────────────────────────────────────────────────

test('every section opener, and the first section key, has a url that redirects', () => {
    withTree(
        {
            'guide/01-intro.md': '# Intro',
            'guide/02-next.md': '# Next',
            'api/01-client.md': '# Client',
            'api/02-server.md': '# Server',
        },
        (root) => {
            const roots = [
                { dir: join(root, 'guide'), section: 'guide' },
                { dir: join(root, 'api'), section: 'api' },
            ]
            assert.deepEqual(
                findAliases(roots).map((page) => {
                    return page.slug
                }),
                ['guide/intro', 'guide', 'api/client'],
            )
        },
    )
})

// ── Relative links ───────────────────────────────────────────────────────────

test('a relative link to a markdown file resolves to the page url', () => {
    withTree(
        { 'guide/01-intro.md': '', 'guide/02-setup/01-install.md': '', 'api/01-client.md': '', 'notes.md': '' },
        (root) => {
            const context = {
                roots: [
                    { dir: join(root, 'guide'), section: 'guide' },
                    { dir: join(root, 'api'), section: 'api' },
                ],
                locales: [],
                urls: () => {
                    return { docsBase: '/docs', deploymentBase: '/repo' }
                },
            }
            const from = join(root, 'guide', '01-intro.md')

            assert.equal(resolveDocLink('./02-setup/01-install.md', from, context), '/repo/docs/guide/setup/install')
            assert.equal(
                resolveDocLink('02-setup/01-install.md#steps', from, context),
                '/repo/docs/guide/setup/install#steps',
            )
            assert.equal(resolveDocLink('../api/01-client.md', from, context), '/repo/docs/api/client')

            // Left as written.
            assert.equal(resolveDocLink('https://example.dev/a.md', from, context), null)
            assert.equal(resolveDocLink('/docs/guide/intro', from, context), null)
            assert.equal(resolveDocLink('#steps', from, context), null)
            assert.equal(resolveDocLink('./image.png', from, context), null)
            assert.equal(resolveDocLink('../notes.md', from, context), null)

            assert.throws(() => {
                return resolveDocLink('./missing.md', from, context)
            }, /links to \.\/missing\.md, which does not exist/)
        },
    )
})

test('a link in a localised tree keeps its language', () => {
    withTree({ 'docs/it/01-intro.md': '', 'docs/it/02-guida.md': '' }, (root) => {
        const context = {
            roots: [{ dir: join(root, 'docs') }],
            locales: ['en', 'it'],
            urls: (locale?: string) => {
                return { docsBase: '', locale, defaultLocale: 'en' }
            },
        }
        assert.equal(resolveDocLink('./02-guida.md', join(root, 'docs', 'it', '01-intro.md'), context), '/it/guida')
    })
})

test('the rehype plugin rewrites the links of a tree', () => {
    withTree({ 'docs/01-intro.md': '', 'docs/02-next.md': '' }, (root) => {
        const link = (href: string) => {
            return { type: 'element', tagName: 'a', properties: { href }, children: [] }
        }
        const tree = {
            type: 'root',
            children: [{ type: 'element', tagName: 'p', children: [link('./02-next.md'), link('#top')] }],
        }

        const context = {
            roots: [{ dir: join(root, 'docs') }],
            locales: [],
            urls: () => {
                return { docsBase: '' }
            },
        }
        const plugin = rehypeLinks('jaad-doc-links', (href, from) => {
            return resolveDocLink(href, from, context)
        })
        plugin()(tree, { path: join(root, 'docs', '01-intro.md') })

        assert.deepEqual(
            tree.children[0].children.map((node) => {
                return node.properties.href
            }),
            ['/next', '#top'],
        )
    })
})
