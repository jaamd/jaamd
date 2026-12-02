import { ucfirst } from './helpers.ts'
import { LOCALE_RE } from './locale-codes.mjs'

export { isLocale } from './locale-codes.mjs'

/** Region for a language that does not name one. Listed, never derived. */
const LANGUAGE_REGION: Record<string, string> = {
    af: 'ZA',
    am: 'ET',
    ar: 'SA',
    az: 'AZ',
    be: 'BY',
    bg: 'BG',
    bn: 'BD',
    bs: 'BA',
    ca: 'ES',
    cs: 'CZ',
    cy: 'GB',
    da: 'DK',
    de: 'DE',
    el: 'GR',
    en: 'GB',
    es: 'ES',
    et: 'EE',
    eu: 'ES',
    fa: 'IR',
    fi: 'FI',
    fr: 'FR',
    ga: 'IE',
    gd: 'GB',
    gl: 'ES',
    gu: 'IN',
    ha: 'NG',
    he: 'IL',
    hi: 'IN',
    hr: 'HR',
    hu: 'HU',
    hy: 'AM',
    id: 'ID',
    ig: 'NG',
    is: 'IS',
    it: 'IT',
    ja: 'JP',
    jv: 'ID',
    ka: 'GE',
    kk: 'KZ',
    km: 'KH',
    kn: 'IN',
    ko: 'KR',
    ky: 'KG',
    lo: 'LA',
    lt: 'LT',
    lv: 'LV',
    mk: 'MK',
    ml: 'IN',
    mn: 'MN',
    mr: 'IN',
    ms: 'MY',
    mt: 'MT',
    my: 'MM',
    nb: 'NO',
    ne: 'NP',
    nl: 'NL',
    nn: 'NO',
    no: 'NO',
    pa: 'IN',
    pl: 'PL',
    ps: 'AF',
    pt: 'PT',
    ro: 'RO',
    ru: 'RU',
    si: 'LK',
    sk: 'SK',
    sl: 'SI',
    so: 'SO',
    sq: 'AL',
    sr: 'RS',
    su: 'ID',
    sv: 'SE',
    sw: 'TZ',
    ta: 'IN',
    te: 'IN',
    tg: 'TJ',
    th: 'TH',
    tk: 'TM',
    tl: 'PH',
    tr: 'TR',
    uk: 'UA',
    ur: 'PK',
    uz: 'UZ',
    vi: 'VN',
    yo: 'NG',
    zh: 'CN',
    zu: 'ZA',
}

export interface Locale {
    /** Lowercased directory name, and the URL segment. */
    code: string
    /** BCP-47, for `lang` and `hreflang`. */
    tag: string
    /** Native name, for the switcher menu. */
    name: string
    /** Emoji, or null for a language with no listed region. */
    flag: string | null
}

/** Where the page a reader is on lives in one locale. */
export interface LocaleAlternate {
    locale: Locale
    href: string
    /** False when this locale has no such page and the href is its opening one. */
    translated: boolean
}

interface LocaleParts {
    language: string
    script: string | undefined
    region: string | undefined
}

/** The parts of a locale code, lower case; null when it is none. */
function localeParts(code: string): LocaleParts | null {
    const match = LOCALE_RE.exec(code.toLowerCase())
    const language = match?.[1]
    if (!match || language === undefined) {
        return null
    }
    return { language, script: match[2], region: match[3] }
}

/** The region a code names, upper case, else where its language is most at home. */
function regionOf({ language, region }: LocaleParts): string | undefined {
    return region?.toUpperCase() ?? LANGUAGE_REGION[language]
}

/** "pt-br" becomes "pt-BR", "zh-hans" becomes "zh-Hans". */
export function localeTag(code: string): string {
    const parts = localeParts(code)
    if (!parts) {
        return code
    }
    const { language, script, region } = parts
    return [language, script && ucfirst(script), region && region.toUpperCase()].filter(Boolean).join('-')
}

function localeName(tag: string): string {
    try {
        const names = new Intl.DisplayNames([tag], { type: 'language' })
        return ucfirst(names.of(tag) ?? tag)
    } catch {
        return tag
    }
}

