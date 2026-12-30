/** The scaffolder run as a command, without installing what it writes. */

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { run } from '../../../tests/consumer.mjs'
import { filesIn } from '../../../tests/dist.mjs'
import { temporaryTree } from '../../../tests/tree.ts'
import { localDay } from '../lib.mjs'

const PACKAGE = fileURLToPath(new URL('..', import.meta.url))

/** Runs the command as npm does, so the commands it prints name npm. */
function create(cwd, ...args) {
    const env = { ...process.env, npm_config_user_agent: 'npm/11.0.0 node/v24.0.0' }
    const result = spawnSync('node', [join(PACKAGE, 'index.mjs'), ...args], { cwd, encoding: 'utf8', env })
    return { status: result.status, output: `${result.stdout}\n${result.stderr}` }
}

/** Every file of a project with its contents, by path. */
function contentsOf(project) {
    const files = filesIn(project).map((file) => {
        return [file, readFileSync(join(project, file), 'utf8')]
    })
    return Object.fromEntries(files)
}

const EVERY_TEMPLATE = [
    '.gitignore',
    'AGENTS.md',
    'CLAUDE.md',
    'astro.config.mjs',
    'package.json',
    'public/favicon.svg',
    'src/content.config.ts',
    'tsconfig.json',
]

const OWN_FILES = {
    docs: ['docs/01-introduction.md'],
    site: [
        'docs/01-introduction.md',
        'src/layouts/SiteLayout.astro',
        'src/pages/index.astro',
        'src/styles/site.css',
        'src/utils/base.ts',
    ],
    blog: ['blog/hello-world.md', 'blog/index.md'],
    'docs-blog': ['blog/hello-world.md', 'blog/index.md', 'docs/01-introduction.md'],
}

test('each template writes its files, and installs Astro and the site alone', () => {
    const parent = temporaryTree()
    for (const [template, own] of Object.entries(OWN_FILES)) {
        const { status, output } = create(parent, template, '--template', template, '--title', 'T', '--no-install')
        assert.equal(status, 0, output)

        const files = contentsOf(join(parent, template))
        assert.deepEqual(Object.keys(files).toSorted(), [...EVERY_TEMPLATE, ...own].toSorted(), template)
        assert.deepEqual(Object.keys(JSON.parse(files['package.json']).dependencies), ['astro', '@jaamd/site'])
    }
})

test('a new project has its title, a first post dated today and its next steps', () => {
    const parent = temporaryTree()
    // Read on both sides of the run: it may cross midnight.
    const before = localDay(new Date())
    const { output } = create(parent, 'my site', '--template', 'docs-blog', '--title', 'My "Site" $&', '--no-install')
    const after = localDay(new Date())

    const files = contentsOf(join(parent, 'my site'))
    assert.match(files['astro.config.mjs'], /title: "My \\"Site\\" \$&",/)
    const [, date] = files['blog/hello-world.md'].match(/^date: (.+)$/m)
    assert.ok([before, after].includes(date), date)
    assert.match(
        output,
        /cd "my site"\s[\s\S]*npm install\s[\s\S]*npm run dev\s[\s\S]*Start writing in docs\/ and blog\//,
    )
})

// The templates are only files on disk: nothing fails here when `files` forgets
// them, or npm drops one as it does a `.gitignore`, and everything once published.
test('the published scaffolder has every file of its templates', () => {
    // npm 11 prints an array of tarballs, npm 12 an object keyed by package name.
    const [tarball] = Object.values(JSON.parse(run('npm', ['pack', '--dry-run', '--json'], PACKAGE)))
    const packed = tarball.files.map((file) => {
        return file.path
    })
    const missing = filesIn(join(PACKAGE, 'templates')).filter((file) => {
        return !packed.includes(`templates/${file}`)
    })
    assert.deepEqual(missing, [])
})

