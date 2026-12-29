import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://example.dev',
    integrations: [
        site({
            title: 'Consumer Test',
            logo: '/logo.svg',
            nav: [{ label: 'API', href: 'https://api.example.dev' }],
            social: { github: 'https://github.com/example/consumer' },
            head: [{ tag: 'meta', attrs: { name: 'consumer-probe', content: 'ok' } }],
            docs: {},
            blog: { routeBase: '/blog' },
        }),
    ],
})
