import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { parseConfig, resolveStylesheets } from '../../../src/config.ts'
import { uiString } from '../../../src/content/ui.ts'
import { ENGLISH_UI } from '../../../src/content/ui/en.ts'
import { ITALIAN_UI } from '../../../src/content/ui/it.ts'
import { projectAt, resolveDocs, resolveIn } from '../../resolve.ts'

// Resolved outside a repository, so nothing is inferred and the defaults show.
const bare = (over = {}) => {
    return resolveIn(projectAt('/'), { title: 'T', docs: {}, ...over })
}

/** As `bare`, for the options of the docs. */
const docs = (over = {}) => {
    return resolveDocs(over, '/')
}

test('title is the only thing you must supply', () => {
    const config = bare()
    assert.equal(config.title, 'T')
    assert.equal(config.docs?.dir, './docs')
    assert.equal(config.docs?.base, '')
    assert.equal(config.docs?.pages, true)
    assert.equal(config.blog, null)
    assert.equal(config.lang, 'en')
    assert.deepEqual(config.nav, [])
    assert.deepEqual(config.social, {})
})

test('the sidebar folds only when asked', () => {
    assert.equal(docs().collapsibleSidebar, false)
    assert.equal(docs({ collapsibleSidebar: true }).collapsibleSidebar, true)
})

test('the default author must be in authors', () => {
    assert.throws(() => {
        return docs({ author: 'ada' })
    }, /jaamd: docs\.author is "ada", which authors does not list/)
    assert.equal(bare({ docs: { author: 'ada' }, authors: { ada: { name: 'Ada' } } }).docs?.author, 'ada')
})

test('lang has to be a language tag', () => {
    assert.equal(bare({ lang: 'pt-BR' }).lang, 'pt-BR')
    assert.throws(() => {
        return bare({ lang: 'en_US' })
    }, /lang must be a language tag/)
})

test('a missing title is rejected rather than defaulted', () => {
    assert.throws(() => {
        return parseConfig({ docs: {} } as never)
    }, /title: Invalid input/)
})

test('the appearance follows the reader unless it is pinned', () => {
    assert.equal(bare().appearance, 'auto')
    assert.equal(bare({ appearance: 'dark' }).appearance, 'dark')
})

test('an appearance that is not a mode lists the ones that are', () => {
    assert.throws(
        () => {
            return bare({ appearance: 'system' })
        },
        (error: Error) => {
            assert.match(error.message, /\n {2}appearance: /)
            assert.match(error.message, /auto, light, dark/)
            return true
        },
    )
})

// ── What the terminal says when the config is wrong ──────────────────────────

test('a misspelt option is an error naming the real one', () => {
    assert.throws(
        () => {
            return docs({ routebase: '/manual' })
        },
        (error: Error) => {
            assert.match(error.message, /unknown option docs\.routebase/)
            assert.match(error.message, /did you mean docs\.routeBase\?/)
            return true
        },
    )
})

test('an option that does not exist lists the ones that do', () => {
    assert.throws(() => {
        return bare({ sidebar: [] })
    }, /unknown option sidebar[\s\S]*available: title/)
})

test('every problem is reported at once, one per line', () => {
    assert.throws(
        () => {
            return parseConfig({ title: 1, logo: './x.svg', docs: {} } as never)
        },
        (error: Error) => {
            assert.match(error.message, /^jaamd: invalid configuration\n/)
            assert.match(error.message, /\n {2}title: /)
            assert.match(error.message, /\n {2}logo: /)
            return true
        },
    )
})

test('an explicit edit link is used verbatim', () => {
    assert.equal(
        docs({ editLink: 'https://git.example.dev/r/edit/main/docs/:path' }).editBase,
        'https://git.example.dev/r/edit/main/docs/:path',
    )
})

test('edit link and repository degrade to null outside a repository', () => {
    const config = bare()
    assert.equal(config.docs?.editBase, null)
    assert.equal(config.repoUrl, null)
})

test('editLink false disables it even inside a repository', () => {
    assert.equal(docs({ editLink: false }).editBase, null)
})

test('the shorthand and full theme forms both parse', () => {
    assert.equal(bare({ theme: 'dracula' }).theme, 'dracula')
    assert.deepEqual(bare({ theme: { light: 'a', dark: 'b' } }).theme, {
        light: 'a',
        dark: 'b',
    })
})

test('an unknown theme is a build error, not a silent fallback', () => {
    assert.throws(
        () => {
            return bare({ theme: 'solarized' })
        },
        (e: Error) => {
            return /unknown theme/.test(String(e)) && /dracula/.test(String(e))
        },
    )
})

test('social accepts a bare url or a full entry', () => {
    const { social } = bare({
        social: {
            github: 'https://github.com/o/r',
            forum: { href: 'https://f.dev', label: 'Forum', svg: '<svg/>' },
        },
    })
    assert.equal(social.github, 'https://github.com/o/r')
    assert.deepEqual(social.forum, {
        href: 'https://f.dev',
        label: 'Forum',
        svg: '<svg/>',
    })
})

