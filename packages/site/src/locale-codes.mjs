// Plain JavaScript: the packages' bins import it, and Node does not strip types below node_modules.

/** ISO 639-1. A three-letter directory such as `api` is never a locale. */
const LANGUAGES = new Set(
    (
        'aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co ' +
        'cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd ' +
        'gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ' +
        'ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg ' +
        'mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os ' +
        'pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss ' +
        'st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo ' +
        'wa wo xh yi yo za zh zu'
    ).split(' '),
)

/** language[-Script][-REGION], lowercased: ids arrive slugged from the loader. */
export const LOCALE_RE = /^([a-z]{2})(?:-([a-z]{4}))?(?:-([a-z]{2}))?$/

/**
 * Whether `segment` names a language, as a localised tree's directories do:
 * `it`, `pt-BR`, `zh-Hans`.
 * @param {string} segment
 * @returns {boolean}
 */
export function isLocale(segment) {
    const match = LOCALE_RE.exec(segment.toLowerCase())
    const language = match?.[1]
    return language !== undefined && LANGUAGES.has(language)
}
