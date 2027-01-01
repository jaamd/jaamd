/** Sätteri mdast and hast plugins. `:::` blocks require `features.directive`. */

import type {
    HastPluginDefinition,
    HastPluginEntry,
    MdastPluginDefinition,
    MdastPluginEntry,
    MdastPluginList,
    MdastVisitorContext,
} from 'satteri'
import { resolveFeatures, type CommonOptions } from '../features.ts'
import { CLASS, DEFAULT_LABELS, withLabels } from '../markup.ts'
import {
    alertParts,
    asideBlock,
    codeTabsBlocks,
    codeTabsIds,
    fileTreeBlocks,
    hasExpression,
    headingLinkElement,
    isClaimed,
    spoilerData,
    stepsBlocks,
    tocBlock,
} from '../render.ts'

/** GitHub-style `> [!NOTE]` alerts. */
export function satteriAlert(): MdastPluginDefinition {
    return {
        name: 'jaamd-alert',
        blockquote(node, ctx) {
            const alert = alertParts(node)
            if (alert) {
                ctx.replaceNode(node, { ...node, ...alert })
            }
        },
    }
}

/** `:::code-tabs` container wrapping fenced blocks. */
export function satteriCodeTabs(): MdastPluginEntry {
    return ({ source }) => {
        const nextId = codeTabsIds(source)

        return {
            name: 'jaamd-code-tabs',
            containerDirective(node, ctx) {
                const blocks = node.name === 'code-tabs' ? codeTabsBlocks(node, nextId) : null
                if (blocks) {
                    ctx.replaceNode(node, blocks)
                }
            },
        }
    }
}

export interface SatteriTocOptions {
    /** Name of a landmark written without a title. */
    label?: string
}

/** `:::toc` container: the author's list, wrapped in a landmark. */
export function satteriToc(options: SatteriTocOptions = {}): MdastPluginDefinition {
    const fallback = options.label ?? DEFAULT_LABELS.toc

    return {
        name: 'jaamd-toc',
        containerDirective(node, ctx) {
            const toc = node.name === 'toc' ? tocBlock(node, fallback) : null
            if (toc) {
                ctx.replaceNode(node, toc)
            }
        },
    }
}

type Directive = Parameters<
    NonNullable<MdastPluginDefinition['containerDirective' | 'leafDirective' | 'textDirective']>
>[0]

const markSpoiler = (tagName: 'span' | 'div') => {
    return (node: Directive, ctx: MdastVisitorContext): void => {
        if (node.name !== 'spoiler') {
            return
        }
        ctx.setProperty(node, 'data', { ...node.data, ...spoilerData(tagName) })
    }
}

/** Spoilers: `:spoiler[text]` inline, or a `:::spoiler` block. */
export function satteriSpoiler(): MdastPluginDefinition {
    return {
        name: 'jaamd-spoiler',
        textDirective: markSpoiler('span'),
        leafDirective: markSpoiler('div'),
        containerDirective: markSpoiler('div'),
    }
}

/** Starlight's asides: `:::note`, `:::tip`, `:::caution` and `:::danger`. Runs
 *  after the project's plugins, which can claim these names for themselves. */
export function satteriAside(): MdastPluginDefinition {
    return {
        name: 'jaamd-aside',
        containerDirective(node, ctx) {
            const aside = asideBlock(node)
            if (aside) {
                ctx.replaceNode(node, aside)
            }
        },
    }
}

/** `:::steps` container: its numbered list, drawn as a sequence. Runs after the
 *  project's plugins, which can claim the name for themselves. */
export function satteriSteps(): MdastPluginDefinition {
    return {
        name: 'jaamd-steps',
        containerDirective(node, ctx) {
            const blocks = stepsBlocks(node)
            if (blocks) {
                ctx.replaceNode(node, blocks)
            }
        },
    }
}

/** `:::file-tree` container: its nested list, drawn as files and folders. Runs
 *  after the project's plugins, which can claim the name for themselves. */
export function satteriFileTree(): MdastPluginDefinition {
    return {
        name: 'jaamd-file-tree',
        containerDirective(node, ctx) {
            const blocks = fileTreeBlocks(node)
            if (blocks) {
                ctx.replaceNode(node, blocks)
            }
        },
    }
}

