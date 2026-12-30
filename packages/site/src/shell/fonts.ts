import { fontProviders } from 'astro/config'

const file = (name: string) => {
    return new URL(`./fonts/${name}.woff2`, import.meta.url)
}

const fonts = [
    {
        provider: fontProviders.local(),
        name: 'Inter',
        cssVariable: '--font-inter',
        options: {
            variants: [{ weight: '400 600', style: 'normal', src: [file('inter')] }],
        },
    },
    {
        provider: fontProviders.local(),
        name: 'Merriweather',
        cssVariable: '--font-merriweather',
        fallbacks: ['serif'],
        options: {
            variants: [
                { weight: '300 700', style: 'normal', src: [file('merriweather')] },
                // The site's name, on every page, then an emphasised word in a heading, where there is one.
                { weight: '300', style: 'italic', src: [file('merriweather-italic-light')] },
                { weight: '400 700', style: 'italic', src: [file('merriweather-italic')] },
            ],
        },
    },
]

type ProjectFonts = readonly { cssVariable: string }[] | undefined

/** The shell's fonts the project does not set itself. Astro keeps the last
 *  family registered for a CSS variable, and the shell's come after the
 *  project's: one of its own for `--font-inter` would be replaced in silence. */
export function shellFonts(own: ProjectFonts): typeof fonts {
    const variables = (own ?? []).map((font) => {
        return font.cssVariable
    })
    return fonts.filter((font) => {
        return !variables.includes(font.cssVariable)
    })
}

/** The CSS variables of the project's fonts that are not the shell's, which
 *  every page loads already. */
export function projectFonts(own: ProjectFonts): string[] {
    return (own ?? []).flatMap((font) => {
        const isShellFont = fonts.some((known) => {
            return known.cssVariable === font.cssVariable
        })
        return isShellFont ? [] : [font.cssVariable]
    })
}
