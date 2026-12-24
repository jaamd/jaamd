/** Type tests, run by `pnpm check`: how a project writes the props. */

import type { ComponentProps, ComponentType, ReactElement } from 'react'
import { createElement } from 'react'
import { createHighlighter } from 'shiki'
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import {
    Markdown,
    MarkdownContent,
    type Components,
    type MarkdownContentProps,
    type MarkdownProps,
} from '../src/index.ts'

// A router's link, whose address is required and can be more than a string.
declare const RouterLink: ComponentType<
    Omit<ComponentProps<'a'>, 'href'> & { href: string | { pathname: string }; replace?: boolean }
>

export const components: Components = {
    a: RouterLink,
    h1: 'h2',
    img: ({ src, alt }): ReactElement => {
        return createElement('img', { src, alt })
    },
}

export const highlighters: MarkdownProps[] = [
    { highlighter: await createHighlighter({ themes: ['nord'], langs: ['ts'] }) },
    {
        highlighter: createHighlighterCoreSync({ engine: createJavaScriptRegexEngine() }),
        theme: { light: 'github-light', dark: 'nord' },
    },
]

export const content: MarkdownContentProps<'article'> = { as: 'article', html: '<p>Hi</p>', id: 'post' }

export const elements = [
    createElement(Markdown, { components, className: 'prose' }, '# Hi'),
    createElement(MarkdownContent, { as: 'section', 'aria-label': 'Post' }, createElement('p')),
]

// @ts-expect-error HTML and children exclude each other.
export const both: MarkdownContentProps = { html: '<p>Hi</p>', children: 'Hi' }

// @ts-expect-error The source is text.
export const source: MarkdownProps = { children: createElement('p') }
