import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { isHidden } from '@jaamd/site/disk.mjs'
import { readFrontmatter } from '@jaamd/site/frontmatter.ts'
import { splitLocale } from '@jaamd/site/locales.ts'
import { isBuiltPath, postSlug, type PostFile } from './posts.ts'

/** Every post below `dir`, read from disk: the content collection is not
 *  available while the integration sets up. `root` makes the paths relative;
 *  `locales`, the codes of a localised blog's language directories. */
export function readPostFiles(dir: string, root: string, locales: string[] = []): PostFile[] {
    const files: PostFile[] = []

    const visit = (current: string) => {
        const entries = readdirSync(current, { withFileTypes: true }).toSorted((a, b) => {
            return a.name.localeCompare(b.name)
        })
        for (const entry of entries) {
            if (isHidden(entry.name)) {
                continue
            }

            const file = join(current, entry.name)
            if (entry.isDirectory()) {
                visit(file)
                continue
            }
            if (!entry.isFile() || !entry.name.endsWith('.md')) {
                continue
            }

            const relativePath = relative(dir, file).split(sep).join('/')
            if (!isBuiltPath(relativePath, locales)) {
                continue
            }

            // Each language's own `index.md` introduces its index, as the blog's does.
            const { locale, path } = splitLocale(relativePath, locales)
            const slug = postSlug(path)
            if (slug === null) {
                continue
            }

            files.push({ file: relative(root, file), locale, slug, data: readFrontmatter(readFileSync(file, 'utf8')) })
        }
    }
    visit(dir)

    return files
}
