/*
 * The social cards of jaamd.org and docs.jaamd.org, drawn at build time on the
 * design of their og-image.png: a letter-spaced eyebrow, the title in
 * Merriweather italic, a rule, the description, and the page's address.
 * satori lays the card out as SVG, with the text as paths; sharp makes it a PNG.
 * The fonts are static Fontsource cuts: satori reads neither woff2 nor variable fonts.
 */
import type { OgImagePage } from '@jaamd/jaab'
import satori from 'satori'
import sharp from 'sharp'
import interSemiBold from './fonts/inter-latin-600-normal.woff?inline'
import merriweatherLight from './fonts/merriweather-latin-300-normal.woff?inline'
import merriweatherItalic from './fonts/merriweather-latin-400-italic.woff?inline'

const WIDTH = 1200
const HEIGHT = 630
const CONTENT_WIDTH = 1000

// identity.css, light: satori cannot read its color-mix().
const COLORS = {
    background: '#faf8f5',
    bright: '#1a1a1a',
    // --identity-foreground-secondary, 72% of #3a3a3a on the background.
    secondary: '#706f6e',
    // --identity-foreground-muted, for the address alone.
    muted: '#908f8d',
}

const DAY = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

/** A satori element: the object form of JSX, which this file does without. */
interface CardNode {
    type: string
    props: Record<string, unknown>
}

function h(type: string, style: Record<string, unknown>, children: unknown = null): CardNode {
    return { type, props: { style, children } }
}

/** The title's size: large for a short one, smaller so a long one stays within three lines. */
function titleSize(title: string): number {
    if (title.length <= 18) {
        return 96
    }
    if (title.length <= 40) {
        return 72
    }
    return 56
}

/** What the eyebrow names: the site, then where the page sits or, for a post, its day. */
function eyebrowOf(page: OgImagePage): string {
    const parts = [page.siteTitle, ...page.trail]
    // The index's own title says it is the blog.
    if (page.kind === 'post') {
        parts.push('Blog')
    }
    if (page.date) {
        parts.push(DAY.format(page.date))
    }
    return parts.join(' · ').toUpperCase()
}

/** The page's address, without the scheme or the trailing slash. */
function addressOf(domain: string, page: OgImagePage): string {
    const path = page.path === '/' ? '' : page.path.replace(/\/$/, '')
    return `${domain}${path}`
}

/** Text cut after `lines` lines, with an ellipsis, by satori itself. */
function clamped(text: string, lines: number, style: Record<string, unknown>): CardNode {
    return h(
        'div',
        {
            display: 'block',
            lineClamp: lines,
            maxWidth: CONTENT_WIDTH,
            textAlign: 'center',
            ...style,
        },
        text,
    )
}

function card(domain: string, page: OgImagePage): CardNode {
    const eyebrow = h(
        'div',
        {
            fontFamily: 'Inter',
            fontWeight: 600,
            fontSize: 22,
            letterSpacing: 4.4,
            color: COLORS.secondary,
        },
        eyebrowOf(page),
    )

    const title = clamped(page.title, 3, {
        fontFamily: 'Merriweather',
        fontStyle: 'italic',
        fontSize: titleSize(page.title),
        lineHeight: 1.2,
        color: COLORS.bright,
    })

    const rule = h('div', { width: 72, height: 1, backgroundColor: COLORS.bright })

    // Two lines under a long title, so the card keeps its margins.
    const descriptionLines = titleSize(page.title) < 72 ? 2 : 3
    const description = clamped(page.description, descriptionLines, {
        fontFamily: 'Merriweather',
        fontWeight: 300,
        fontSize: 28,
        lineHeight: 1.5,
        color: COLORS.secondary,
    })

    const body = h(
        'div',
        {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 28,
            width: CONTENT_WIDTH,
        },
        [eyebrow, title, rule, description],
    )

    const address = h(
        'div',
        { marginBottom: 40, fontFamily: 'Inter', fontWeight: 600, fontSize: 18, color: COLORS.muted },
        addressOf(domain, page),
    )

    // A spacer of the address's height keeps the body in the middle of the card.
    const spacer = h('div', { height: 22, marginTop: 40 })

    return h(
        'div',
        {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: WIDTH,
            height: HEIGHT,
            backgroundColor: COLORS.background,
        },
        [spacer, body, address],
    )
}

/** The bytes of a font Vite inlined as a data URI. */
function fontData(inlined: string): Buffer {
    const base64 = inlined.slice(inlined.indexOf(',') + 1)
    return Buffer.from(base64, 'base64')
}

const FONTS = [
    { name: 'Inter', data: fontData(interSemiBold), weight: 600 as const, style: 'normal' as const },
    { name: 'Merriweather', data: fontData(merriweatherLight), weight: 300 as const, style: 'normal' as const },
    { name: 'Merriweather', data: fontData(merriweatherItalic), weight: 400 as const, style: 'italic' as const },
]

/** The `ogImageRenderer` of a site of the JAAMD identity at `domain`. */
export function createCardRenderer(domain: string) {
    return async (page: OgImagePage): Promise<Uint8Array> => {
        const svg = await satori(card(domain, page) as Parameters<typeof satori>[0], {
            width: WIDTH,
            height: HEIGHT,
            fonts: FONTS,
        })

        return sharp(Buffer.from(svg)).png().toBuffer()
    }
}
