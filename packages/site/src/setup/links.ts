import type { SiteResolvedConfig } from '../config.ts'
import type { BlogResolvedConfig } from '../content/blog/config.ts'
import type { DocsResolvedConfig } from '../content/docs/config.ts'
import type { LinkRoot } from '../content/link-plugins.ts'
import { resolve } from 'node:path'
import { postSlug } from '../content/blog/model/posts.ts'
import { namedSlug, slugPath } from '../content/docs/model/ids.ts'
import { splitLocale } from '../content/locales.ts'
import { pageHref, partUrls } from '../content/urls.ts'

function docsRoots(docs: DocsResolvedConfig, projectRoot: string, deploymentBase: string): LinkRoot[] {
    return docs.roots.map(({ dir, section }) => {
        return {
            dir: resolve(projectRoot, dir),
            hrefOf(path) {
                const placed = splitLocale(slugPath(path), docs)
                if (!placed) {
                    return null
                }
                const slug = namedSlug(placed.path, section?.key)
                return pageHref(slug, partUrls(docs, deploymentBase, placed.locale))
            },
        }
    })
}

function blogRoot(blog: BlogResolvedConfig, projectRoot: string, deploymentBase: string): LinkRoot {
    return {
        dir: resolve(projectRoot, blog.dir),
        hrefOf(path) {
            const placed = splitLocale(path, blog)
            if (!placed) {
                return null
            }
            // The blog's own `index.md` is its index.
            const slug = postSlug(placed.path) ?? ''
            return pageHref(slug, partUrls(blog, deploymentBase, placed.locale))
        },
    }
}

/** The directories of the docs and of the blog, with the page of each of their
 *  files: a link between two files leads from page to page. */
export function linkRoots({ docs, blog }: SiteResolvedConfig, projectRoot: string, deploymentBase: string): LinkRoot[] {
    const roots: LinkRoot[] = []
    if (docs) {
        roots.push(...docsRoots(docs, projectRoot, deploymentBase))
    }
    if (blog) {
        roots.push(blogRoot(blog, projectRoot, deploymentBase))
    }
    return roots
}
