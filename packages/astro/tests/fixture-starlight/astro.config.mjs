import { unified } from '@astrojs/markdown-remark'
import starlight from '@astrojs/starlight'
import jaamd from '@jaamd/astro/starlight'
import { defineConfig } from 'astro/config'

// `JAAMD_PROCESSOR=unified` builds on unified. Default: Sätteri.
const onUnified = process.env.JAAMD_PROCESSOR === 'unified'

export default defineConfig({
    ...(onUnified ? { markdown: { processor: unified() } } : {}),
    integrations: [
        starlight({
            title: 'Starlight',
            customCss: ['./src/site.css'],
            plugins: [jaamd()],
        }),
    ],
})
