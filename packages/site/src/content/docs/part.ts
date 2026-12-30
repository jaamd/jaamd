import type { ContentPage } from '../pages.ts'
import type { Part } from '../parts.ts'
import type { DocsPage } from './model/pages.ts'
import { slugToTitle } from './model/ids.ts'
import { getAllPages, getPages } from './pages.ts'
import { DOCS, SECTIONS } from './runtime.ts'

const heading = (level: number, text: string): string => {
    return `${'#'.repeat(level)} ${text}`
}

/** The pages outside every chapter, then each chapter under its heading. */
function chapterBlocks(pages: DocsPage[], level: number, line: (page: ContentPage) => string): string[] {
    const byChapter = Map.groupBy(pages, (page) => {
        return page.chapter
    })

    const blocks: string[] = []
    const outside = byChapter.get(undefined)
    if (outside) {
        blocks.push(outside.map(line).join('\n'))
    }
    for (const [chapter, own] of byChapter) {
        if (chapter !== undefined) {
            blocks.push(heading(level, slugToTitle(chapter)), own.map(line).join('\n'))
        }
    }
    return blocks
}

/** The docs, as the files for language models list them. */
export const docsPart: Part = {
    label: 'Docs',
    config: DOCS,
    getAllPages,
    getPages,

    /** The pages outside every section, then each section under its heading. */
    outline(pages, level, line) {
        const bySection = Map.groupBy(pages as DocsPage[], (page) => {
            return page.section
        })

        const blocks = chapterBlocks(bySection.get(undefined) ?? [], level, line)
        for (const { key, label } of SECTIONS) {
            const own = bySection.get(key)
            if (own) {
                blocks.push(heading(level, label), ...chapterBlocks(own, level + 1, line))
            }
        }
        return blocks
    },
}
