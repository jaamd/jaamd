import jaab from '@jaamd/jaab'
import { defineConfig, fontProviders } from 'astro/config'

// The shell's own files: jaamd.org draws its pages with its own layouts, so it
// registers the fonts they load with <Font> itself.
const shellFont = (name) => {
    return new URL(`../packages/site/src/fonts/${name}.woff2`, import.meta.url)
}

export default defineConfig({
    site: 'https://jaamd.org',
    fonts: [
        {
            provider: fontProviders.local(),
            name: 'Inter',
            cssVariable: '--font-inter',
            options: {
                variants: [{ weight: '400 600', style: 'normal', src: [shellFont('inter')] }],
            },
        },
        {
            provider: fontProviders.local(),
            name: 'Merriweather',
            cssVariable: '--font-merriweather',
            options: {
                variants: [
                    { weight: '300 700', style: 'normal', src: [shellFont('merriweather')] },
                    { weight: '300', style: 'italic', src: [shellFont('merriweather-italic-light')] },
                ],
            },
        },
    ],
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