/** Regional indicators, A at U+1F1E6. */
function localeFlag(code: string): string | null {
    const parts = localeParts(code)
    const region = parts ? regionOf(parts) : undefined
    if (!region) {
        return null
    }
    return String.fromCodePoint(
        ...Array.from(region, (letter) => {
            return 0x1f1e6 + letter.charCodeAt(0) - 65
        }),
    )
}

/** Open Graph wants language_TERRITORY, not a BCP-47 tag. The territory comes
 *  from the code when it names one, and from LANGUAGE_REGION otherwise. */
export function openGraphLocale(code: string): string {
    const parts = localeParts(code)
    if (!parts) {
        return code
    }

    const region = regionOf(parts)
    return region ? `${parts.language}_${region}` : parts.language
}

export function describeLocale(code: string): Locale {
    const tag = localeTag(code)
    return { code, tag, name: localeName(tag), flag: localeFlag(code) }
}

/** Empty for the locale that owns the unprefixed urls. */
export function localeSegment(locale?: string, defaultLocale?: string): string {
    return !locale || locale === defaultLocale ? '' : locale
}

/** `path` below a mount in `locale`: its prefix, then `path`. The default
 *  locale has none. */
export function localisedPath(path: string, locale: string | undefined, defaultLocale: string | undefined): string {
    return [localeSegment(locale, defaultLocale), path].filter(Boolean).join('/')
}

/** A path split at its locale directory, when its first segment is one of
 *  `locales`: `it/hello.md` gives `it` and `hello.md`. */
export function splitLocale(path: string, locales: string[]): { locale: string | undefined; path: string } {
    const slash = path.indexOf('/')
    if (slash === -1) {
        return { locale: undefined, path }
    }

    // On disk as written, `pt-BR`; a code in lower case, as `locales` hold them.
    const first = path.slice(0, slash).toLowerCase()
    if (!locales.includes(first)) {
        return { locale: undefined, path }
    }

    return { locale: first, path: path.slice(slash + 1) }
}

/** The locale that owns the unprefixed urls: `lang` as a code, lower case,
 *  once there are locales; as written otherwise. */
export function defaultLocaleOf(locales: readonly (string | Locale)[], lang: string): string {
    return locales.length > 0 ? lang.toLowerCase() : lang
}

/** The segment a generated slug carries, with its separator. */
export function localePrefix(locale?: string, defaultLocale?: string): string {
    const segment = localeSegment(locale, defaultLocale)
    return segment ? `${segment}/` : ''
}

/** What to iterate when building: every locale, or one unlocalised pass. */
export function routedLocales(locales: Locale[]): (string | undefined)[] {
    return locales.length > 0
        ? locales.map((l) => {
              return l.code
          })
        : [undefined]
}

/** The locale codes whose urls carry a prefix. */
export function prefixedLocales(locales: Locale[], defaultLocale: string): string[] {
    return locales
        .map((locale) => {
            return locale.code
        })
        .filter((code) => {
            return localeSegment(code, defaultLocale) !== ''
        })
}

/** One `<link rel="alternate" hreflang>` of a page. */
export interface HreflangLink {
    code: string
    tag: string
    href: string
}

/** What a page's `<head>` says of its languages, as `MetaProps` takes it. */
export interface HreflangLinks {
    alternates: HreflangLink[]
    xDefault: string | undefined
}

/** What a page's `<head>` says of its languages, from the switcher's
 *  `alternates`: hreflang for its real translations alone, and as x-default
 *  the default language's entry, a fallback when the page has no translation
 *  into it. */
export function hreflangLinks(alternates: LocaleAlternate[], defaultLocale: string): HreflangLinks {
    const translations = alternates
        .filter((alternate) => {
            return alternate.translated
        })
        .map((alternate) => {
            return {
                code: alternate.locale.code,
                tag: alternate.locale.tag,
                href: alternate.href,
            }
        })

    const xDefault = alternates.find((alternate) => {
        return alternate.locale.code === defaultLocale
    })?.href

    return { alternates: translations, xDefault }
}
