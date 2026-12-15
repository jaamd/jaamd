import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** An `ogImageRenderer` module that stands in for a real drawing: the PNG
 *  signature, then the page it was given, so a test can read back what it received. */
export const FAKE_RENDERER = [
    "import type { OgImageRenderer } from '@jaamd/site/og-image.ts'",
    '',
    'const render: OgImageRenderer = (page) => {',
    '    const text = new TextEncoder().encode(JSON.stringify(page))',
    `    return new Uint8Array([${PNG_SIGNATURE.join(', ')}, ...text])`,
    '}',
    '',
    'export default render',
    '',
].join('\n')

/** The page a card of the built project at `root` was drawn for, its dates as strings. */
export function readCard(root, relative) {
    const bytes = readFileSync(join(root, 'dist', relative))
    const signature = [...bytes.subarray(0, PNG_SIGNATURE.length)]
    assert.deepEqual(signature, PNG_SIGNATURE, `${relative} is not what the renderer wrote`)
    return JSON.parse(bytes.subarray(PNG_SIGNATURE.length).toString('utf8'))
}

/** The page's JSON-LD, parsed; fails when it has none. */
export function jsonLdOf(html) {
    const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    assert.ok(block, 'no JSON-LD')
    return JSON.parse(block[1])
}

/** The content of the first `<meta>` named or of property `key`; null when the page has none. */
export function metaOf(html, key) {
    return html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1] ?? null
}
