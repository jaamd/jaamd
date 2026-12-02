#!/usr/bin/env node
import { newPage, parseArgs, writePage } from './new-page.mjs'

const parsed = parseArgs(process.argv.slice(2))
if (parsed.error) {
    console.error(parsed.error)
    process.exit(1)
}

try {
    console.log(writePage(newPage(parsed, process.cwd()), process.cwd()))
} catch (error) {
    console.error(`jaad: ${error.message}`)
    process.exit(1)
}
