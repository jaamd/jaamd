import type { RenderOptions } from '../pipeline.ts'
import type { ComponentPropsWithoutRef, JSX, JSXElementConstructor, ReactElement, ReactNode } from 'react'
import { toJsxRuntime, type Components as RuntimeComponents } from 'hast-util-to-jsx-runtime'
import { createElement, useMemo } from 'react'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { pipeline } from '../pipeline.ts'
import { MarkdownContent, type HTMLTag, type MarkdownContentProps } from './MarkdownContent.ts'

type Tags = keyof JSX.IntrinsicElements

/** A link always has an address: a router's link, which requires one, can render it. */
type ElementProps<Tag extends Tags> = ComponentPropsWithoutRef<Tag> & (Tag extends 'a' ? { href: string } : unknown)

/** What renders the elements, by the tag they would have. */
export type Components = {
    [Tag in Tags]?: JSXElementConstructor<ElementProps<Tag>> | Tags
}

export type MarkdownProps<Tag extends HTMLTag = 'div'> = RenderOptions & {
    /** Markdown source. */
    children?: string | null | undefined
    components?: Components | undefined
} & Omit<MarkdownContentProps<Tag>, keyof RenderOptions | 'components' | 'children' | 'html'>

/** Renders Markdown source inside `<MarkdownContent>`, on a server or in the browser. */
export function Markdown<Tag extends HTMLTag = 'div'>(props: MarkdownProps<Tag>): ReactElement {
    const { children, components, features, labels, highlighter, theme, remarkPlugins, rehypePlugins, ...attributes } =
        props as MarkdownProps

    const tree = useMemo(() => {
        const source = children ?? ''
        // JSX makes an array of text mixed with values: it would be read as an empty source.
        if (typeof source !== 'string') {
            throw new TypeError('<Markdown> takes its source as one string: <Markdown>{source}</Markdown>')
        }

        const processor = pipeline({ features, labels, highlighter, theme, remarkPlugins, rehypePlugins })
        return processor.runSync(processor.parse(source), source)
    }, [children, features, labels, highlighter, theme, remarkPlugins, rehypePlugins])

    const elements = useMemo((): ReactNode => {
        return toJsxRuntime(tree, {
            Fragment,
            jsx,
            jsxs,
            components: components as Partial<RuntimeComponents> | undefined,
            ignoreInvalidStyle: true,
        })
    }, [tree, components])

    return createElement(MarkdownContent, { ...attributes, features, labels }, elements)
}
