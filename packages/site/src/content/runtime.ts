/// <reference path="../env.d.ts" />

import type { LocaleAlternate } from './locales.ts'
import type { PageMeta, SiteFeed } from './meta.ts'
import type { PartConfig } from './part-config.ts'
import config from 'virtual:jaamd/site'
import { hreflangLinks } from './locales.ts'
import { feedFor } from './meta.ts'
import { uiString, type UiKey } from './ui.ts'
import { fileHref, type PartUrls } from './urls.ts'

export const DEFAULT_LOCALE: string = config.defaultLocale

/** The language tag of a locale's pages; `lang` when the site is not localised. */
export function languageOf(locale: string = DEFAULT_LOCALE): string {
    const known = config.locales.find(({ code }) => {
        return code === locale
    })
    return known?.tag ?? config.lang
}

/** The feed a page in `language` links: the one in its language, else the
 *  default language's, else the site's only one. None on a site
 *  without a feed. */
export function feedOf(language: string = languageOf()): SiteFeed | undefined {
    return feedFor(config.feeds, language, languageOf())
}

/** A page's whole title: its own, then the site's; the site's alone without one. */
export function documentTitle(title?: string): string {
    return title ? `${title} | ${config.title}` : config.title
}

/** A page's description: its own, else the site's, else the site's title. */
export function siteDescription(own?: string | null): string {
    return own ?? config.description ?? config.title
}

/** What the head of a page in `locale` says of its languages. */
export function languageMeta(
    locale: string,
    alternates: LocaleAlternate[],
): Pick<PageMeta, 'language' | 'alternates' | 'xDefault'> {
    return { language: languageOf(locale), ...hreflangLinks(alternates, DEFAULT_LOCALE) }
}

/** The size Open Graph and X expect of a large card. */
const CARD_SIZE = { width: 1200, height: 630 }

/** A page's image: its own, else its card when the site draws them, below the
 *  deployment base as an `ogImage` is written; else none, for the site's. */
export function pageImage(
    own: string | false | undefined,
    slug: string,
    urls: PartUrls,
): Pick<PageMeta, 'image' | 'imageSize'> {
    if (own !== undefined || !config.ogImageRenderer) {
        return { image: own }
    }
    return { image: fileHref(`${slug}.png`, { ...urls, deploymentBase: '' }), imageSize: CARD_SIZE }
}

/** The interface strings for a page, already resolved. */
export function ui(locale: string = DEFAULT_LOCALE) {
    return (key: UiKey) => {
        return uiString(config.ui, locale, key)
    }
}

interface LocalePath {
    params: { locale: string | undefined }
}

/** The paths of a file each language of the docs, or of the blog, has, such as
 *  `rss.xml`: the default language's at their address, the others' below their code. */
export function localePaths({ locales, defaultLocale }: PartConfig): LocalePath[] {
    const others = locales.filter(({ code }) => {
        return code !== defaultLocale
    })
    const codes = others.map(({ code }) => {
        return code
    })
    return [undefined, ...codes].map((locale) => {
        return { params: { locale } }
    })
}

/** As `localePaths`, for the llms files: those at the site's root are the site's own. */
export function llmsPaths(part: PartConfig): LocalePath[] {
    return localePaths(part).filter(({ params }) => {
        return part.base !== '' || params.locale !== undefined
    })
}

/** `read`, run once per build and shared after; in dev, where files come and
 *  go, run on every call. The first call's arguments win: pass only what a
 *  build holds fixed, such as `site`. */
export function oncePerBuild<Args extends unknown[], Result>(
    read: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
    let cached: Promise<Result> | undefined

    return (...args) => {
        if (!import.meta.env.PROD) {
            return read(...args)
        }
        cached ??= read(...args)
        return cached
    }
}
