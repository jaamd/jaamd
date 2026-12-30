/** Reading a build output: shared by the tests of every project that builds one. */

import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

/** Every file under `directory`, at any depth, by its path from it. */
export function filesIn(directory) {
    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => {
            return entry.isFile()
        })
        .map((entry) => {
            return relative(directory, join(entry.parentPath, entry.name))
        })
}

/** The build in `dist`. Every path is from there: `guides/setup/index.html`. */
export function openBuild(dist) {
    const files = filesIn(dist)
    const pages = files.filter((file) => {
        return file.endsWith('.html')
    })

    const read = (path) => {
        return readFileSync(join(dist, path), 'utf8')
    }

    const inlineStyles = (page) => {
        return [...read(page).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => {
            return match[1]
        })
    }

    /** The stylesheets a page loads, linked and inline, as one string. */
    const cssOf = (page) => {
        const linked = [...read(page).matchAll(/<link rel="stylesheet" href="[^"]*\/(_astro\/[^"]+\.css)"/g)]
        const sheets = linked.map((match) => {
            return read(match[1])
        })
        return [...sheets, ...inlineStyles(page)].join('\n')
    }

    /** The stylesheets of every page, as one string. */
    const allCss = () => {
        const linked = files.filter((file) => {
            return file.endsWith('.css')
        })
        return [...linked.map(read), ...pages.flatMap(inlineStyles)].join('\n')
    }

    /** Whether a static host answers `path`: with a file, a directory's index, or a page without its `.html`. */
    const isServed = (path) => {
        const candidates = [path, join(path, 'index.html'), `${path}.html`]
        return candidates.some((file) => {
            return files.includes(file)
        })
    }

    /** The root-relative links that lead to no built file, each as "page → href". */
    const brokenLinks = () => {
        const broken = pages.flatMap((page) => {
            const links = [...read(page).matchAll(/<[^>]*\shref="\/((?!\/)[^"#?]*)/g)].map((match) => {
                return decodeURI(match[1])
            })
            return links
                .filter((link) => {
                    return !isServed(link)
                })
                .map((link) => {
                    return `${page} → /${link}`
                })
        })
        return [...new Set(broken)]
    }

    return { files, pages, read, cssOf, allCss, brokenLinks }
}

const PNG_SIGNATURE = '89504e470d0a1a0a'

/** The size of a PNG, read from its header; fails when the file is no PNG. */
export function pngSize(file) {
    const bytes = readFileSync(file)
    if (bytes.subarray(0, 8).toString('hex') !== PNG_SIGNATURE) {
        throw new Error(`${file} is not a PNG`)
    }
    // IHDR, the first chunk, starts with the width and the height.
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}
