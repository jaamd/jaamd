import site from '@jaamd/site'
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://blog.example.com',
    integrations: [
        site({
            title: 'Fixture blog',
            description: 'Build fixture for the blog of @jaamd/site.',
            authors: {
                ada: { name: 'Ada Lovelace' },
                grace: { name: 'Grace Hopper', url: 'https://example.com/grace' },
            },
            blog: { perPage: 2, author: 'ada' },
        }),
    ],
})
