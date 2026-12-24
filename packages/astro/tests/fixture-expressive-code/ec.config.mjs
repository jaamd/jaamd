import { defineEcConfig } from 'astro-expressive-code'

export default defineEcConfig({
    themes: ['github-light', 'github-dark'],
    // JAAMD's dark mode: a class on <html>.
    useDarkModeMediaQuery: false,
    themeCssSelector: (theme) => {
        return theme.type === 'dark' && '.dark'
    },
})
