/** An h2 or h3 of a page, as the table of contents lists it. */
export interface PageHeading {
    depth: 2 | 3
    slug: string
    text: string
}

/** What Astro's renderer leaves on a Markdown entry. */
export interface RenderedMarkdown {
    html: string
    metadata?: {
        headings?: { depth: number; slug: string; text: string }[]
        /** The local images the Markdown writes, by their path. */
        localImagePaths?: string[]
    }
}

/** A tag after its name, up to the `>` that ends it: quoted values can hold one too. */
const ATTRIBUTES = `(?:"[^"]*"|'[^']*'|[^"'>])*`

/** Elements whose text is not prose: code, controls, icons, and in-page navigation. */
const DROPPED = new RegExp(
    `<(pre|button|svg|nav|script|style|template)\\b${ATTRIBUTES}>[\\s\\S]*?</\\1>|<!--[\\s\\S]*?-->`,
    'gi',
)

const BLOCK = new RegExp(
    '</?(address|article|aside|blockquote|br|dd|details|div|dl|dt|figcaption|figure|footer|h[1-6]|header|hr|li|ol|p|' +
        `section|summary|table|tbody|td|tfoot|th|thead|tr|ul)\\b${ATTRIBUTES}>`,
    'gi',
)

const ANY_TAG = new RegExp(`<${ATTRIBUTES}>`, 'g')

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

const LAST_CODE_POINT = 0x10ffff

export function decodeEntities(text: string): string {
    return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
        if (name[0] !== '#') {
            return NAMED[name.toLowerCase()] ?? entity
        }
        // `#x1F600` is read as `0x1F600`, `#128512` as it is.
        const code = Number(name.slice(1).replace(/^x/i, '0x'))
        return code <= LAST_CODE_POINT ? String.fromCodePoint(code) : entity
    })
}

/** Characters of code kept per stretch of a page: enough for the names a
 *  reader searches for, without letting long listings swell the index. */
const CODE_LIMIT = 2000

const PRE = new RegExp(`<pre\\b${ATTRIBUTES}>([\\s\\S]*?)</pre>`, 'gi')

/** The text of the code blocks of an HTML fragment, cut at `CODE_LIMIT`. */
function codeText(html: string): string {
    const blocks = [...html.matchAll(PRE)].map((match) => {
        // Line breaks are kept: they separate the tokens of a listing.
        return decodeEntities((match[1] ?? '').replace(ANY_TAG, ''))
    })
    return blocks
        .join('\n')
        .replace(/[ \t]+/g, ' ')
        .trim()
        .slice(0, CODE_LIMIT)
}

const WORDS_PER_MINUTE = 200

/** Scripts that write no spaces between words. */
const UNSPACED =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u

const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' })

/** The words in a stretch of text without spaces. */
function wordsIn(stretch: string): number {
    if (UNSPACED.test(stretch)) {
        const segments = [...segmenter.segment(stretch)]
        return segments.filter((segment) => {
            return segment.isWordLike
        }).length
    }
    return /[\p{L}\p{N}]/u.test(stretch) ? 1 : 0
}

/** Minutes to read `text`, at least one. */
export function readingMinutes(text: string): number {
    const words = text.split(/\s+/).reduce((total, stretch) => {
        return total + wordsIn(stretch)
    }, 0)
    return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

/** Minutes to read a rendered page, from its text. */
export function pageReadingMinutes(rendered: RenderedMarkdown | undefined): number {
    return readingMinutes(htmlText(rendered?.html ?? ''))
}

/** The readable text of an HTML fragment, on one line. */
export function htmlText(html: string): string {
    const text = html.replace(DROPPED, ' ').replace(BLOCK, ' ').replace(ANY_TAG, '')
    return decodeEntities(text).replace(/\s+/g, ' ').trim()
}

const VOID = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'source',
    'track',
    'wbr',
])

const TAG = new RegExp(`<(/?)([a-zA-Z][\\w-]*)(${ATTRIBUTES})>`, 'g')

interface HeadingTag {
    depth: number
    id: string
    /** Inside an element with `data-toc-ignore`, or carrying it. */
    ignored: boolean
    /** Where the opening tag starts, and where the closing one ends. */
    start: number
    end: number
}

/** Every heading of the page, and whether a `data-toc-ignore` element holds it.
 *  Read from the HTML: an element written as raw HTML wraps what follows it
 *  only there, not in the syntax tree. */
