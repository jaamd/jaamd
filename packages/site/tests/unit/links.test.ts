import type { SiteUserConfig } from '../../src/config.ts'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { temporaryTree } from '../../../../tests/tree.ts'
import { installLinkPlugin, resolveLink } from '../../src/content/link-plugins.ts'
import { linkRoots } from '../../src/setup/links.ts'
import { projectAt, resolveIn } from '../resolve.ts'

/** The pages the links of a file lead to, in a site with `options` and `files`. */
const linksFrom = (file: string, files: string[], options: Omit<SiteUserConfig, 'title'>) => {
    const tree = [file, ...files].map((path) => {
        return [path, '# Page']
    })
    const root = temporaryTree(Object.fromEntries(tree))
    const config = resolveIn(projectAt(root), { title: 'T', ...options })
    const roots = linkRoots(config, root, '/repo')

    return (href: string) => {
        return resolveLink(href, join(root, file), roots)
    }
}

const SECTIONS = { guide: { dir: './guide' }, api: { dir: './api' } }

test('a link to a Markdown file leads to its page, in any section and from the docs to the blog', () => {
    const files = ['guide/02-setup/01-install.md', 'api/01-client.md', 'blog/2026-11-22-hello.md', 'blog/index.md']
    const follow = linksFrom('guide/01-intro.md', files, {
        docs: { routeBase: '/docs', sections: SECTIONS },
        blog: { routeBase: '/blog' },
    })

    assert.equal(follow('./02-setup/01-install.md'), '/repo/docs/guide/setup/install/')
    assert.equal(follow('02-setup/01-install.md#steps'), '/repo/docs/guide/setup/install/#steps')
    assert.equal(follow('../api/01-client.md'), '/repo/docs/api/client/')
    assert.equal(follow('../blog/2026-11-22-hello.md'), '/repo/blog/hello/')
    assert.equal(follow('../blog/index.md'), '/repo/blog/')
})

test('any other link stays as written', () => {
    const follow = linksFrom('docs/01-intro.md', ['notes.md'], { docs: {} })

    for (const href of [
        'https://example.dev/a.md',
        '/guide/intro.md',
        '#steps',
        './image.png',
        '../notes.md',
        '100%.md',
    ]) {
        assert.equal(follow(href), null, href)
    }
})

test('a link to a file that is not there stops the build', () => {
    const follow = linksFrom('docs/01-intro.md', [], { docs: {} })
    assert.throws(() => {
        follow('./missing.md')
    }, /^Error: jaamd: \S+\/docs\/01-intro\.md links to \.\/missing\.md, which does not exist$/)
})

test('a link keeps the language of the file it leads to', () => {
    const files = ['docs/en/01-intro.md', 'docs/it/02-guida.md', 'docs/fr/01-intro.md']
    const follow = linksFrom('docs/it/01-intro.md', files, { docs: { locales: ['en', 'it'] } })

    assert.equal(follow('./02-guida.md'), '/repo/it/guida/')
    assert.equal(follow('../en/01-intro.md'), '/repo/intro/')
    assert.equal(follow('../fr/01-intro.md'), null, 'the language is not published')
})

// ── The Markdown processors ──────────────────────────────────────────────────

const link = (href: string) => {
    return { type: 'element', tagName: 'a', properties: { href }, children: [] }
}

/** Roots that send `next.md` to `page`. */
const leadingTo = (page: string) => {
    const dir = temporaryTree({ 'next.md': '# Next' })
    const roots = [
        {
            dir,
            hrefOf: () => {
                return page
            },
        },
    ]
    return { roots, from: join(dir, 'intro.md') }
}

// Astro compares the config as JSON, and renders its content again when it differs.
test('another address, or a file by another name, changes the config', () => {
    const configOf = (files: string[], routeBase: string) => {
        const tree = files.map((path) => {
            return [path, '# Page']
        })
        const root = temporaryTree(Object.fromEntries(tree))
        const config = resolveIn(projectAt(root), { title: 'T', docs: { routeBase } })

        const processor = { name: 'satteri', options: {} }
        installLinkPlugin(processor, linkRoots(config, root, '/'))
        return JSON.stringify(processor)
    }

    const config = configOf(['docs/01-intro.md', 'docs/02-guide.md'], '/')
    assert.equal(configOf(['docs/01-intro.md', 'docs/02-guide.md'], '/'), config, 'wherever the project is')
    assert.notEqual(configOf(['docs/01-intro.md', 'docs/02-guide.md'], '/docs'), config)
    assert.notEqual(configOf(['docs/01-intro.md', 'docs/02-setup.md'], '/'), config)
})

// Setup runs again on every dev restart, against the same processor.
test('unified gets the plugin once, with the roots of the last setup', () => {
    type Plugin = () => (tree: unknown, file: { path: string }) => void
    const processor = { name: 'unified', options: { rehypePlugins: [] as Plugin[] } }
    const { roots, from } = leadingTo('/next/')

    installLinkPlugin(processor, [])
    installLinkPlugin(processor, roots)
    const [plugin, ...others] = processor.options.rehypePlugins
    assert.equal(others.length, 0)

    const paragraph = { type: 'element', tagName: 'p', children: [link('./next.md'), link('#top')] }
    plugin!()({ type: 'root', children: [paragraph] }, { path: from })
    assert.deepEqual(
        paragraph.children.map((node) => {
            return node.properties.href
        }),
        ['/next/', '#top'],
    )
})

test('Sätteri gets it once too', () => {
    interface Plugin {
        element: { visit: (node: unknown, context: unknown) => void }
    }
    const processor = { name: 'satteri', options: { hastPlugins: [] as Plugin[] } }
    const { roots, from } = leadingTo('/next/')

    installLinkPlugin(processor, [])
    installLinkPlugin(processor, roots)
    const [plugin, ...others] = processor.options.hastPlugins
    assert.equal(others.length, 0)

    const set: unknown[] = []
    const context = {
        fileURL: pathToFileURL(from),
        setProperty: (_node: unknown, name: string, value: string) => {
            set.push([name, value])
        },
    }
    plugin!.element.visit(link('./next.md'), context)
    plugin!.element.visit(link('#top'), context)
    assert.deepEqual(set, [['href', '/next/']])
})
