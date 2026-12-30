import type { SiteUserConfig } from '../../src/config.ts'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { temporaryTree } from '../../../../tests/tree.ts'
import { parseConfig, resolveOgImageRenderer, resolveStylesheets } from '../../src/config.ts'
import { projectAt, resolveIn } from '../resolve.ts'

/** A site with docs and `options`, some of which may be wrong. */
const withOptions = (options: Record<string, unknown>) => {
    return { title: 'T', docs: {}, ...options } as SiteUserConfig
}

/** What the config says when `options` stop it. */
const refusalOf = (options: Record<string, unknown>): string => {
    try {
        parseConfig(withOptions(options))
    } catch (error) {
        return (error as Error).message
    }
    return 'accepted'
}

// ── Options that stop the config ─────────────────────────────────────────────

test('a site publishes docs, a blog, or both', () => {
    assert.throws(() => {
        parseConfig({ title: 'T' })
    }, /jaamd: site\(\) publishes nothing yet\. Add docs: \{\}, blog: \{\}, or both\./)
})

test('every wrong option is named, with where it is', () => {
    const refusal = refusalOf({
        title: 1,
        docs: { routebase: '/manual', sections: { api: { dir: './api', lable: 'API' } } },
        nav: [{ label: 'Blog', href: '/blog', target: '_blank' }],
    })
    assert.match(refusal, /^jaamd: invalid configuration\n/)
    assert.match(refusal, /expected string, received number\n\s+→ at title/)
    assert.match(refusal, /Unrecognized key: "routebase"\n\s+→ at docs\n/)
    assert.match(refusal, /Unrecognized key: "lable"\n\s+→ at docs\.sections\.api/)
    assert.match(refusal, /Unrecognized key: "target"\n\s+→ at nav\[0\]/)
})

test('a value that is not one of a few says which they are', () => {
    assert.match(refusalOf({ theme: 'solarized' }), /unknown theme; available: default, .*dracula/)
    assert.match(refusalOf({ appearance: 'system' }), /unknown appearance; available: auto, light, dark/)
    assert.match(refusalOf({ footer: { message: 'MIT' } }), /footer is one line of text, or false to remove it/)
    assert.match(refusalOf({ lang: 'en_US' }), /lang must be a language tag, such as "en" or "pt-BR"/)
})

test('interface strings are those of the site, by language', () => {
    assert.match(refusalOf({ ui: { it: { 'search.placeholer': 'Cerca' } } }), /"search\.placeholer"\n\s+→ at ui\.it/)
    assert.match(refusalOf({ ui: { italiano: {} } }), /not a locale code\n\s+→ at ui\.italiano/)
})

test('an image is a public url, neither a source file nor protocol-relative', () => {
    for (const option of ['logo', 'ogImage']) {
        assert.equal(refusalOf({ [option]: '/image.png' }), 'accepted')
        assert.equal(refusalOf({ [option]: 'https://cdn.example.dev/image.png' }), 'accepted')
        assert.match(refusalOf({ [option]: './src/image.png' }), /must be a public url/)
        assert.match(refusalOf({ [option]: '//cdn.example.dev/image.png' }), /must be a public url/)
    }
})

test('a link is a path or an address a browser opens, never a script', () => {
    const linkOptions = (href: string) => {
        return [{ homeLink: href }, { nav: [{ label: 'x', href }] }, { social: { x: href } }]
    }

    for (const options of [...linkOptions('/about/'), ...linkOptions('mailto:me@example.dev')]) {
        assert.equal(refusalOf(options), 'accepted')
    }
    for (const options of [...linkOptions('javascript:alert(1)'), ...linkOptions('data:text/html,x')]) {
        assert.match(refusalOf(options), /must be a path or an http\(s\), mailto or tel URL/)
    }
})

test('the default author of the docs, or of the blog, is one of authors', () => {
    const blog = { author: 'ada' }
    assert.match(
        refusalOf({ blog }),
        /jaamd: blog\.author is "ada", which authors does not list\n {2}Add it to authors/,
    )
    assert.match(refusalOf({ docs: { author: 'ada' } }), /jaamd: docs\.author is "ada"/)
    assert.equal(refusalOf({ blog, authors: { ada: { name: 'Ada' } } }), 'accepted')
})

// ── What the project tells ───────────────────────────────────────────────────

test("the description, the icon and the image of the site are found in the project's files", () => {
    const root = temporaryTree({
        'package.json': JSON.stringify({ description: 'A project.' }),
        'static/favicon.ico': '',
        'static/og-image.webp': '',
    })
    const project = projectAt(root, { publicDir: join(root, 'static') })

    const { description, favicon, ogImage } = resolveIn(project, withOptions({}))
    assert.deepEqual(
        { description, favicon, ogImage },
        {
            description: 'A project.',
            favicon: '/favicon.ico',
            ogImage: '/og-image.webp',
        },
    )
    assert.equal(resolveIn(project, withOptions({ ogImage: false })).ogImage, false)
})

test('a project with none of them has none', () => {
    const { description, favicon, ogImage, repoUrl } = resolveIn(projectAt(temporaryTree()), withOptions({}))
    assert.deepEqual(
        { description, favicon, ogImage, repoUrl },
        {
            description: undefined,
            favicon: null,
            ogImage: false,
            repoUrl: null,
        },
    )
})

test("the project's stylesheet is jaamd.css in its source directory", () => {
    const root = temporaryTree({ 'source/jaamd.css': '' })
    const config = parseConfig(withOptions({}))

    const project = projectAt(root, { srcDir: join(root, 'source') })
    assert.equal(resolveStylesheets(config, project).user, join(root, 'source/jaamd.css'))
    assert.equal(resolveStylesheets(config, projectAt(root)).user, null)
})

test('a renderer of social cards that is not there stops the build', () => {
    const project = projectAt(temporaryTree({ 'src/card.ts': '' }))
    const rendererOf = (ogImageRenderer: string) => {
        return resolveOgImageRenderer(parseConfig(withOptions({ ogImageRenderer })), project)
    }

    assert.equal(rendererOf('./src/card.ts'), join(project.root, 'src/card.ts'))
    assert.throws(() => {
        rendererOf('./src/cards.ts')
    }, /ogImageRenderer is "\.\/src\/cards\.ts", which does not exist/)
})

test("the languages of the site are the docs', then the blog's others", () => {
    const files = ['docs/en/01-a.md', 'docs/it/01-a.md', 'blog/en/a.md', 'blog/fr/a.md'].map((file) => {
        return [file, '# Page']
    })
    const project = projectAt(temporaryTree(Object.fromEntries(files)))

    const { locales, defaultLocale } = resolveIn(project, withOptions({ blog: { routeBase: '/blog' } }))
    assert.deepEqual(
        locales.map(({ code }) => {
            return code
        }),
        ['en', 'it', 'fr'],
    )
    assert.equal(defaultLocale, 'en')
})
