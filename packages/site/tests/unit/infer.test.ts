import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { temporaryTree } from '../../../../tests/tree.ts'
import { inferRepo, normaliseRemote, resolveEditBase } from '../../src/content/infer.ts'

test('ssh and https remotes normalise to the same browsable url', () => {
    const expected = 'https://github.com/owner/repo'
    for (const remote of [
        'git@github.com:owner/repo.git',
        'git@github.com:owner/repo',
        'https://github.com/owner/repo.git',
        'https://github.com/owner/repo',
        'https://token@github.com/owner/repo.git',
        'ssh://git@github.com/owner/repo.git',
        // The ssh port is the ssh server's: the web is served on its own.
        'ssh://git@github.com:22/owner/repo.git',
    ]) {
        assert.equal(normaliseRemote(remote), expected, remote)
    }
})

test('non-github hosts and nested groups survive', () => {
    assert.equal(
        normaliseRemote('https://git.example.dev:8443/group/repo.git'),
        'https://git.example.dev:8443/group/repo',
    )
    assert.equal(normaliseRemote('git@gitlab.com:group/sub/repo.git'), 'https://gitlab.com/group/sub/repo')
})

test('an unparseable remote yields null rather than a wrong link', () => {
    assert.equal(normaliseRemote('file:///srv/repo.git'), null)
    assert.equal(normaliseRemote(''), null)
})

// ── The branch ───────────────────────────────────────────────────────────────

test('a detached checkout takes the branch CI names, never "HEAD"', () => {
    const dir = temporaryTree()
    const git = (...args: string[]) => {
        execFileSync('git', args, { cwd: dir, stdio: 'ignore' })
    }
    const author = ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false']

    git('init', '-q', '-b', 'main')
    git('remote', 'add', 'origin', 'git@github.com:o/r.git')
    git(...author, 'commit', '-q', '--allow-empty', '-m', 'x')
    assert.equal(inferRepo(dir, {})?.branch, 'main')

    git('checkout', '-q', '--detach')
    const branchIn = (env: NodeJS.ProcessEnv) => {
        return inferRepo(dir, env)?.branch
    }
    assert.equal(branchIn({}), null)
    assert.equal(branchIn({ GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'docs' }), 'docs')
    assert.equal(branchIn({ GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.0.0' }), null)
    assert.equal(branchIn({ CF_PAGES_BRANCH: 'preview' }), 'preview')
    assert.equal(branchIn({ WORKERS_CI_BRANCH: 'main' }), 'main')
})

test('a directory outside a repository has none', () => {
    assert.equal(inferRepo('/'), null)
})

// ── The edit link ────────────────────────────────────────────────────────────

/** Where the files of `docs` are edited, in a repository at `url`. */
const editBaseAt = (url: string, more: { branch?: string | null; prefix?: string } = {}) => {
    return resolveEditBase(true, { url, branch: 'main', prefix: '', ...more }, './docs')
}

test('each forge gets the editor url it serves', () => {
    assert.equal(editBaseAt('https://github.com/o/r'), 'https://github.com/o/r/edit/main/docs/')
    assert.equal(editBaseAt('https://gitlab.com/g/r'), 'https://gitlab.com/g/r/-/edit/main/docs/')
    assert.equal(editBaseAt('https://codeberg.org/o/r'), 'https://codeberg.org/o/r/_edit/main/docs/')
    assert.equal(editBaseAt('https://bitbucket.org/o/r'), 'https://bitbucket.org/o/r/src/main/docs/:path?mode=edit')
})

test('a site in a subdirectory keeps it in the edit link', () => {
    const edit = editBaseAt('https://github.com/o/r', { branch: 'dev', prefix: 'www/' })
    assert.equal(edit, 'https://github.com/o/r/edit/dev/www/docs/')
})

test('no edit link where the editor or the branch is unknown', () => {
    assert.equal(editBaseAt('https://git.sr.ht/~o/r'), null)
    assert.equal(editBaseAt('https://git.example.dev/o/r'), null)
    assert.equal(editBaseAt('https://github.com/o/r', { branch: null }), null)
})

test('editLink sets the url, or removes it', () => {
    const repository = { url: 'https://github.com/o/r', branch: 'main', prefix: '' }
    const own = 'https://cms.example.dev/edit?file=:path'
    assert.equal(resolveEditBase(own, repository, './docs'), own)
    assert.equal(resolveEditBase(false, repository, './docs'), null)
    assert.equal(resolveEditBase(true, null, './docs'), null)
})
