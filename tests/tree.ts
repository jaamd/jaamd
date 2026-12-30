import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after } from 'node:test'

const directories: string[] = []

after(() => {
    for (const directory of directories) {
        rmSync(directory, { recursive: true, force: true })
    }
})

/** A new directory in `parent` with `files`, their contents by path. Removed after the last test. */
export function temporaryTree(files: Record<string, string> = {}, parent = tmpdir()): string {
    const root = mkdtempSync(join(parent, '.project-'))
    directories.push(root)

    for (const [path, content] of Object.entries(files)) {
        const file = join(root, path)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, content)
    }
    return root
}
