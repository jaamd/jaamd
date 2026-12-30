import { z } from 'astro/zod'

/** A root-relative path or an http(s) URL; `//host/...` is neither. */
export function publicUrl(field: string, example: string) {
    return z.string().refine(
        (v) => {
            return /^\/(?!\/)/.test(v) || /^https?:\/\//.test(v)
        },
        {
            message: `${field} must be a public url, such as "${example}"`,
        },
    )
}

/** A link's target: a path, or a URL in a scheme a browser opens as a page or
 *  an address. `javascript:` and `data:` are refused. */
export function linkHref(field: string) {
    return z.string().refine(
        (v) => {
            // A browser drops leading spaces and controls, and tabs and newlines anywhere: drop them all.
            const url = v.replace(/[\p{Cc}\s]/gu, '')
            return !/^[a-z][a-z\d+.-]*:/i.test(url) || /^(https?|mailto|tel):/i.test(url)
        },
        {
            message: `${field} must be a path or an http(s), mailto or tel URL`,
        },
    )
}

/** The options of a record that refuses a key with `message`: zod's own says only that the key is invalid. */
export function invalidKey(message: string) {
    return {
        error: (issue: { code?: string }) => {
            return issue.code === 'invalid_key' ? message : undefined
        },
    }
}
