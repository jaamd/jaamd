import { unified } from '@astrojs/markdown-remark'
import jaamd from '@jaamd/astro'
import expressiveCode from 'astro-expressive-code'
import { defineConfig } from 'astro/config'

// `JAAMD_PROCESSOR=unified` builds on unified. Default: Sätteri.
const onUnified = process.env.JAAMD_PROCESSOR === 'unified'

export default defineConfig({
    ...(onUnified ? { markdown: { processor: unified() } } : {}),
    integrations: [expressiveCode(), jaamd()],
})
