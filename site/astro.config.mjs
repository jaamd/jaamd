import site from '@jaamd/site'
import { defineConfig, fontProviders } from 'astro/config'

const font = (name) => {
    return new URL(`./src/fonts/${name}.woff2`, import.meta.url)
}

export default defineConfig({
    site: 'https://jaamd.org',
    fonts: [
        {
            provider: fontProviders.local(),
            name: 'Inter',
            cssVariable: '--font-inter',
            options: {
                variants: [{ weight: '400 600', style: 'normal', src: [font('inter')] }],
            },
        },
        {
            provider: fontProviders.local(),
            name: 'Merriweather',
            cssVariable: '--font-merriweather',
            options: {
                variants: [
                    { weight: '300 700', style: 'normal', src: [font('merriweather')] },
                    { weight: '300', style: 'italic', src: [font('merriweather-italic-light')] },
                ],
            },
        },
    ],
    integrations: [
        site({
            title: 'JAAMD',
            description: 'Notes on JAAMD releases.',
            // Each post's card, and the index's; the home page keeps public/og-image.png.
            ogImageRenderer: './src/og-image.ts',
            // Its pages are in src/pages/blog.
            blog: { routeBase: '/blog', pages: false },
        }),
    ],
})
