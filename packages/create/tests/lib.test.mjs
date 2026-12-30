import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import {
    completeManifest,
    devCommand,
    formatManifest,
    HELP,
    localDay,
    packageManager,
    parseArgs,
    placeOf,
    quoteArg,
    titleFrom,
} from '../lib.mjs'
import { TEMPLATES } from '../templates.mjs'

// ── Arguments ────────────────────────────────────────────────────────────────

test('a directory is the target, and what no option says is left open', () => {
    const args = parseArgs(['my-docs'])
    assert.equal(args.dir, 'my-docs')
    assert.equal(args.here, false)
    assert.equal(args.template, undefined)
    assert.equal(args.install, undefined)
})

test('--no-install is the opposite of --install', () => {
    assert.equal(parseArgs(['--install']).install, true)
    assert.equal(parseArgs(['--no-install']).install, false)
})

test('a blank title is none, so it is asked for or taken from the project', () => {
    assert.equal(parseArgs(['--title', ' My Site ']).title, 'My Site')
    assert.equal(parseArgs(['--title', ' ']).title, undefined)
})

test('an unknown template names the ones that exist', () => {
    assert.throws(() => {
        return parseArgs(['--template', 'wiki'])
    }, /unknown template wiki; available: docs, site, blog, docs-blog\./)
})

test('the help lists every template', () => {
    for (const [name, { hint }] of Object.entries(TEMPLATES)) {
        assert.match(HELP, new RegExp(`^ +${name} +${hint}$`, 'm'))
    }
})

test('--here and a directory are mutually exclusive', () => {
    assert.throws(() => {
        return parseArgs(['--here', 'x'])
    }, /cannot be used together/)
    assert.throws(() => {
        return parseArgs(['a', 'b'])
    }, /only one directory/)
})

test('the -- npm leaves in place is no directory', () => {
    const args = parseArgs(['my-docs', '--', '--template', 'site'])
    assert.equal(args.dir, 'my-docs')
    assert.equal(args.template, 'site')
})

// ── The current directory, however it is spelled ─────────────────────────────

test('every spelling of the current directory becomes --here', () => {
    for (const spelling of ['.', './', './/', resolve('.')]) {
        assert.deepEqual(placeOf(spelling), { dir: null, here: true }, spelling)
        assert.equal(parseArgs([spelling]).here, true, spelling)
    }
})

test('a typed directory loses its spaces and expands ~', () => {
    assert.deepEqual(placeOf('  my-docs '), { dir: 'my-docs', here: false })
    assert.deepEqual(placeOf('~/my-docs'), { dir: join(homedir(), 'my-docs'), here: false })
    assert.deepEqual(placeOf('   '), { dir: null, here: false })
})

// ── Presentation ─────────────────────────────────────────────────────────────

test('a package name becomes a title worth offering', () => {
    assert.equal(titleFrom('my-docs'), 'My Docs')
    assert.equal(titleFrom('@acme/my-library'), 'My Library')
    assert.equal(titleFrom('docs.site_name'), 'Docs Site Name')
    assert.equal(titleFrom(''), 'My Site')
})

test('a path is quoted only when a shell would need it', () => {
    assert.equal(quoteArg('my-docs'), 'my-docs')
    assert.equal(quoteArg('./a/b@c'), './a/b@c')
    assert.equal(quoteArg('my docs'), '"my docs"')
    assert.equal(quoteArg('a"b'), '"a\\"b"')
})

test('the package manager comes from the agent that invoked us', () => {
    const agent = process.env.npm_config_user_agent
    try {
        for (const [ua, expected] of [
            ['pnpm/10.0.0 npm/? node/v22', 'pnpm'],
            ['yarn/4.0.0 npm/? node/v22', 'yarn'],
            ['bun/1.0.0', 'bun'],
            ['npm/10.0.0 node/v22', 'npm'],
            ['', 'npm'],
        ]) {
            process.env.npm_config_user_agent = ua
            assert.equal(packageManager(), expected, ua)
        }
    } finally {
        if (agent === undefined) {
            delete process.env.npm_config_user_agent
        } else {
            process.env.npm_config_user_agent = agent
        }
    }
})

test('Astro starts with the dev script, unless that starts something else', () => {
    assert.equal(devCommand('pnpm', 'astro dev --host'), 'pnpm run dev')
    assert.equal(devCommand('pnpm', 'vite'), 'pnpm exec astro dev')
    assert.equal(devCommand('bun', 'vite'), 'bunx astro dev')
})

// ── The manifest ────────────────────────────────────────────────────────────

const DEPENDENCIES = { dependencies: { astro: '^7', '@jaamd/site': '^1' } }

test('a new manifest is a private ES module with the scripts and dependencies', () => {
    assert.deepEqual(completeManifest(null, { name: 'my-docs', ...DEPENDENCIES }), {
        name: 'my-docs',
        private: true,
        type: 'module',
        scripts: { dev: 'astro dev', build: 'astro build', preview: 'astro preview' },
        dependencies: { astro: '^7', '@jaamd/site': '^1' },
    })
})

test('an existing manifest keeps its scripts in place and gains the missing ones after them', () => {
    const existing = { name: 'lib', scripts: { test: 'node --test', build: 'tsc' } }
    const manifest = completeManifest(existing, DEPENDENCIES)

    assert.deepEqual(Object.entries(manifest.scripts), [
        ['test', 'node --test'],
        ['build', 'tsc'],
        ['dev', 'astro dev'],
        ['preview', 'astro preview'],
    ])
    assert.equal(manifest.type, undefined)
    assert.deepEqual(existing.scripts, { test: 'node --test', build: 'tsc' }, 'the input was changed')
})

test('a dependency declared anywhere is not added again', () => {
    const existing = {
        scripts: { dev: 'astro dev', build: 'astro build', preview: 'astro preview' },
        devDependencies: { astro: '^7.3.1', '@jaamd/site': '^0.6.1' },
    }
    assert.deepEqual(completeManifest(existing, DEPENDENCIES), existing)
})

test('the manifest keeps the indentation of the file it replaces', () => {
    assert.equal(formatManifest({ a: 1 }), '{\n  "a": 1\n}\n')
    assert.equal(formatManifest({ a: 1 }, '{\n    "name": "x"\n}\n'), '{\n    "a": 1\n}\n')
    assert.equal(formatManifest({ a: 1 }, '{\n\t"name": "x"\n}\n'), '{\n\t"a": 1\n}\n')
})

// ── The date ─────────────────────────────────────────────────────────────────

test('a post is dated by the day where it is written', (t) => {
    // Kiritimati is UTC+14: its first hours of a day are the day before in UTC.
    const zone = process.env.TZ
    process.env.TZ = 'Pacific/Kiritimati'
    t.after(() => {
        if (zone === undefined) {
            delete process.env.TZ
        } else {
            process.env.TZ = zone
        }
    })

    assert.equal(localDay(new Date('2026-01-05T00:30:00+14:00')), '2026-01-05')
})
