/** Markup shared by the remark and Sätteri plugins: nodes, never strings of HTML,
 *  so that what an author types stays text in every renderer. */

import type { Element, ElementContent } from 'hast'
import type { Blockquote, Code, Data, Emphasis, List, ListItem, Paragraph, RootContent, Text } from 'mdast'
import { CLASS, HEADING_LINK_ICON, ID, labelled } from './markup.ts'

/** mdast `data` that renders the node as another hast element. */
function asHast(hProperties: Record<string, unknown>, hName?: string): Data {
    return (hName ? { hName, hProperties } : { hProperties }) as Data
}

type Block = Blockquote['children'][number]
type Inline = Paragraph['children'][number]
type ContainerDirective = Extract<RootContent, { type: 'containerDirective' }>

/** An element around blocks. */
function box(tagName: string, properties: Record<string, unknown>, children: Block[]): Blockquote {
    return { type: 'blockquote', data: asHast(properties, tagName), children }
}

/** A line with nothing but the marker. */
const ALERT_MARKER = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(\r?\n|$)/i

/**
 * What a blockquote opening with `[!NOTE]` becomes, or null for a plain one. As on
 * GitHub, the marker must be alone on its line: `> [!NOTE] text` stays a blockquote.
 */
export function alertParts(blockquote: Pick<Blockquote, 'children'>): { data: Data; children: Block[] } | null {
    const [paragraph, ...blocks] = blockquote.children
    if (paragraph?.type !== 'paragraph') {
        return null
    }

    const [marker, next, ...others] = paragraph.children
    const match = marker?.type === 'text' ? ALERT_MARKER.exec(marker.value) : null
    if (marker?.type !== 'text' || !match) {
        return null
    }

    const [line, type = '', lineEnd] = match
    const alertType = type.toLowerCase()
    const afterMarker: Paragraph['children'] = [{ type: 'text', value: marker.value.slice(line.length) }]
    if (lineEnd === '') {
        // The marker filled its text node: only a hard break ends the line.
        if (next && next.type !== 'break') {
            return null
        }
        afterMarker.pop()
    } else if (next) {
        afterMarker.push(next)
    }

    const inline = [...afterMarker, ...others]
    const body: Block[] = inline.length > 0 ? [{ ...paragraph, children: inline }, ...blocks] : blocks
    return {
        data: asHast(alertProperties(alertType), 'div'),
        children: [alertTitle(alertType, typeName(alertType)), ...body],
    }
}

function alertProperties(alertType: string): Record<string, unknown> {
    return { className: [CLASS.alert, `${CLASS.alert}-${alertType}`], dir: 'auto' }
}

/** A type as GitHub writes it in a title: "Note". */
function typeName(type: string): Text {
    return { type: 'text', value: type.charAt(0).toUpperCase() + type.slice(1) }
}

/** Title paragraph: the icon of the type, then the title. */
function alertTitle(alertType: string, title: Paragraph['children'][number]): Paragraph {
    return {
        type: 'paragraph',
        children: [alertIcon(alertType), title],
        data: asHast({ className: CLASS.alertTitle, dir: 'auto' }),
    }
}

/** Starlight's asides, and the alert each one is drawn as: its "caution" is
 *  GitHub's warning, its "danger" GitHub's caution. */
const ASIDE_ALERTS = new Map([
    ['note', 'note'],
    ['tip', 'tip'],
    ['caution', 'warning'],
    ['danger', 'caution'],
])

/** The alert a `:::note` becomes, titled with its `[label]` or its own name.
 *  Null for a directive that is not an aside, or that another plugin claimed. */
export function asideBlock(directive: Pick<ContainerDirective, 'name' | 'children' | 'data'>): Blockquote | null {
    const alertType = ASIDE_ALERTS.get(directive.name)
    if (!alertType || isClaimed(directive)) {
        return null
    }

    const [first, ...others] = directive.children
    const label = isDirectiveLabel(first) ? first : null
    const title = label && label.children.length > 0 ? asideTitle(label) : typeName(directive.name)
    const body = label ? others : directive.children

    return box('div', alertProperties(alertType), [alertTitle(alertType, title), ...body])
}