function headingTags(html: string): HeadingTag[] {
    const headings: HeadingTag[] = []
    let ignored: { tag: string; depth: number } | null = null
    let open: HeadingTag | null = null

    for (const match of html.matchAll(TAG)) {
        const [whole, closing, name = '', attrs = ''] = match
        const tag = name.toLowerCase()
        const selfClosing = VOID.has(tag) || attrs.trimEnd().endsWith('/')

        if (ignored && tag === ignored.tag && !selfClosing) {
            ignored.depth += closing ? -1 : 1
            if (ignored.depth === 0) {
                ignored = null
            }
        } else if (!ignored && !closing && !selfClosing && /\sdata-toc-ignore\b/i.test(attrs)) {
            ignored = { tag, depth: 1 }
        }

        const level = /^h([1-6])$/.exec(tag)?.[1]
        if (level === undefined) {
            continue
        }
        if (!closing) {
            open = {
                depth: Number(level),
                id: /\sid="([^"]*)"/.exec(attrs)?.[1] ?? '',
                ignored: ignored !== null || /\sdata-toc-ignore\b/i.test(attrs),
                start: match.index,
                end: match.index + whole.length,
            }
        } else if (open) {
            open.end = match.index + whole.length
            headings.push(open)
            open = null
        }
    }

    return headings
}

/** The first h1, as the renderer read it. */
export function renderedTitle(rendered: RenderedMarkdown | undefined): string | null {
    return (
        rendered?.metadata?.headings?.find((heading) => {
            return heading.depth === 1
        })?.text ?? null
    )
}

const isOutline = (heading: HeadingTag) => {
    return !heading.ignored && (heading.depth === 2 || heading.depth === 3)
}

function headingOf(tag: HeadingTag, rendered: RenderedMarkdown): PageHeading {
    const known = rendered.metadata?.headings?.find((heading) => {
        return heading.slug === tag.id
    })
    return {
        depth: tag.depth as 2 | 3,
        slug: tag.id,
        text: known?.text ?? htmlText(rendered.html.slice(tag.start, tag.end)),
    }
}

/** The h2 and h3 of the page outside `data-toc-ignore`: its table of contents. */
export function pageHeadings(rendered: RenderedMarkdown | undefined): PageHeading[] {
    if (!rendered) {
        return []
    }
    return headingTags(rendered.html)
        .filter(isOutline)
        .map((tag) => {
            return headingOf(tag, rendered)
        })
}

/** A stretch of a page: the text under one h2 or h3, or before the first. */
export interface PageChunk {
    heading: PageHeading | null
    text: string
    /** The text of its code blocks, empty when it has none. */
    code: string
}

/** The page cut at the headings of its table of contents. The h1 is left out;
 *  any other heading stays in the text of the stretch it sits in. */
export function pageChunks(rendered: RenderedMarkdown | undefined): PageChunk[] {
    if (!rendered) {
        return [{ heading: null, text: '', code: '' }]
    }
    const { html } = rendered
    const tags = headingTags(html)
    const titles = tags.filter((tag) => {
        return tag.depth === 1
    })
    const cuts = tags.filter(isOutline)

    /** The text from `from` to `to`, without the h1. */
    const between = (from: number, to: number) => {
        let text = ''
        let at = from
        for (const title of titles) {
            if (title.end <= from || title.start >= to) {
                continue
            }
            text += html.slice(at, title.start) + ' '
            at = title.end
        }
        return htmlText(text + html.slice(at, to))
    }

    const stretch = (heading: PageHeading | null, from: number, to: number): PageChunk => {
        return { heading, text: between(from, to), code: codeText(html.slice(from, to)) }
    }

    return [
        stretch(null, 0, cuts[0]?.start ?? html.length),
        ...cuts.map((tag, at) => {
            return stretch(headingOf(tag, rendered), tag.end, cuts[at + 1]?.start ?? html.length)
        }),
    ]
}

const PARAGRAPH = new RegExp(`<p\\b(${ATTRIBUTES})>([\\s\\S]*?)</p>`, 'gi')

/** As much of a description as search results show. */
const DESCRIPTION_LENGTH = 155

/** `text` cut to `length`, at a word. */
function truncate(text: string, length: number): string {
    if (text.length <= length) {
        return text
    }
    const cut = text.slice(0, length)
    const lastSpace = cut.lastIndexOf(' ')
    return `${lastSpace > 0 ? cut.slice(0, lastSpace) : cut}…`
}

/** The first paragraph that is not the title, for `<meta name="description">`. */
export function pageDescription(rendered: RenderedMarkdown | undefined, title: string): string | null {
    if (!rendered) {
        return null
    }

    const prose = rendered.html.replace(DROPPED, ' ')
    for (const [, attrs = '', inner = ''] of prose.matchAll(PARAGRAPH)) {
        if (attrs.includes('markdown-alert-title')) {
            continue
        }

        const text = htmlText(inner)
        if (text && text.toLowerCase() !== title.trim().toLowerCase()) {
            return truncate(text, DESCRIPTION_LENGTH)
        }
    }
    return null
}
