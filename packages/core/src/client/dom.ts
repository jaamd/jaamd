/**
 * `github-slugger`'s algorithm, matching the ids Astro's rehypeHeadingIds emits.
 * Reimplemented, not imported: the package would nearly double the client.
 *
 * `-` and `_` survive, only the literal space becomes a dash ("a / b" → "a--b"),
 * other separators (`&nbsp;`) are dropped, nothing is trimmed. Property escapes,
 * not `\w`, which drops CJK and Cyrillic.
 */
export function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/(?![-_ ])[\p{P}\p{S}\p{C}\p{Z}]/gu, '')
        .replace(/ /g, '-')
}

export function uniqueElementId(base: string): string {
    const seed = base || 'section'
    if (!document.getElementById(seed)) {
        return seed
    }

    let n = 1
    while (document.getElementById(`${seed}-${n}`)) {
        n++
    }
    return `${seed}-${n}`
}
