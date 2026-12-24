import type { AstroConfig } from 'astro'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rehypeHeadingLinks, remarkAlert, remarkToc } from '@jaamd/core/unified'
import { registerPlugins, satteriPlugins, unifiedPlugins } from '../src/processors.ts'

type Processor = AstroConfig['markdown']['processor']

const satteri = (options: object = {}) => {
    return {
        name: 'satteri',
        options: { mdastPlugins: [], hastPlugins: [], features: {}, ...options },
    } as Processor & {
        options: { mdastPlugins: { name?: string }[]; hastPlugins: unknown[]; features: Record<string, unknown> }
    }
}

const unified = (options: object = {}) => {
    return { name: 'unified', options: { remarkPlugins: [], rehypePlugins: [], ...options } } as Processor & {
        options: { remarkPlugins: unknown[]; rehypePlugins: unknown[] }
    }
}

/** The names of registered plugins, nested entries and `[plugin, options]` pairs included. */
const names = (entries: unknown[]): string[] => {
    return entries.flatMap((entry) => {
        if (Array.isArray(entry)) {
            return names(entry)
        }
        if (typeof entry === 'function') {
            return [entry.name]
        }
        if (typeof entry === 'string') {
            return [entry.split('/').pop()!]
        }
        if (entry && typeof entry === 'object' && 'name' in entry) {
            return [String(entry.name)]
        }
        return []
    })
}

test('Sätteri: blocks ahead of the user, the directive fallback last, the hast plugins after the user', () => {
    const user = { name: 'user' }
    const processor = satteri({ mdastPlugins: [user], hastPlugins: [user] })
    const registration = registerPlugins(processor)

    assert.deepEqual(names(processor.options.mdastPlugins), [
        'jaamd-alert',
        'jaamd-code-tabs',
        'jaamd-toc',
        'jaamd-spoiler',
        'user',
        'jaamd-directive-fallback',
    ])
    assert.deepEqual(names(processor.options.hastPlugins).slice(0, 2), ['user', 'jaamd-table-wrapper'])
    assert.equal(names(processor.options.hastPlugins).at(-1), 'jaamd-heading-links')
    assert.equal(processor.options.features.directive, true)
    assert.deepEqual(registration, { added: 7, total: 7 })
})

test('Sätteri: a second run adds nothing', () => {
    const processor = satteri()
    registerPlugins(processor)
    const before = [...processor.options.mdastPlugins]
    assert.deepEqual(registerPlugins(processor), { added: 0, total: 7 })
    assert.deepEqual(processor.options.mdastPlugins, before)
})

test('the directive fallback can be left to another tool, on either processor', () => {
    const onSatteri = satteri()
    const onUnified = unified()
    registerPlugins(onSatteri, { directiveFallback: false })
    registerPlugins(onUnified, { directiveFallback: false })

    assert.equal(names(onSatteri.options.mdastPlugins).at(-1), 'jaamd-spoiler')
    assert.equal(names(onUnified.options.remarkPlugins).at(-1), 'remarkJaamdSpoiler')
    // The blocks still need the syntax.
    assert.equal(onSatteri.options.features.directive, true)
})

test('unified: remark ahead of the user, the directive fallback last, Astro ids right before the links', () => {
    const user = function user() {}
    const processor = unified({ remarkPlugins: [user], rehypePlugins: [user] })
    registerPlugins(processor)

    assert.deepEqual(names(processor.options.remarkPlugins), [
        'remarkJaamdAlert',
        'remarkDirective',
        'remarkJaamdCodeTabs',
        'remarkJaamdToc',
        'remarkJaamdSpoiler',
        'user',
        'remarkJaamdDirectiveFallback',
    ])
    assert.deepEqual(names(processor.options.rehypePlugins), [
        'user',
        'rehypeJaamdTableWrapper',
        'rehype-heading-ids.js',
        'rehypeJaamdHeadingLinks',
    ])
})

test('unified: plugins the user registered are not added again, ids included', () => {
    const processor = unified({ remarkPlugins: [remarkAlert, [remarkToc, {}]], rehypePlugins: [rehypeHeadingLinks] })
    const registration = registerPlugins(processor)

    // Once each: the user's alert and toc are not added again.
    assert.deepEqual(names(processor.options.remarkPlugins), [
        'remarkDirective',
        'remarkJaamdCodeTabs',
        'remarkJaamdSpoiler',
        'remarkJaamdAlert',
        'remarkJaamdToc',
        'remarkJaamdDirectiveFallback',
    ])
    assert.deepEqual(names(processor.options.rehypePlugins), ['rehypeJaamdHeadingLinks', 'rehypeJaamdTableWrapper'])
    assert.deepEqual(registration, { added: 5, total: 9 })
})

test('unified: a third-party plugin with the name of a JAAMD one does not replace it', () => {
    // remark-toc's default export is a function named remarkToc.
    const thirdPartyToc = function remarkToc() {}
    const processor = unified({ remarkPlugins: [thirdPartyToc] })
    registerPlugins(processor)

    const registered = names(processor.options.remarkPlugins)
    assert.ok(registered.includes('remarkJaamdToc'), "JAAMD's :::toc plugin was skipped")
    assert.ok(registered.includes('remarkToc'))
})

test('features turn plugins off on both processors', () => {
    const features = { alerts: false, codeTabs: false, toc: false, spoilers: false, directives: false }

    const s = satteri()
    registerPlugins(s, { features })
    assert.deepEqual(names(s.options.mdastPlugins), [])
    assert.equal(s.options.features.directive, undefined)

    const u = unified()
    registerPlugins(u, { features })
    assert.deepEqual(u.options.remarkPlugins, [])
})

test('another processor is left alone', () => {
    assert.equal(registerPlugins({ name: 'mdx', options: {} } as unknown as Processor), null)
})

test('the plugins for manual setup carry the labels', () => {
    const { rehypePlugins } = unifiedPlugins({ labels: { headingLink: 'Lien' } })
    assert.deepEqual(rehypePlugins.at(-1), [rehypeHeadingLinks, { label: 'Lien' }])
    assert.equal(satteriPlugins().features.directive, true)
})
