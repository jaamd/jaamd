import type { z } from 'astro/zod'

/** The keys of `options` that `schema` does not have. zod would strip a
 *  misspelt option in silence, so they stop the config; `at` is the option they
 *  sit in, such as `docs`. */
function assertKnownOptions(schema: z.ZodObject, options: object, at?: string): void {
    const available = Object.keys(schema.shape)
    const unknown = Object.keys(options).filter((key) => {
        return !available.includes(key)
    })
    if (unknown.length === 0) {
        return
    }

    const qualified = (key: string) => {
        return at ? `${at}.${key}` : key
    }
    const named = unknown.map((key) => {
        const close = available.find((option) => {
            return option.toLowerCase() === key.toLowerCase()
        })
        return close ? `${qualified(key)} (did you mean ${qualified(close)}?)` : qualified(key)
    })

    throw new Error(
        `jaamd: unknown option${unknown.length > 1 ? 's' : ''} ${named.join(', ')}\n` +
            `  available${at ? ` in ${at}` : ''}: ${available.join(', ')}`,
    )
}

/** The options of `site()`, checked against `schema`; `parts` are the options
 *  that hold options of their own. The messages are read in a terminal, not parsed. */
export function parseOptions<Schema extends z.ZodObject>(
    schema: Schema,
    options: object,
    parts: Record<string, z.ZodObject>,
): z.output<Schema> {
    assertKnownOptions(schema, options)
    for (const [key, part] of Object.entries(parts)) {
        const value = (options as Record<string, unknown>)[key]
        if (typeof value === 'object' && value !== null) {
            assertKnownOptions(part, value, key)
        }
    }

    const parsed = schema.safeParse(options)
    if (parsed.success) {
        return parsed.data
    }

    const issues = parsed.error.issues.map((issue) => {
        return `  ${issue.path.join('.') || 'config'}: ${issue.message}`
    })
    throw new Error(`jaamd: invalid configuration\n${issues.join('\n')}`)
}
