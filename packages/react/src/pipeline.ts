import type { Root } from 'hast'
import type { Root as MdastRoot } from 'mdast'
import type { PluggableList, Processor } from 'unified'
import { remarkDirectiveFallback } from '@jaamd/core/unified'
import { gfmFromMarkdown } from 'mdast-util-gfm'
import { gfm } from 'micromark-extension-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { rehypeSafeAddresses } from './addresses.ts'
import { rehypeHighlight, type Highlighter, type ShikiTheme } from './highlight.ts'
import { rehypeHtmlAsText } from './html.ts'
import { unifiedPlugins, type PluginOptions } from './plugins.ts'

export interface RenderOptions extends PluginOptions {
    /** A Shiki highlighter, which colours the code. Without one it has no colours. */
    highlighter?: Highlighter | undefined
    /** The theme of the code, or one for each mode: by default, the first the highlighter loaded. */
    theme?: ShikiTheme | undefined
    /** remark plugins of your own. They run after JAAMD's. */
    remarkPlugins?: PluggableList | undefined
    /** rehype plugins of your own. They run before JAAMD's. */
    rehypePlugins?: PluggableList | undefined
}

/** GFM for reading. remark-gfm would add the code that writes Markdown, never used here. */
function remarkGfmSyntax(this: Processor): void {
    const data = this.data()
    data.micromarkExtensions = [...(data.micromarkExtensions ?? []), gfm()]
    data.fromMarkdownExtensions = [...(data.fromMarkdownExtensions ?? []), gfmFromMarkdown()]
}

const isDirectiveFallback = (plugin: PluggableList[number]) => {
    return plugin === remarkDirectiveFallback
}

/** From Markdown to the elements of the page. The addresses are checked before
 *  the project's rehype plugins: what those write is the project's own. */
export function pipeline(options: RenderOptions): Processor<MdastRoot, MdastRoot, Root, undefined, undefined> {
    const { highlighter, theme, remarkPlugins = [], rehypePlugins = [], ...pluginOptions } = options
    const jaamd = unifiedPlugins(pluginOptions)

    const beforeFallback = jaamd.remarkPlugins.filter((plugin) => {
        return !isDirectiveFallback(plugin)
    })
    const fallback = jaamd.remarkPlugins.filter(isDirectiveFallback)
    const highlight: PluggableList = highlighter ? [[rehypeHighlight, { highlighter, theme }]] : []

    return unified()
        .use(remarkParse)
        .use(remarkGfmSyntax)
        .use([...beforeFallback, ...remarkPlugins, ...fallback])
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeSafeAddresses)
        .use([...rehypePlugins, ...jaamd.rehypePlugins, ...highlight])
        .use(rehypeHtmlAsText)
}
