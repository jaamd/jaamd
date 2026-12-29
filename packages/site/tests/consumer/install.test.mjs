import assert from 'node:assert/strict'
import { cpSync, writeFileSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { walk, packageClasses, missingFrom } from '../docs-dist.mjs'
import {
    ASTRO,
    STRICTEST_TSCONFIG,
    TYPESCRIPT,
    cleanupTemporaryDirectories,
    jaamdOverride,
    packPackage,
    run,
    temporaryDirectory,
} from './helpers.mjs'

// Every entry a project imports from TypeScript.
const ENTRIES = `import site, { type OgImageRenderer, type SiteUserConfig } from '@jaamd/site'
import { getBlogIndex, getPost, getPosts, indexPagePaths, postPaths, type BlogPost } from '@jaamd/site/blog'
import { collections } from '@jaamd/site/collections'
import { docPaths, getDoc, getDocs, type PageMeta } from '@jaamd/site/docs'
import { markdownPathFor } from '@jaamd/site/negotiation'

export const blog = [getBlogIndex, getPost, getPosts, indexPagePaths, postPaths]
export const docs = [docPaths, getDoc, getDocs]
export const entries = [site, collections, markdownPathFor]
export type Types = OgImageRenderer | SiteUserConfig | BlogPost | PageMeta
`

const HERE = dirname(fileURLToPath(import.meta.url))
const PKG = join(HERE, '..', '..')

/** The built files, read once: each by its path, and the CSS of all of them. */
function snapshot(dist) {
    const contents = new Map(
        walk(dist).map((file) => {
            return [file.slice(dist.length), readFileSync(file, 'utf8')]
        }),
    )

    return {
        read: (relative) => {
            const file = contents.get('/' + relative)
            assert.ok(file !== undefined, `${relative} was not built`)
            return file
        },
        css: [...contents]
            .filter(([file]) => {
                return file.endsWith('.css') || file.endsWith('.html')
            })
            .map(([, body]) => {
                return body
            })
            .join('\n'),
    }
}

/**
 * Installs the packed tarball into a throwaway project, the way a reader would.
 * What only an install can break is tested here: transitive resolution, the
 * closed list of exports, .astro files shipped as source. What the site does
 * with the docs and the posts is tested on the fixtures, in tests/build.
 */
describe('a project that installed the published tarball', () => {
    let project
    let tarball
    let built

    before(() => {
        tarball = packPackage(PKG)

        project = temporaryDirectory('jaamd-consumer-')
        cpSync(join(HERE, 'fixture'), project, { recursive: true })
        writeFileSync(
            join(project, 'package.json'),
            JSON.stringify(
                {
                    name: 'consumer-test',
                    private: true,
                    type: 'module',
                    dependencies: {
                        astro: ASTRO,
                        '@jaamd/site': tarball,
                    },
                    devDependencies: TYPESCRIPT,
                    overrides: jaamdOverride(),
                },
                null,
                2,
            ),
        )

        writeFileSync(join(project, 'tsconfig.json'), STRICTEST_TSCONFIG)
        writeFileSync(join(project, 'src/entries.ts'), ENTRIES)

        run('npm', ['install', '--no-audit', '--no-fund'], project)
        run('npx', ['jaad', 'new', 'Written by the bin'], project)
        run('npx', ['jaab', 'new', 'Posted by the bin'], project)
        run('npx', ['astro', 'build'], project)
        built = snapshot(join(project, 'dist'))
    })

    after(cleanupTemporaryDirectories)

    test('jaad new writes a page the build publishes', () => {
        assert.match(built.read('written-by-the-bin/index.html'), /<title>Written by the bin \| Consumer Test<\/title>/)
    })

    test('jaab new writes a post the build publishes, in the feed too', () => {
        assert.match(built.read('blog/posted-by-the-bin/index.html'), /<h1>Posted by the bin<\/h1>/)
        assert.match(built.read('blog/rss.xml'), /Posted by the bin/)
    })

    test('the published sources type-check under strictest', () => {
        run('npx', ['tsc', '--noEmit'], project)
    })

    test('the config reaches the head of the page', () => {
        const home = built.read('index.html')
        assert.match(home, /<link rel="canonical" href="https:\/\/example\.dev/)
        assert.match(home, /<img src="\/logo\.svg"/, 'logo not rendered')
        assert.match(home, /<meta name="consumer-probe" content="ok"/, 'head entry not injected')
        assert.match(
            built.read('404.html'),
            /<title>404 \| Consumer Test<\/title>/,
            "the 404 page does not carry the consumer's own title",
        )
        assert.doesNotMatch(home, /property="og:image"/, 'a missing social image was advertised')
        assert.match(home, /name="twitter:card" content="summary"/)
    })

    test("a page of the consumer's own keeps its local layout", () => {
        const custom = built.read('about/index.html')
        assert.match(custom, /<title>About \| Consumer Test<\/title>/)
        assert.match(custom, /<body data-site-layout>/)
        assert.doesNotMatch(custom, /site-chrome/)
    })

    test("the package's own styles survive a transitive install", () => {
        const classes = packageClasses(join(PKG, 'src'))
        assert.deepEqual(missingFrom(built.css, classes), [], 'package classes missing from the CSS')
        assert.ok(
            built.css.includes('var(--shiki-light)'),
            "jaamd's dual-theme CSS did not survive the transitive install",
        )
        assert.ok(built.css.includes('--jaamd-'), 'jaamd markdown styles missing')
    })

    test('src/jaamd.css overrides colours and widths alike', () => {
        // The convention is worthless unless it lands after the package's tokens.
        const tokenAt = built.css.indexOf('--color-background:')
        const overrideAt = built.css.indexOf('#3b5bdb')
        assert.notEqual(overrideAt, -1, 'src/jaamd.css was not picked up')
        assert.ok(overrideAt > tokenAt, 'src/jaamd.css loaded before the package tokens, so it cannot override them')

        const width = built.css.lastIndexOf('--site-content-width:')
        assert.notEqual(width, -1, 'the layout tokens did not ship')
        assert.match(
            built.css.slice(width, width + 40),
            /--site-content-width:\s*71rem/,
            'the content width override did not win',
        )
    })
    test('the tarball ships the sources, the stylesheets and the bins, not the tests', () => {
        const listing = run('tar', ['-tzf', tarball], project)
        for (const file of ['bin/jaad.mjs', 'bin/jaab.mjs', 'dist/site.css', 'src/shell/blog/routes/post.astro']) {
            assert.ok(listing.includes(`package/${file}`), `${file} is not in the tarball`)
        }
        assert.doesNotMatch(listing, /package\/tests\//)
    })
})
