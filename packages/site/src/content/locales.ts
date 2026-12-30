import type { PartConfig } from './part-config.ts'
import { ucfirst } from './helpers.ts'

/** language[-Script][-REGION], in lower case. */
const LOCALE_RE = /^([a-z]{2})(?:-([a-z]{4}))?(?:-([a-z]{2}))?$/

/** The languages the platform can name. */
const LANGUAGES = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' })

/** Whether `segment` names a language, as a localised tree's directories do:
 *  `it`, `pt-BR`, `zh-Hans`. A three-letter directory such as `api` never does. */
export function isLocale(segment: string): boolean {
    const language = LOCALE_RE.exec(segment.toLowerCase())?.[1]
    return language !== undefined && LANGUAGES.of(language) !== undefined
}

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

/** The name of a language in that language. */
function localeName(tag: string): string {
    const names = new Intl.DisplayNames([tag], { type: 'language' })
    return ucfirst(names.of(tag) ?? tag)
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

/** `path` below the docs' or the blog's address in `locale`: after its code,
 *  which the default language goes without. */
export function localisedPath(path: string, locale: string, defaultLocale: string): string {
    const prefix = locale === defaultLocale ? '' : locale
    return [prefix, path].filter(Boolean).join('/')
}

/** The languages of the docs, or of the blog. */
type PartLocales = Pick<PartConfig, 'locales' | 'defaultLocale'>

/** The codes of the languages the docs, or the blog, are built in: the default
 *  one alone when there are no others. */
export function builtLocales({ locales, defaultLocale }: PartLocales): string[] {
    if (locales.length === 0) {
        return [defaultLocale]
    }
    return locales.map((locale) => {
        return locale.code
    })
}

/** The language of a file and its path below the language's directory:
 *  `it/hello.md` is `hello.md` in `it`. Null in a directory left out of a pinned
 *  `locales`, such as a translation under way, which stays unpublished. */
export function splitLocale(
    path: string,
    { locales, defaultLocale }: PartLocales,
): { locale: string; path: string } | null {
    if (locales.length === 0) {
        return { locale: defaultLocale, path }
    }

    const [directory = '', ...rest] = path.split('/')
    // On disk as written, `pt-BR`; a code in lower case, as `locales` hold them.
    const code = directory.toLowerCase()
    const isPublished = locales.some((locale) => {
        return locale.code === code
    })
    return isPublished ? { locale: code, path: rest.join('/') } : null
}

/** The code `lang` goes by among `locales`, in lower case; as written when there are none. */
export function localeCode(locales: readonly (string | Locale)[], lang: string): string {
    return locales.length > 0 ? lang.toLowerCase() : lang
}

/** One `<link rel="alternate" hreflang>` of a page. */
export interface HreflangLink {
    tag: string
    href: string
}

/** What a page's `<head>` says of its languages, as `PageMeta` takes it. */
interface HreflangLinks {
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
        .map(({ locale, href }) => {
            return { tag: locale.tag, href }
        })

    const xDefault = alternates.find((alternate) => {
        return alternate.locale.code === defaultLocale
    })?.href

    return { alternates: translations, xDefault }
}
