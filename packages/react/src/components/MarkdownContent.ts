'use client'

import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
import { enhance, type Features, type Labels } from '@jaamd/core/client'
import { createElement, useEffect, useRef } from 'react'

export type HTMLTag = keyof HTMLElementTagNameMap

interface OwnProps<Tag extends HTMLTag> {
    /** The element to render as: a div by default. */
    as?: Tag | undefined
    /** Features to turn off. All on by default. */
    features?: Features | undefined
    /** Text JAAMD writes into the page. English by default. */
    labels?: Partial<Labels> | undefined
}

/** Rendered Markdown, as HTML or as elements. */
type Content =
    | {
          /** HTML you trust: it goes into the page as it is. */
          html: string
          children?: undefined
      }
    | { html?: undefined; children?: ReactNode }

export type MarkdownContentProps<Tag extends HTMLTag = 'div'> = OwnProps<Tag> &
    Content &
    Omit<ComponentPropsWithoutRef<Tag>, keyof OwnProps<Tag> | 'html' | 'children' | 'dangerouslySetInnerHTML'>

/** Wraps rendered Markdown and runs JAAMD's client script on it. */
export function MarkdownContent<Tag extends HTMLTag = 'div'>(props: MarkdownContentProps<Tag>): ReactElement {
    const { as = 'div', className, html, children, features, labels, ...attributes } = props as MarkdownContentProps
    const ref = useRef<HTMLDivElement>(null)
    const isHtml = html !== undefined

    useEffect(() => {
        const element = ref.current
        if (!element) {
            return
        }

        // React owns the elements it rendered: none of them may change place.
        const options = { features, labels, wrap: isHtml }
        let dispose = enhance(element, options)

        // What is inside can change while this component does not render.
        const observer = new MutationObserver(() => {
            dispose()
            dispose = enhance(element, options)
            observer.takeRecords()
        })
        observer.observe(element, { childList: true, subtree: true })

        return () => {
            observer.disconnect()
            dispose()
        }
    }, [isHtml, features, labels])

    return createElement(
        as,
        {
            ...attributes,
            ref,
            className: className ? `jaamd-content ${className}` : 'jaamd-content',
            ...(isHtml ? { dangerouslySetInnerHTML: { __html: html } } : {}),
        },
        children,
    )
}
