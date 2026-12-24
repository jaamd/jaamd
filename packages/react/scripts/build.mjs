#!/usr/bin/env node
/**
 * Builds dist/: the compiled sources and a copy of core's stylesheets. Copies,
 * not imports: every bundler takes them, and a page can link them as they are.
 */

import { execFileSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(ROOT, 'dist')
const CORE = dirname(fileURLToPath(import.meta.resolve('@jaamd/core/styles.css')))

rmSync(DIST, { recursive: true, force: true })

const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'))
execFileSync(process.execPath, [tsc, '-p', join(ROOT, 'tsconfig.build.json')], { stdio: 'inherit' })

for (const stylesheet of ['default.css', 'styles.css', 'shiki-dual.css']) {
    cpSync(join(CORE, stylesheet), join(DIST, stylesheet))
}
cpSync(join(CORE, 'themes'), join(DIST, 'themes'), {
    recursive: true,
    filter: (source) => {
        return !/\.(js|ts)$/.test(source)
    },
})
