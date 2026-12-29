import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pageCss as pageCssIn, readBuilt } from '../../../tests/dist.mjs'

export { allCss, brokenLinks, missingFrom, packageClasses, walk } from '../../../tests/dist.mjs'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const DIST = join(ROOT, 'tests', 'fixture-blog', 'dist')

/** A file of the fixture's build, by its path inside `dist`. */
export function built(relative) {
    return readBuilt(DIST, relative)
}

/** The stylesheets a page of the fixture loads. */
export function pageCss(relative) {
    return pageCssIn(DIST, relative)
}
