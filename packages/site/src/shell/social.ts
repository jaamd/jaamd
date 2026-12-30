import type { SiteResolvedConfig } from '../config.ts'
import { FORGES, forgeOf } from '../content/forges.ts'

export interface SocialLink {
    href: string
    label: string
    /** The path of a forge's icon. */
    icon?: string | undefined
    /** The markup the project gives, in place of the icon. */
    svg?: string | undefined
}

/** The links the project lists, each with the name and the icon of its forge when its key is one. */
function listedLinks(social: SiteResolvedConfig['social']): SocialLink[] {
    return Object.entries(social).map(([key, link]) => {
        const { href, label, svg } = typeof link === 'string' ? { href: link } : link
        const forge = FORGES[key]
        return { href, label: label ?? forge?.label ?? key, icon: forge?.icon, svg }
    })
}

/** The project's links, then its repository, unless they lead to it or to a forge already. */
export function buildSocialLinks({ social, repoUrl }: SiteResolvedConfig): SocialLink[] {
    const links = listedLinks(social)
    const namesForge = Object.keys(social).some((key) => {
        return key in FORGES
    })
    const linksRepository = links.some(({ href }) => {
        return href === repoUrl
    })
    if (repoUrl === null || namesForge || linksRepository) {
        return links
    }

    const forge = forgeOf(repoUrl)
    return [...links, { href: repoUrl, label: forge?.label ?? 'Repository', icon: forge?.icon }]
}
