/** language[-Script][-REGION], lowercased. */
export const LOCALE_RE: RegExp

/** Whether `segment` names a language, as a localised tree's directories do. */
export function isLocale(segment: string): boolean
