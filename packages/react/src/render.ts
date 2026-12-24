import rehypeStringify from 'rehype-stringify'
import { pipeline, type RenderOptions } from './pipeline.ts'

/** Markdown source as HTML, for the `html` of `<MarkdownContent>`. */
export function renderMarkdown(source: string, options: RenderOptions = {}): string {
    return String(pipeline(options).use(rehypeStringify).processSync(source))
}
