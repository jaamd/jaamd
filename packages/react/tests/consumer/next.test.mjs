/** The packed tarball in Next.js: server components, client components and a dependency's stylesheets. */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { cleanupTemporaryDirectories, installedProject, run } from './helpers.mjs'

const LAYOUT = `
import '@jaamd/react/default.css'
import '@jaamd/react/styles.css'

export default function Layout({ children }) {
    return <html lang="en"><body>{children}</body></html>
}
`

const SERVER_PAGE = `
import { Markdown } from '@jaamd/react'
import Link from 'next/link'

export default function Page() {
    return <Markdown components={{ a: Link }}>{'\`\`\`bash\\nnpm install\\n\`\`\`\\n\\n[Home](/)'}</Markdown>
}
`

const CLIENT_PAGE = `'use client'

import { Markdown } from '@jaamd/react'
import { useState } from 'react'

export default function Page() {
    const [source] = useState('> [!TIP]\\n> Hi.')
    return <Markdown>{source}</Markdown>
}
`

/** A string of the Markdown parser's, which minifying leaves. */
const PARSER = 'codeFencedFenceSequence'
/** A class only the client script writes. */
const CLIENT_SCRIPT = 'jaamd-copy-btn'

describe('a Next.js project that installed the packed tarball', () => {
    let project

    before(() => {
        const dependencies = { next: '^16.0.0', react: '^19.2.0', 'react-dom': '^19.2.0' }
        project = installedProject('next', dependencies, {
            'app/layout.jsx': LAYOUT,
            'app/page.jsx': SERVER_PAGE,
            'app/client/page.jsx': CLIENT_PAGE,
        })
        run('npx', ['next', 'build'], project)
    })

    after(cleanupTemporaryDirectories)

    const htmlOf = (page) => {
        return readFileSync(join(project, '.next/server/app', page), 'utf8')
    }

    /** All that a page loads with an extension, `js` or `css`. */
    const loadedBy = (page, extension) => {
        const addresses = htmlOf(page).matchAll(new RegExp(`/_next/(static/[^"\\\\]+\\.${extension})`, 'g'))
        const paths = new Set(
            [...addresses].map((match) => {
                return match[1]
            }),
        )
        return [...paths]
            .map((path) => {
                return readFileSync(join(project, '.next', path), 'utf8')
            })
            .join('\n')
    }

    test('a server component writes the page, and leaves the parser on the server', () => {
        assert.match(htmlOf('index.html'), /<div class="jaamd-content"><pre><code class="language-bash">npm install/)
        assert.match(htmlOf('index.html'), /<a href="\/">Home<\/a>/)

        const scripts = loadedBy('index.html', 'js')
        assert.ok(scripts.includes(CLIENT_SCRIPT), 'the client script is missing')
        assert.ok(!scripts.includes(PARSER), 'the parser went to the browser')
    })

    test('a client component takes the parser to the browser', () => {
        assert.match(htmlOf('client.html'), /<div class="markdown-alert markdown-alert-tip"/)
        assert.ok(loadedBy('client.html', 'js').includes(PARSER))
    })

    test('the stylesheets are in the page', () => {
        const styles = loadedBy('index.html', 'css')
        assert.match(styles, /\.jaamd-content/)
        assert.match(styles, /--jaamd-font-size:/)
    })
})
