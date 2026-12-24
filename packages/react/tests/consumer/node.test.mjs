/** The packed tarball in plain Node, on the oldest React it supports: no bundler, no framework. */

import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { cleanupTemporaryDirectories, installedProject, run } from './helpers.mjs'

const SCRIPT = `
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Markdown, MarkdownContent, renderMarkdown } from '@jaamd/react'
import { enhance } from '@jaamd/react/client'
import { themes } from '@jaamd/react/themes'
import { createElement, version } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const source = '> [!TIP]\\n> Hi.\\n'
const css = (specifier) => readFileSync(fileURLToPath(import.meta.resolve(specifier)), 'utf8')

console.log(
    JSON.stringify({
        version,
        component: renderToStaticMarkup(createElement(Markdown, null, source)),
        html: renderToStaticMarkup(createElement(MarkdownContent, { html: renderMarkdown(source) })),
        enhance: typeof enhance,
        themes: themes.length,
        styles: css('@jaamd/react/styles.css'),
        defaults: css('@jaamd/react/default.css'),
        dual: css('@jaamd/react/shiki-dual.css'),
        dracula: css('@jaamd/react/themes/dracula.css'),
        draculaDark: css('@jaamd/react/themes/dracula/dark.css'),
    }),
)
`

const TYPED = `
import type { ReactElement } from 'react'
import { Markdown, MarkdownContent, renderMarkdown, type Components } from '@jaamd/react'
import { initToc } from '@jaamd/react/client'
import { themes } from '@jaamd/react/themes'

const components: Components = {
    a: ({ href, children }) => <a href={href.toUpperCase()}>{children}</a>,
}

export function Page({ source }: { source: string }): ReactElement {
    return (
        <>
            <Markdown as="article" id="post" components={components}>{source}</Markdown>
            <MarkdownContent html={renderMarkdown(source)} />
        </>
    )
}

export { initToc, themes }

// @ts-expect-error A feature that does not exist.
export const unknown = <Markdown features={{ nope: true }}>Hi</Markdown>
`

describe('a Node project that installed the packed tarball', () => {
    let project
    let output

    before(() => {
        const dependencies = {
            '@types/react': '^18.2.0',
            react: '^18.2.0',
            'react-dom': '^18.2.0',
            typescript: '^6.0.0',
        }
        project = installedProject('node', dependencies, { 'run.mjs': SCRIPT, 'page.tsx': TYPED })
        output = JSON.parse(run('node', ['run.mjs'], project))
    })

    after(cleanupTemporaryDirectories)

    test('the components and `renderMarkdown()` run', () => {
        assert.match(output.version, /^18\./)
        assert.match(output.component, /class="jaamd-content"><div class="markdown-alert markdown-alert-tip"/)
        assert.match(output.html, /class="jaamd-content"><div class="markdown-alert markdown-alert-tip"/)
        assert.equal(output.enhance, 'function')
    })

    test('the stylesheets are whole files of the package', () => {
        assert.equal(output.themes, 8)
        assert.match(output.styles, /\.jaamd-content \{/)
        assert.match(output.defaults, /--jaamd-font-size:/)
        assert.match(output.dual, /html\.dark \.shiki span/)
        assert.match(output.dracula, /^:root \{/m)
        assert.match(output.draculaDark, /^html\.dark \{/m)
        for (const css of [output.styles, output.defaults, output.dual, output.dracula, output.draculaDark]) {
            assert.doesNotMatch(css, /@import/)
        }
    })

    for (const [module, moduleResolution] of [
        ['esnext', 'bundler'],
        ['nodenext', 'nodenext'],
    ]) {
        test(`the types hold with "moduleResolution": "${moduleResolution}"`, () => {
            const options = ['--noEmit', '--strict', '--jsx', 'react-jsx', '--target', 'es2022']
            const modules = ['--module', module, '--moduleResolution', moduleResolution]
            run('npx', ['tsc', ...options, ...modules, 'page.tsx'], project)
        })
    }
})
