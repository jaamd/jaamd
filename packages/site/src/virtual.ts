const SITE_ID = 'virtual:jaamd/site'
const RESOLVED_SITE = '\0' + SITE_ID

// The project's card renderer. Only the card routes import it, and they exist only with one.
const OG_IMAGE_RENDERER_ID = 'virtual:jaamd/og-image-renderer'

/** The stylesheets the site may or may not have, absolute. */
export interface SiteStylesheets {
    /** The project's own. */
    user: string | null
    theme: string | null
    /** Colours of the code blocks, when they have a light and a dark theme. */
    code: string | null
    /** Which way the palette travels between the shell and JAAMD: always there. */
    bridge: string
}

export const THEME_CSS_ID = 'virtual:jaamd/theme.css'

const STYLESHEET_IDS: Record<string, keyof SiteStylesheets> = {
    'virtual:jaamd/user.css': 'user',
    [THEME_CSS_ID]: 'theme',
    'virtual:jaamd/code.css': 'code',
    'virtual:jaamd/bridge.css': 'bridge',
}

/** What a stylesheet the site does not have resolves to: an empty module. */
const EMPTY_STYLESHEETS = Object.keys(STYLESHEET_IDS).map((id) => {
    return '\0' + id
})

/** The virtual modules of the site: its config, its stylesheets, and the card
 *  renderer, absolute, when it has one. */
export function siteVirtualPlugin(config: object, stylesheets: SiteStylesheets, ogImageRenderer: string | null) {
    return {
        name: 'jaamd:site',
        resolveId(source: string) {
            if (source === SITE_ID) {
                return RESOLVED_SITE
            }
            if (source === OG_IMAGE_RENDERER_ID) {
                return ogImageRenderer
            }

            const stylesheet = STYLESHEET_IDS[source]
            if (stylesheet) {
                // The real path lets Vite process it as ordinary CSS.
                return stylesheets[stylesheet] ?? '\0' + source
            }
            return null
        },
        load(id: string) {
            if (id === RESOLVED_SITE) {
                return `export default ${JSON.stringify(config)};`
            }
            return EMPTY_STYLESHEETS.includes(id) ? '' : null
        },
    }
}
