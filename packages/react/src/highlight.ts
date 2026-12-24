import type { Element, Root } from 'hast'
import type { Plugin } from 'unified'
import { toString } from 'hast-util-to-string'
import { CONTINUE, SKIP, visit } from 'unist-util-visit'

/** A theme's name, or one for each mode of the page. */
export type ShikiTheme = string | { light: string; dark: string }

type Colours = { theme: string } | { themes: { light: string; dark: string }; defaultColor: false }

/** What JAAMD uses of a Shiki highlighter. */
export interface Highlighter {
    getLoadedLanguages(): string[]
    getLoadedThemes(): string[]
    codeToHast(
        code: string,
        options: { lang: string; meta: { __raw: string }; tokenizeTimeLimit: number } & Colours,
    ): Root
}

export interface HighlightOptions {
    highlighter: Highlighter
    theme?: ShikiTheme | undefined
}

function coloursOf({ highlighter, theme = highlighter.getLoadedThemes()[0] ?? 'none' }: HighlightOptions): Colours {
    return typeof theme === 'string' ? { theme } : { themes: theme, defaultColor: false }
}

/** The language a code element names in its class. */
function languageOf(code: Element): string | undefined {
    const { className } = code.properties
    const names = Array.isArray(className) ? className.map(String) : []
    return names
        .find((name) => {
            return name.startsWith('language-')
        })
        ?.slice('language-'.length)
}

/** Colours the code blocks. One in a language the highlighter has not loaded stays plain. */
export const rehypeHighlight: Plugin<[HighlightOptions], Root> = (options) => {
    const { highlighter } = options
    const colours = coloursOf(options)

    return (tree) => {
        const languages = new Set(highlighter.getLoadedLanguages())

        visit(tree, 'element', (node, index, parent) => {
            const [code] = node.children
            if (node.tagName !== 'pre' || code?.type !== 'element' || code.tagName !== 'code') {
                return CONTINUE
            }

            const lang = languageOf(code)
            if (!parent || index === undefined || lang === undefined || !languages.has(lang)) {
                return SKIP
            }

            const highlighted = highlighter.codeToHast(toString(code).replace(/\n$/, ''), {
                ...colours,
                lang,
                meta: { __raw: code.data?.meta ?? '' },
                // Without a limit: a line cut short on a slow device would differ from the server's.
                tokenizeTimeLimit: 0,
            })
            parent.children.splice(index, 1, ...(highlighted.children as Element[]))
            return SKIP
        })
    }
}
