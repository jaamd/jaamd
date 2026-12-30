import { existsSync, globSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** A directory of Markdown whose files have pages. */
export interface LinkRoot {
    /** Absolute. */
    dir: string
    /** The href of the page of a file, by its path below `dir`; null when it has none. */
    hrefOf: (path: string) => string | null
}

/** A path with forward slashes, as `hrefOf` takes it. */
function posixPath(path: string): string {
    return path.split(sep).join('/')
}

/** The Markdown file a relative link points at, absolute, and its fragment;
 *  null for a link to anything else: absolute, external, a fragment alone, or
 *  a file that is no Markdown. */
function markdownLinkTarget(href: string, fromFile: string): { file: string; hash: string } | null {
    if (/^([a-z][a-z\d+.-]*:|\/|#)/i.test(href)) {
        return null
    }

    const [path = '', hash = ''] = href.split('#', 2)
    if (!path.endsWith('.md')) {
        return null
    }

    try {
        return { file: resolve(dirname(fromFile), decodeURI(path)), hash }
    } catch {
        // Not a url: a stray `%`.
        return null
    }
}

/** The href of the page a relative link in `fromFile` points at, or null to
 *  leave the link as written: it leads to no Markdown file of `roots`. */
export function resolveLink(href: string, fromFile: string, roots: LinkRoot[]): string | null {
    const target = markdownLinkTarget(href, fromFile)
    if (!target) {
        return null
    }

    const root = roots.find(({ dir }) => {
        return target.file.startsWith(dir + sep)
    })
    if (!root) {
        return null
    }
    if (!existsSync(target.file)) {
        throw new Error(`jaamd: ${fromFile} links to ${href}, which does not exist`)
    }

    const page = root.hrefOf(posixPath(relative(root.dir, target.file)))
    return page && target.hash ? `${page}#${target.hash}` : page
}

interface HastNode {
    type: string
    tagName?: string
    properties?: Record<string, unknown>
    children?: HastNode[]
}

/** The name both plugins have, which finds them again on a later setup run. */
const NAME = 'jaamd-links'

/** rehype: links between Markdown files lead to their pages. */
function rehypeLinks(roots: LinkRoot[]) {
    const plugin = () => {
        return (tree: HastNode, file: { path?: string }) => {
            const from = file.path
            if (!from) {
                return
            }

            const visit = (node: HastNode) => {
                const { properties } = node
                if (node.tagName === 'a' && typeof properties?.href === 'string') {
                    properties.href = resolveLink(properties.href, from, roots) ?? properties.href
                }
                node.children?.forEach(visit)
            }
            visit(tree)
        }
    }
    Object.defineProperty(plugin, 'name', { value: NAME })
    return plugin
}

interface SatteriContext {
    fileURL: URL | undefined
    setProperty(node: HastNode, name: string, value: string): void
}

/** Sätteri: links between Markdown files lead to their pages. */
function satteriLinks(roots: LinkRoot[]) {
    return {
        name: NAME,
        element: {
            filter: ['a'],
            visit(node: HastNode, ctx: SatteriContext) {
                const href = node.properties?.href
                if (typeof href !== 'string' || !ctx.fileURL) {
                    return
                }

                const page = resolveLink(href, fileURLToPath(ctx.fileURL), roots)
                if (page) {
                    ctx.setProperty(node, 'href', page)
                }
            },
        },
    }
}

/** `plugins` without the one of an earlier setup run. */
function others(plugins: unknown[] = []): unknown[] {
    return plugins.filter((plugin) => {
        return (plugin as { name?: string } | null)?.name !== NAME
    })
}

/** The files of a directory, each with the href of its page. */
type Addresses = [path: string, href: string | null][]

function addressesOf({ dir, hrefOf }: LinkRoot): Addresses {
    const paths = globSync('**/*.md', { cwd: dir }).map(posixPath)
    return paths.toSorted().map((path) => {
        return [path, hrefOf(path)]
    })
}

interface MarkdownProcessor {
    name: string
    options: { hastPlugins?: unknown[]; rehypePlugins?: unknown[]; jaamdLinks?: Addresses[] }
}

/** Adds the links to Astro's Markdown processor, Sätteri or unified. Setup runs
 *  again on every dev restart against the same processor: the plugin added
 *  last time is replaced, not stacked. */
export function installLinkPlugin(processor: unknown, roots: LinkRoot[]): void {
    const { name, options } = processor as MarkdownProcessor
    if (name === 'satteri') {
        options.hastPlugins = [...others(options.hastPlugins), satteriLinks(roots)]
    } else if (name === 'unified') {
        options.rehypePlugins = [...others(options.rehypePlugins), rehypeLinks(roots)]
    } else {
        return
    }

    // Astro keeps the HTML of a file until the file or the config changes. Its
    // links depend on the other files too: what they lead to goes in the config.
    options.jaamdLinks = roots.map(addressesOf)
}
