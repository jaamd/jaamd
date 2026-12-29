import site from '@jaamd/site'
import { defineConfig, fontProviders } from 'astro/config'

export default defineConfig({
    site: 'https://docs.example.com',
    redirects: {
        '/docs/retired': '/docs/markdown',
    },
    fonts: [
        {
            provider: fontProviders.local(),
            name: 'Fixture Mono',
            cssVariable: '--font-fixture-mono',
            options: {
                variants: [
                    {
                        weight: '400',
                        style: 'normal',
                        src: [new URL('../../src/shell/fonts/inter.woff2', import.meta.url)],
                    },
                ],
            },
        },
    ],
    integrations: [
        site({
            title: 'Fixture',
            lang: 'en',
            description: 'Build fixture for the docs of @jaamd/site.',
            docs: { routeBase: '/docs' },
        }),
    ],
})
