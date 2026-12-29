/// <reference types="astro/client" />

// Served by the site integration.
declare module 'virtual:jaamd/site' {
    // oxlint-disable-next-line typescript/consistent-type-imports
    const config: import('./config.ts').SiteResolvedConfig
    export default config
}

// The project's `ogImageRenderer`. Imported only by the card routes, which exist only with one.
declare module 'virtual:jaamd/og-image-renderer' {
    // oxlint-disable-next-line typescript/consistent-type-imports
    const renderer: import('./content/og-image.ts').OgImageRenderer
    export default renderer
}