/** In a span of its own: the title is a flex row, where code or emphasis would each become a column. */
function asideTitle(label: Paragraph): Emphasis {
    return { type: 'emphasis', data: asHast({}, 'span'), children: label.children }
}

/** What a `:::steps` holds, with its numbered lists marked as steps. Null without
 *  one, or for a directive that another plugin claimed. */
export function stepsBlocks(directive: Pick<ContainerDirective, 'name' | 'children' | 'data'>): Block[] | null {
    const isOrdered = (child: Block): child is List => {
        return child.type === 'list' && child.ordered === true
    }
    if (directive.name !== 'steps' || isClaimed(directive) || !directive.children.some(isOrdered)) {
        return null
    }

    return directive.children.map((child) => {
        // With `list-style: none`, Safari stops announcing a list that has no role.
        return isOrdered(child) ? { ...child, data: asHast({ className: [CLASS.steps], role: 'list' }) } : child
    })
}

/** What a `:::file-tree` holds, with its lists drawn as trees of files. Null
 *  without one, or for a directive that another plugin claimed. */
export function fileTreeBlocks(directive: Pick<ContainerDirective, 'name' | 'children' | 'data'>): Block[] | null {
    const hasList = directive.children.some((child) => {
        return child.type === 'list'
    })
    if (directive.name !== 'file-tree' || isClaimed(directive) || !hasList) {
        return null
    }

    return directive.children.map((child) => {
        return child.type === 'list' ? box('div', { className: [CLASS.fileTree] }, [fileList(child)]) : child
    })
}

/** One level of a file tree. Never spread: blank lines between the entries would make paragraphs of them. */
function fileList(list: List): List {
    return {
        ...list,
        ordered: false,
        spread: false,
        data: asHast({ role: 'list' }, 'ul'),
        children: list.children.map(fileEntry),
    }
}

/** Keeps a name and its comment two words, for a search index or a screen reader. */
const SPACE: Text = { type: 'text', value: ' ' }

/** A file, a folder, or `…` for the entries left out. */
function fileEntry(item: ListItem): ListItem {
    const [first, ...others] = item.children
    if (first?.type !== 'paragraph') {
        return item
    }

    const { name, comment } = splitFileName(first.children)
    const text = name.map(textOf).join('').trim()
    const hasEntries = others.some((child) => {
        return child.type === 'list'
    })
    const line: Paragraph = { ...first, children: comment.length > 0 ? [...name, SPACE, fileComment(comment)] : name }
    const nested = others.map((child) => {
        return child.type === 'list' ? fileList(child) : child
    })

    return {
        ...item,
        spread: false,
        data: asHast(fileProperties(text, hasEntries)),
        children: [line, ...nested],
    }
}

function fileProperties(name: string, hasEntries: boolean): Record<string, unknown> {
    if (hasEntries || name.endsWith('/')) {
        return { dataType: 'folder' }
    }
    if (name === '…' || name === '...') {
        return { dataType: 'more' }
    }

    // For a stylesheet that gives a kind of file an icon of its own.
    const extension = /\.([^.]+)$/.exec(name)?.[1]
    return { dataType: 'file', ...(extension ? { dataExt: extension.toLowerCase() } : {}) }
}

/** The name ends at the first space outside formatting: one with spaces goes in bold or in backticks. */
function splitFileName(line: Inline[]): { name: Inline[]; comment: Inline[] } {
    const at = line.findIndex((node) => {
        return node.type === 'text' && /\s/.test(node.value)
    })
    const node = line[at]
    if (node?.type !== 'text') {
        return { name: line, comment: [] }
    }

    const space = node.value.search(/\s/)
    const before: Text = { type: 'text', value: node.value.slice(0, space) }
    const after: Text = { type: 'text', value: node.value.slice(space).trimStart() }
    const isNotEmpty = (child: Inline) => {
        return child.type !== 'text' || child.value !== ''
    }

    return {
        name: [...line.slice(0, at), before].filter(isNotEmpty),
        comment: [after, ...line.slice(at + 1)].filter(isNotEmpty),
    }
}

function fileComment(children: Inline[]): Emphasis {
    return { type: 'emphasis', data: asHast({ className: [CLASS.fileTreeComment] }, 'span'), children }
}

