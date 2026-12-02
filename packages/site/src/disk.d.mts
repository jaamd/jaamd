/** Whether a file or directory is left out of a content tree, as Astro's glob loader leaves it. */
export function isHidden(name: string): boolean

/** The language directories below `dir`, as written on disk, and whether every visible entry is one. */
export function languageTree(dir: string): { languages: string[]; localised: boolean }

/** Where a new file of a bin goes: `dir`, or its directory for `lang`. */
export function languageDirectory(dir: string, lang: string | null, names: { shownDir: string; what: string }): string