function keepAsDiv(node: Directive, ctx: MdastVisitorContext): void {
    if (isClaimed(node)) {
        return
    }
    ctx.setProperty(node, 'data', { ...node.data, hName: 'div' })
}

/**
 * Keeps directives no plugin claimed, which Sätteri drops with their content.
 * Blocks become a plain `<div>`, an inline `:name` its source text. Runs last.
 */
export function satteriDirectiveFallback(): MdastPluginDefinition {
    return {
        name: 'jaamd-directive-fallback',
        options: { position: true },
        containerDirective: keepAsDiv,
        leafDirective: keepAsDiv,
        textDirective(node, ctx) {
            if (isClaimed(node)) {
                return
            }
            const { start, end } = node.position ?? {}
            if (start?.offset === undefined || end?.offset === undefined) {
                return
            }
            ctx.replaceNode(node, { type: 'text', value: ctx.source.slice(start.offset, end.offset) })
        },
    }
}

/** Wraps tables in a scroll container. */
export function satteriTableWrapper(): HastPluginDefinition {
    return {
        name: 'jaamd-table-wrapper',
        element: {
            filter: ['table'],
            visit(node, ctx) {
                ctx.wrapNode(node, {
                    type: 'element',
                    tagName: 'div',
                    properties: { className: [CLASS.tableWrapper] },
                    children: [],
                })
            },
        },
    }
}

export interface SatteriHeadingLinksOptions {
    /** Prefix of the anchor's name: "Link to section: Setup". */
    label?: string
}

/** Appends the anchor to headings that have an id. Runs after the plugin that assigns the ids. */
export function satteriHeadingLinks(options: SatteriHeadingLinksOptions = {}): HastPluginDefinition {
    const label = options.label ?? DEFAULT_LABELS.headingLink

    return {
        name: 'jaamd-heading-links',
        element: {
            filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
            visit(node, ctx) {
                const id = node.properties?.id
                // An MDX expression has no text yet: left to the client. No id, no target.
                if (typeof id !== 'string' || id === '' || hasExpression(node)) {
                    return
                }
                ctx.appendChild(node, headingLinkElement(id, ctx.textContent(node), label))
            },
        },
    }
}

export interface SatteriOptions extends CommonOptions {
    /** The plugin that gives headings their ids, placed before the links that
     *  read them. Without one, only headings that already have an id get a link. */
    headingIds?: HastPluginEntry | undefined
    /** The project's own mdast plugins, placed ahead of the asides, the steps and the file trees. */
    mdastPlugins?: MdastPluginList | undefined
    /** Render the directives no plugin claims. Off where another tool does.
     *  @default true */
    directiveFallback?: boolean | undefined
}

/** JAAMD's plugins for Sätteri, in the order they have to run, and the parser
 *  features they need. */
export function satteriPlugins(options: SatteriOptions = {}): {
    features: { directive: boolean }
    mdastPlugins: MdastPluginEntry[]
    hastPlugins: HastPluginEntry[]
} {
    const on = resolveFeatures(options.features)
    const labels = withLabels(options.labels)

    return {
        features: { directive: on.directives },
        mdastPlugins: [
            ...(on.alerts ? [satteriAlert()] : []),
            ...(on.codeTabs ? [satteriCodeTabs()] : []),
            ...(on.toc ? [satteriToc({ label: labels.toc })] : []),
            ...(on.spoilers ? [satteriSpoiler()] : []),
            ...((options.mdastPlugins ?? []) as MdastPluginEntry[]),
            ...(on.asides ? [satteriAside()] : []),
            ...(on.steps ? [satteriSteps()] : []),
            ...(on.fileTree ? [satteriFileTree()] : []),
            ...(on.directives && options.directiveFallback !== false ? [satteriDirectiveFallback()] : []),
        ],
        hastPlugins: [
            ...(on.tables ? [satteriTableWrapper()] : []),
            ...(on.headingLinks
                ? [
                      ...(options.headingIds ? [options.headingIds] : []),
                      satteriHeadingLinks({ label: labels.headingLink }),
                  ]
                : []),
        ],
    }
}

export type { Feature, Features } from '../features.ts'
export type { Labels } from '../markup.ts'