/** Whether a plugin has already said how a directive renders. */
export function isClaimed(node: { data?: object | null | undefined }): boolean {
    return !!node.data && 'hName' in node.data
}

function alertIcon(type: string): Emphasis {
    return {
        type: 'emphasis',
        data: asHast(
            {
                className: [CLASS.alertIcon],
                viewBox: '0 0 16 16',
                width: '16',
                height: '16',
                ariaHidden: 'true',
            },
            'svg',
        ),
        children: [
            {
                type: 'emphasis',
                data: asHast({ d: ALERT_ICON_PATHS[type] ?? '' }, 'path'),
                children: [],
            },
        ],
    }
}

/** Directive `data` for a spoiler: a span inline, a div as a block. */
export function spoilerData(tagName: 'span' | 'div'): Data {
    return asHast({ className: [CLASS.spoiler] }, tagName)
}

/** Where the annotations of a code meta start: `{1,3}`, `/word/`, `"word"` or `key=value`. */
const META_ANNOTATION = /(?:^|\s)(?=[{/"']|[\w-]+=)/

/**
 * A code tab's meta, split into the label written first and the annotations
 * after it, which stay on the code block for the highlighter:
 * `npm {1}` is the label "npm" with `{1}` left on the block.
 */
export function splitCodeTabMeta(meta: string | null | undefined): { label: string; annotations: string | null } {
    if (!meta) {
        return { label: '', annotations: null }
    }

    const at = meta.search(META_ANNOTATION)
    if (at === -1) {
        return { label: meta.trim(), annotations: null }
    }

    const annotations = meta.slice(at).trim()
    return { label: meta.slice(0, at).trim(), annotations: annotations || null }
}

/** Tab label: the meta's label, then language, then "Tab N". */
function codeTabLabel(code: Code, i: number): string {
    return splitCodeTabMeta(code.meta).label || code.lang || `Tab ${i + 1}`
}

/** FNV-1a, 32-bit, in base 36. */
function hash(text: string): string {
    let value = 0x811c9dc5
    for (const char of text) {
        value ^= char.codePointAt(0) ?? 0
        value = Math.imul(value, 0x01000193)
    }
    return (value >>> 0).toString(36)
}

/**
 * Names the `:::code-tabs` groups of a document: a hash of its source and of the
 * group's position in it. Groups of two documents on one page differ unless
 * the two documents are the same.
 */
export function codeTabsIds(source: string): () => string {
    const document = hash(source)
    let groups = 0

    return () => {
        return `${ID.codeTabs}${hash(`${groups++}\0${document}`)}`
    }
}

/** The `[label]` remark-directive and Sätteri put in a flagged paragraph. */
function isDirectiveLabel(node: RootContent | undefined): node is Paragraph {
    return node?.type === 'paragraph' && node.data?.directiveLabel === true
}

/**
 * What a `:::code-tabs` becomes, or null without code: each code block opens a
 * tab, and what follows it up to the next goes in its panel. What comes before
 * the first one stays ahead of the tabs; a `[label]` is dropped. Groups with the
 * same `{sync="…"}` change tab together, in the client script.
 */
export function codeTabsBlocks(
    directive: Pick<ContainerDirective, 'children' | 'attributes'>,
    nextId: () => string,
): Block[] | null {
    const leading: Block[] = []
    const tabs: { code: Code; after: Block[] }[] = []

    for (const child of directive.children) {
        if (child.type === 'code') {
            tabs.push({ code: child, after: [] })
        } else if (!isDirectiveLabel(child)) {
            const current = tabs.at(-1)?.after ?? leading
            current.push(child)
        }
    }

    const sync = directive.attributes?.sync?.trim() || null
    return tabs.length > 0 ? [...leading, codeTabsNode(nextId(), tabs, sync)] : null
}

/**
 * One `:::code-tabs` group: the list of tabs, then a panel for each, around its
 * code block and what follows it.
 */
function codeTabsNode(group: string, tabs: readonly { code: Code; after: Block[] }[], sync: string | null): Blockquote {
    const tabId = (i: number) => {
        return `${group}-tab-${i}`
    }
    const panelId = (i: number) => {
        return `${group}-panel-${i}`
    }

    const buttons = tabs.map(({ code }, i): Emphasis => {
        const selected = i === 0
        const properties = {
            type: 'button',
            className: [CLASS.codeTabButton],
            id: tabId(i),
            dataTabIndex: String(i),
            role: 'tab',
            ariaSelected: String(selected),
            ariaControls: panelId(i),
            // Roving tabindex: only the selected tab is in the tab order.
            tabIndex: selected ? 0 : -1,
        }
        return {
            type: 'emphasis',
            data: asHast(properties, 'button'),
            children: [{ type: 'text', value: codeTabLabel(code, i) }],
        }
    })
    const list: Paragraph = {
        type: 'paragraph',
        data: asHast({ className: [CLASS.codeTabButtons], role: 'tablist' }, 'div'),
        children: buttons,
    }

    const panels = tabs.map(({ code, after }, i) => {
        const properties = {
            className: [CLASS.codeTabPanel],
            ...(i === 0 ? { dataActive: '' } : {}),
            id: panelId(i),
            dataTabIndex: String(i),
            role: 'tabpanel',
            ariaLabelledBy: tabId(i),
            // Focusable so wide samples can be scrolled by keyboard.
            tabIndex: 0,
        }
        return box('div', properties, [{ ...code, meta: splitCodeTabMeta(code.meta).annotations }, ...after])
    })

    const properties = { className: [CLASS.codeTabs], id: group, ...(sync ? { dataSync: sync } : {}) }
    return box('div', properties, [list, ...panels])
}

/** Plain text of a `[label]`: an image counts for its alt text, an MDX expression for nothing. */
function textOf(node: Paragraph | Paragraph['children'][number]): string {
    if ('value' in node) {
        return isExpression(node) ? '' : node.value
    }
    if ('alt' in node) {
        return node.alt ?? ''
    }
    // `10:30` parses as the directive `:30`.
    if (node.type === 'textDirective' && node.children.length === 0) {
        return `:${node.name}`
    }
    return 'children' in node ? node.children.map(textOf).join('') : ''
}

/** The landmark a `:::toc` becomes, or null when it holds nothing. It is named
 *  after its `[label]` or `fallback`. The title is a <p>: out of getHeadings(). */
export function tocBlock(directive: Pick<ContainerDirective, 'children'>, fallback: string): Blockquote | null {
    const [first, ...others] = directive.children
    const label = isDirectiveLabel(first) ? first : null
    const children = label ? others : directive.children
    if (children.length === 0) {
        return null
    }

    const title = label ? textOf(label).trim() : ''
    const heading: Paragraph = {
        type: 'paragraph',
        data: asHast({ className: [CLASS.tocTitle] }),
        children: [{ type: 'text', value: title }],
    }
    return box('nav', { className: [CLASS.toc], ariaLabel: title || fallback }, [
        ...(title ? [heading] : []),
        ...children,
    ])
}

/** An MDX expression: only the page knows its text. */
function isExpression(node: { type: string }): boolean {
    return node.type === 'mdxTextExpression'
}

export function hasExpression(node: ElementContent): boolean {
    return isExpression(node) || ('children' in node && node.children.some(hasExpression))
}

/** Anchor appended to a heading. It holds no text: Astro reads a heading's
 *  after the plugins run. */
export function headingLinkElement(id: string, text: string, label: string): Element {
    const paths: Element[] = HEADING_LINK_ICON.paths.map((d) => {
        return { type: 'element', tagName: 'path', properties: { d }, children: [] }
    })
    const icon: Element = {
        type: 'element',
        tagName: 'svg',
        properties: { ...HEADING_LINK_ICON.attributes },
        children: paths,
    }

    return {
        type: 'element',
        tagName: 'a',
        properties: {
            className: [CLASS.headingLink],
            href: `#${id}`,
            ariaLabel: labelled(label, text),
        },
        children: [icon],
    }
}

/** GitHub's icons for the alerts, by type. */
const ALERT_ICON_PATHS: Record<string, string> = {
    note: 'M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z',
    tip: 'M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z',
    important:
        'M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
    warning:
        'M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
    caution:
        'M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z',
}
