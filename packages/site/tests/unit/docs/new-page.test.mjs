import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { newPage, nextPrefix, parseArgs, writePage } from '../../../bin/new-page.mjs'

const cwd = mkdtempSync(join(tmpdir(), 'jaad-new-'))

after(() => {
    rmSync(cwd, { recursive: true, force: true })
})

/** A docs tree below `cwd/name`, from its files. */
function docsTree(name, files) {
    for (const file of files) {
        const path = join(cwd, name, file)
        mkdirSync(join(path, '..'), { recursive: true })
        writeFileSync(path, '# Page\n')
    }
    return join(name)
}

test('a page is numbered after the last, and named after its title', () => {
    const docsDir = docsTree('numbered', ['01-intro.md', '02-guides/01-setup.md', 'notes.md'])

    const page = newPage(parseArgs(['new', 'Deploying: the basics', '--docs-dir', docsDir]), cwd)
    assert.equal(page.file, join(cwd, docsDir, '03-deploying-the-basics.md'))
    assert.equal(page.source, '# Deploying: the basics\n\n')
})

test('the first page of empty docs is 01, and the prefix keeps the widest width', () => {
    assert.equal(nextPrefix(join(cwd, 'missing')), '01')

    const docsDir = docsTree('wide', ['001-intro.md', '.drafts/999-draft.md'])
    assert.equal(nextPrefix(join(cwd, docsDir)), '002')
})

test('--chapter finds a chapter by its url name, or makes the next one', () => {
    const docsDir = docsTree('chapters', ['01-intro.md', '02-guides/01-setup.md'])

    const inGuides = newPage(parseArgs(['new', 'Themes', '--chapter', 'Guides', '--docs-dir', docsDir]), cwd)
    assert.equal(inGuides.file, join(cwd, docsDir, '02-guides', '02-themes.md'))

    const inNew = newPage(parseArgs(['new', 'Options', '--chapter', 'reference', '--docs-dir', docsDir]), cwd)
    assert.equal(inNew.file, join(cwd, docsDir, '03-reference', '01-options.md'))
})

test('a title already on a url of the directory is refused', () => {
    const docsDir = docsTree('taken', ['01-intro.md', '02-setup.md'])

    assert.throws(() => {
        return newPage(parseArgs(['new', 'Setup', '--docs-dir', docsDir]), cwd)
    }, /taken\/02-setup\.md has that url already/)
})

test('docs in several languages need --lang, found as written on disk', () => {
    const docsDir = docsTree('languages', ['en/01-intro.md', 'pt-BR/01-intro.md'])

    assert.throws(() => {
        return newPage(parseArgs(['new', 'Setup', '--docs-dir', docsDir]), cwd)
    }, /languages holds language directories only \(en, pt-BR\)\. Add --lang with the page's language\./)

    const page = newPage(parseArgs(['new', 'Setup', '--lang', 'pt-br', '--docs-dir', docsDir]), cwd)
    assert.equal(page.file, join(cwd, docsDir, 'pt-BR', '02-setup.md'))
})

test('an existing page is left alone', () => {
    const page = { file: join(cwd, 'docs', '01-twice.md'), source: '# Twice\n\n' }
    assert.equal(writePage(page, cwd), 'Wrote docs/01-twice.md')
    assert.equal(readFileSync(page.file, 'utf8'), page.source)
    assert.throws(() => {
        return writePage(page, cwd)
    }, /docs\/01-twice\.md already exists/)
})

test('without a title, or with a wrong option, it says how to call it', () => {
    assert.match(parseArgs(['new']).error, /^Usage: jaad new/)
    assert.match(parseArgs(['build']).error, /^Usage: jaad new/)
    assert.match(parseArgs(['new', 'Hello', 'world']).error, /one title only: quote it, as jaad new "Hello world"/)
    assert.match(parseArgs(['new', 'Hello', '--order', '3']).error, /Unknown option '--order'/)
    assert.match(parseArgs(['new', 'Hello', '--chapter']).error, /'--chapter <value>' argument missing/)
    assert.match(parseArgs(['new', 'Hello', '--chapter', '!']).error, /--chapter needs a name/)
    assert.match(parseArgs(['new', 'Hello', '--chapter', 'a/b']).error, /chapters do not nest/)
    assert.match(parseArgs(['new', 'Hello', '--lang', 'iy']).error, /--lang needs a language code/)
    assert.match(parseArgs(['new', 'Hello', '--docs-dir', '']).error, /--docs-dir needs a directory/)
})