// ── The footer, which is one free line and not a shape ───────────────────────

test('an unset footer stays unset, so the component supplies the credit', () => {
    assert.equal(bare().footer, undefined)
})

test('a footer line is taken verbatim, placeholder and all', () => {
    assert.equal(bare({ footer: '© 2026 Me' }).footer, '© 2026 Me')
    assert.equal(bare({ footer: '© 2026 Me · :credit' }).footer, '© 2026 Me · :credit')
})

// The footer component reads `false`: the parse must keep it.
test('footer false survives the parse, so the component can act on it', () => {
    assert.equal(bare({ footer: false }).footer, false)
})

// A footer written as an object is refused, and the error says how to write it.
test('a footer object is refused with its replacement spelled out', () => {
    assert.throws(
        () => {
            return bare({ footer: { message: 'MIT', copyright: '© 2026' } })
        },
        (error: Error) => {
            assert.match(error.message, /\n {2}footer: /)
            assert.match(error.message, /single string/)
            assert.match(error.message, /:credit/)
            return true
        },
    )
})

// ── The mount point, which every internal link is built from ─────────────────

test('the mount point gets one leading slash and no trailing one', () => {
    const at = (routeBase: string) => {
        return docs({ routeBase }).base
    }
    assert.equal(at('/docs'), '/docs')
    assert.equal(at('docs'), '/docs', 'a missing slash made every link relative')
    assert.equal(at('/docs/'), '/docs')
    assert.equal(at('/manual/guide'), '/manual/guide')
})

test('the root mount point is empty, so links stay single-slashed', () => {
    assert.equal(docs({ routeBase: '/' }).base, '')
})

test('a logo is root-relative or http(s), never a source path or protocol-relative', () => {
    assert.equal(bare({ logo: '/logo.svg' }).logo, '/logo.svg')
    assert.equal(bare({ logo: 'https://cdn.dev/l.svg' }).logo, 'https://cdn.dev/l.svg')
    assert.throws(() => {
        return bare({ logo: './src/logo.svg' })
    }, /public url/)
    assert.throws(() => {
        return bare({ logo: '//evil.example/logo.svg' })
    }, /logo must be a public url/)
})

test('the site name leads to the site root unless told otherwise', () => {
    assert.equal(bare({}).homeLink, '/')
    assert.equal(bare({ homeLink: 'https://example.dev' }).homeLink, 'https://example.dev')
})

test('a social image is inferred only when the public asset exists', (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'jaad-config-'))
    t.after(() => {
        rmSync(cwd, { recursive: true })
    })

    assert.equal(resolveIn(projectAt(cwd), { title: 'T', docs: {} }).ogImage, false)

    mkdirSync(join(cwd, 'public'))
    writeFileSync(join(cwd, 'public', 'og-image.webp'), 'image')
    assert.equal(resolveIn(projectAt(cwd), { title: 'T', docs: {} }).ogImage, '/og-image.webp')
    assert.equal(resolveIn(projectAt(cwd), { title: 'T', docs: {}, ogImage: false }).ogImage, false)
})

test("public assets and jaamd.css are found in Astro's directories, not below the working one", (t) => {
    const root = mkdtempSync(join(tmpdir(), 'jaad-paths-'))
    t.after(() => {
        rmSync(root, { recursive: true })
    })
    mkdirSync(join(root, 'static'))
    mkdirSync(join(root, 'source'))
    writeFileSync(join(root, 'static', 'favicon.svg'), '<svg/>')
    writeFileSync(join(root, 'source', 'jaamd.css'), '')

    const paths = { root, publicDir: join(root, 'static'), srcDir: join(root, 'source') }
    const config = resolveIn(paths, { title: 'T', docs: {} })
    assert.equal(config.favicon, '/favicon.svg')
    assert.equal(
        resolveStylesheets(parseConfig({ title: 'T', docs: {} }), paths).user,
        join(root, 'source', 'jaamd.css'),
    )
})

test('a project without src/jaamd.css has no stylesheet of its own', (t) => {
    const root = mkdtempSync(join(tmpdir(), 'jaad-stylesheet-'))
    t.after(() => {
        rmSync(root, { recursive: true })
    })
    mkdirSync(join(root, 'src'))

    const stylesheets = resolveStylesheets(parseConfig({ title: 'T', docs: {} }), projectAt(root))
    assert.equal(stylesheets.user, null)
})

test('a misspelt key inside an option is an error, not a silent no-op', () => {
    assert.throws(() => {
        return bare({ head: [{ tag: 'meta', attributes: { name: 'x' } }] })
    }, /head\.0/)
    assert.throws(() => {
        return bare({ nav: [{ label: 'Blog', url: '/blog' }] })
    }, /nav\.0/)
    assert.throws(() => {
        return bare({ theme: { light: 'a', drak: 'b' } })
    }, /theme/)
    assert.throws(() => {
        return docs({ sections: { api: { dir: './api', lable: 'API' } } })
    }, /docs\.sections\.api/)
})

