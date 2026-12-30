import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [
        site({
            title: 'Consumer Test',
            head: [{ tag: 'meta', attrs: { name: 'consumer-probe', content: 'ok' } }],
            docs: {},
            blog: { routeBase: '/blog' },
        }),
    ],
})
