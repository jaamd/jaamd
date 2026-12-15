/// <reference path="./env.d.ts" />

import type { SiteFeed } from './config.ts'
import type { Locale } from './locales.ts'
import config from 'virtual:jaamd/site'
import * as locales from './locales.ts'
import { feedFor } from './meta.ts'
import { uiString, type UiKey } from './ui.ts'

/** Every package's languages, for a page's language tag. A package builds
 *  from its own, which may be fewer: never iterate these to build pages. */
const LOCALES: Locale[] = config.locales

/** The virtual config, read once. */
export const DEFAULT_LOCALE: string = config.defaultLocale

export const localePrefix = (locale?: string) => {
    return locales.localePrefix(locale, DEFAULT_LOCALE)
}

/** The language tag of a locale's pages; `lang` when the site is not localised. */
export function languageOf(locale: string = DEFAULT_LOCALE): string {
    return (
        LOCALES.find((known) => {
            return known.code === locale
        })?.tag ?? config.lang
    )
}

/** The feed a page in `language` links: the one in its language, else the
 *  default language's, else the site's only one. None when no package
 *  writes a feed. */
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

/** The interface strings for a page, already resolved. */
export function ui(locale: string = DEFAULT_LOCALE) {
    return (key: UiKey) => {
        return uiString(config.ui, locale, key)
    }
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
