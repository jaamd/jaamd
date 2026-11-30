import { fontProviders } from 'astro/config'

const file = (name: string) => {
    return new URL(`./fonts/${name}.woff2`, import.meta.url)
}

export const fonts = [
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
        options: {
            variants: [
                { weight: '300 700', style: 'normal', src: [file('merriweather')] },
                {
                    weight: '300 700',
                    style: 'italic',
                    src: [file('merriweather-italic')],
                },
            ],
        },
    },
]

/** The shell's fonts the project does not set itself. Astro keeps the last
 *  family registered for a CSS variable, and the shell's come after the
 *  project's: one of its own for `--font-inter` would be replaced in silence. */
export function shellFonts(projectFonts: readonly { cssVariable: string }[] | undefined): typeof fonts {
    const own = new Set(
        (projectFonts ?? []).map((font) => {
            return font.cssVariable
        }),
    )
    return fonts.filter((font) => {
        return !own.has(font.cssVariable)
    })
}