test('--here adds what a project lacks, and changes nothing it has', () => {
    const manifest = { name: '@acme/lib', scripts: { test: 'node --test', dev: 'vite' } }
    const project = temporaryTree({
        // As some Windows editors write it, with a byte order mark.
        'package.json': '\uFEFF' + JSON.stringify(manifest, null, 4) + '\n',
        'docs/guides/setup.md': '# Setup\n',
        'public/favicon.ico': 'an icon',
        'src/pages/index.astro': '<h1>Mine</h1>\n',
    })
    // A link that points nowhere yet: writing through it would leave the project.
    const outside = join(temporaryTree(), 'planted.md')
    symlinkSync(outside, join(project, 'CLAUDE.md'))

    const { status, output } = create(project, '--here', '--template', 'site', '--no-install')
    assert.equal(status, 0, output)
    assert.match(output, /kept\s+docs\/\n/)
    assert.match(output, /kept\s+CLAUDE\.md\n/)
    assert.match(output, /updated\s+package\.json\n/)
    // Its `dev` starts something else.
    assert.match(output, /npx astro dev/)
    assert.equal(existsSync(outside), false)

    const files = contentsOf(project)
    assert.deepEqual(Object.keys(files).toSorted(), [
        '.gitignore',
        'AGENTS.md',
        'astro.config.mjs',
        'docs/guides/setup.md',
        'package.json',
        'public/favicon.ico',
        'src/content.config.ts',
        'src/pages/index.astro',
        'tsconfig.json',
    ])
    assert.match(files['astro.config.mjs'], /title: "Lib",/)
    assert.match(files['package.json'], /^ {4}"name": "@acme\/lib",$/m)

    const { type, scripts } = JSON.parse(files['package.json'])
    assert.equal(type, undefined)
    assert.deepEqual(Object.entries(scripts), [
        ['test', 'node --test'],
        ['dev', 'vite'],
        ['build', 'astro build'],
        ['preview', 'astro preview'],
    ])
})

test('--here takes only a page for a home page', () => {
    const project = temporaryTree({ 'src/pages/index.css': '', 'src/pages/index.json.ts': '' })
    const { status, output } = create(project, '--here', '--template', 'site', '--no-install')
    assert.equal(status, 0, output)
    assert.match(output, /created\s+src\/pages\/index\.astro\n/)
})

test('--here leaves a package.json that lacks nothing as it was', () => {
    const manifest = `{
    "files": ["dist"],
    "scripts": { "dev": "astro dev", "build": "astro build", "preview": "astro preview" },
    "devDependencies": { "astro": "^7.4.2", "@jaamd/site": "^3.0.0" }
}`
    const project = temporaryTree({ 'package.json': manifest })
    const { output } = create(project, '--here', '--template', 'docs', '--no-install')
    assert.match(output, /kept\s+package\.json/)
    assert.equal(readFileSync(join(project, 'package.json'), 'utf8'), manifest)
})

test('--here stops before it writes in a project the template does not fit', () => {
    const configurations = ['ts', 'mts', 'mjs', 'js'].flatMap((extension) => {
        return [`astro.config.${extension}`, `src/content.config.${extension}`]
    })
    const cases = [
        ...configurations.map((file) => {
            return { template: 'docs', file, message: `the project already has ${file}.` }
        }),
        // The build stops where the template has a page at / too.
        ...['docs', 'blog', 'docs-blog'].map((template) => {
            const file = 'src/pages/index.astro'
            return { template, file, message: `the project has a home page, ${file}:` }
        }),
        { template: 'docs', file: 'package.json', message: 'package.json is not valid JSON.' },
    ]

    for (const { template, file, message } of cases) {
        const project = temporaryTree({ [file]: '{ not json }' })
        const { status, output } = create(project, '--here', '--template', template, '--no-install')
        assert.equal(status, 1, file)
        assert.ok(output.includes(message), output)
        assert.match(output, /No files were changed/)
        assert.deepEqual(contentsOf(project), { [file]: '{ not json }' })
    }
})

test('a run that cannot start says why, and writes nothing', () => {
    const cases = {
        'without a terminal, give a directory or --here, and --template.': ['project'],
        'unknown template wiki; available: docs, site, blog, docs-blog.': ['project', '--template', 'wiki'],
        'taken exists and is not empty. Use --here inside it': ['taken', '--template', 'docs'],
    }
    const parent = temporaryTree({ 'taken/notes.txt': 'Mine.' })
    for (const [message, args] of Object.entries(cases)) {
        const { status, output } = create(parent, ...args)
        assert.equal(status, 1, message)
        assert.ok(output.includes(message), output)
    }
    assert.deepEqual(filesIn(parent), ['taken/notes.txt'])
})
