#!/usr/bin/env node
/**
 * Usage: node scripts/release.mjs <version>
 *
 * Sets every package under packages/ to <version>, commits, and creates the
 * `v<version>` tag. Pushing the tag publishes them all.
 */

import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const [version] = process.argv.slice(2)

const fail = (message) => {
    console.error(`release: ${message}`)
    process.exit(1)
}
const git = (...args) => {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
}

// The tag repeats the version as written, while pnpm would turn `patch` or `3.0.2x` into another.
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version ?? '')) {
    fail('usage: node scripts/release.mjs <version>')
}

// A release is cut from main as it is on origin: the tag is pushed with it.
git('fetch', '--quiet', 'origin', 'main')
const isOnMain = git('branch', '--show-current') === 'main'
const isLevel = git('rev-parse', 'HEAD') === git('rev-parse', 'origin/main')
if (!isOnMain || !isLevel) {
    fail('releases are cut from main, level with origin/main')
}

// It stops on uncommitted changes, on an invalid version and on the current one.
execFileSync('pnpm', ['--recursive', '--filter', './packages/*', 'version', version], { cwd: ROOT, stdio: 'inherit' })

const tag = `v${version}`
git('commit', '--all', '-m', `chore: release ${version}`)
git('tag', '-a', tag, '-m', tag)

console.log(`Publish with: git push --atomic origin main ${tag}`)