test('ui overrides name strings the site has, in a locale code', () => {
    assert.equal(bare({ ui: { it: { 'search.placeholder': 'Cerca' } } }).ui.it['search.placeholder'], 'Cerca')
    assert.throws(() => {
        return bare({ ui: { it: { 'search.placeholer': 'Cerca' } } })
    }, /ui\.it/)
    assert.throws(() => {
        return bare({ ui: { italiano: {} } })
    }, /ui\.italiano/)
})

test('the ui page lists every key the site shows, with its English text', () => {
    const page = readFileSync(new URL('../../../docs/03-configuration/15-ui.md', import.meta.url), 'utf8')
    const listed = [...page.matchAll(/^ {4}"?([\w.]+)"?: "(.*)",$/gm)].map(([, key, text]) => {
        return [key, text]
    })
    assert.deepEqual(listed, Object.entries(ENGLISH_UI))
})

test('a link is a path or an http(s), mailto or tel URL', () => {
    assert.deepEqual(
        bare({ nav: [{ label: 'Mail', href: 'mailto:me@example.dev' }] }).nav[0].href,
        'mailto:me@example.dev',
    )
    assert.throws(() => {
        return bare({ nav: [{ label: 'x', href: 'javascript:alert(1)' }] })
    }, /nav link must be a path/)
    assert.throws(() => {
        return bare({ social: { x: 'javascript:alert(1)' } })
    }, /social link must be a path/)
    assert.throws(() => {
        return bare({ homeLink: 'data:text/html,x' })
    }, /homeLink must be a path/)
})

test('an explicit social image has to be a public url', () => {
    assert.equal(bare({ ogImage: '/social.png' }).ogImage, '/social.png')
    assert.equal(bare({ ogImage: 'https://cdn.example.dev/social.png' }).ogImage, 'https://cdn.example.dev/social.png')
    assert.throws(() => {
        return bare({ ogImage: './src/social.png' })
    }, /public url/)
})

// ── Locales ──────────────────────────────────────────────────────────────────

const docsTree = (t: TestContext, entries: string[]) => {
    const cwd = mkdtempSync(join(tmpdir(), 'jaad-config-locales-'))
    t.after(() => {
        rmSync(cwd, { recursive: true })
    })
    for (const entry of entries) {
        mkdirSync(join(cwd, 'docs', entry, '..'), { recursive: true })
        writeFileSync(join(cwd, 'docs', entry), '# Page')
    }
    return cwd
}

test('locale directories reach the resolved config', (t) => {
    const cwd = docsTree(t, ['en/01-a.md', 'it/01-a.md'])
    const config = resolveDocs({}, cwd)

    assert.deepEqual(
        config.locales.map((locale) => {
            return locale.code
        }),
        ['en', 'it'],
    )
    assert.equal(config.defaultLocale, 'en')
})

test('locales: false leaves the directories as chapters', (t) => {
    const cwd = docsTree(t, ['en/01-a.md', 'it/01-a.md'])
    const config = resolveDocs({ locales: false }, cwd)

    assert.deepEqual(config.locales, [])
    assert.equal(config.defaultLocale, 'en')
})

test('an explicit list is taken over what detection would find', (t) => {
    const cwd = docsTree(t, ['en/01-a.md', 'it/01-a.md', 'fr/01-a.md'])
    const config = resolveDocs({ locales: ['en', 'it'] }, cwd)

    assert.deepEqual(
        config.locales.map((locale) => {
            return locale.code
        }),
        ['en', 'it'],
    )
})

test('two empty locale directories leave the docs unlocalised', (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'jaad-config-locales-'))
    t.after(() => {
        rmSync(cwd, { recursive: true })
    })
    mkdirSync(join(cwd, 'docs', 'en'), { recursive: true })
    mkdirSync(join(cwd, 'docs', 'it'), { recursive: true })

    assert.deepEqual(resolveDocs({}, cwd).locales, [])
})

// A pinned list skips detection, which is what guards against a missing docsDir.
test('a pinned list does not crash when there is no docs directory', () => {
    assert.doesNotThrow(() => {
        return docs({ locales: ['en'] })
    })
    assert.deepEqual(docs({ locales: ['en'] }).locales, [])
})

test('a locale code the config pins has to be a real one', () => {
    assert.throws(() => {
        return docs({ locales: ['nope'] })
    }, /not a locale code/)
})

test('unlocalised docs use the lang override as their default locale', () => {
    const config = bare({ lang: 'it' })

    assert.deepEqual(config.locales, [])
    assert.equal(config.defaultLocale, 'it')
    assert.equal(uiString(config.ui, config.defaultLocale, 'page.copy'), ITALIAN_UI['page.copy'])
})
