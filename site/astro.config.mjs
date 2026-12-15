import jaab from '@jaamd/jaab'
import { defineConfig } from 'astro/config'

// JAAB registers Inter and Merriweather, the site's own fonts, as --font-inter
// and --font-merriweather: the layouts load them with <Font>.
export default defineConfig({
    site: 'https://jaamd.org',
    integrations: [
        jaab({
            title: 'JAAMD',
            description: 'Notes on JAAMD releases.',
            routeBase: '/blog',
            layout: './src/layouts/Blog.astro',
            // Each post's card, and the index's; the home page keeps public/og-image.png.
            ogImageRenderer: './src/og-image.ts',
        }),
    ],
})
