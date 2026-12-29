import type { Locale } from './content/locales.ts'
import type { SiteFeed } from './content/meta.ts'
import type { ProjectFacts, ProjectPaths } from './content/paths.ts'
import type { SiteStylesheets } from './virtual.ts'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'astro/zod'
import { assertDefaultAuthor, authorShape } from './content/authors.ts'
import { blogConfigSchema, resolveBlogConfig, type BlogResolvedConfig } from './content/blog/config.ts'
import { blogFeeds } from './content/blog/urls.ts'
import { docsConfigSchema, resolveDocsConfig, type DocsResolvedConfig } from './content/docs/config.ts'
import { inferDescription } from './content/infer.ts'
import { defaultLocaleOf, isLocale } from './content/locales.ts'
import { linkHref, publicUrl } from './content/schema.ts'
import { UI_KEYS } from './content/ui.ts'
import { parseOptions } from './options.ts'
import { PRESET_NAMES, isPreset, presetOf } from './shell/themes.ts'

/** A BCP 47 tag `Intl` accepts: "en_US" is not one, and would throw when a date is formatted. */
function isLanguageTag(tag: string): boolean {
    try {
        Intl.getCanonicalLocales(tag)
        return true
    } catch {
        return false
    }
}

/** The options of `site()`: the site around the pages, then what it publishes. */
const siteConfigSchema = z.object({
    title: z.string(),
    description: z.string().optional(),
    lang: z
        .string()
        .refine(isLanguageTag, { message: 'lang must be a language tag, such as "en" or "pt-BR"' })
        .default('en'),
    logo: publicUrl('logo', '/logo.svg').optional(),
    /** Where the site name in the header leads: the site root, or another site. */
    homeLink: linkHref('homeLink').default('/'),

    social: z
        .record(
            z.string(),
            z.union([
                linkHref('a social link'),
                z.strictObject({
                    href: linkHref('a social link'),
                    label: z.string().optional(),
                    svg: z.string().optional(),
                }),
            ]),
        )
        .default({}),
    nav: z.array(z.strictObject({ label: z.string(), href: linkHref('a nav link') })).default([]),
    /** The people who write the site, by the key a page names them with. */
    authors: z.record(z.string(), authorShape).default({}),
    footer: z
        .union([z.string(), z.literal(false)], {
            error:
                'footer is one line of text, or false to remove it. ' +
                'Write a message and a copyright as a single string, ' +
                'e.g. "MIT Licensed · © 2026 Me · :credit".',
        })
        .optional(),

    head: z
        .array(
            z.strictObject({
                tag: z.string(),
                attrs: z.record(z.string(), z.union([z.string(), z.boolean()])).optional(),
                content: z.string().optional(),
            }),
        )
        .default([]),
    ogImage: z.union([publicUrl('ogImage', '/og-image.png'), z.literal(false)]).optional(),
    /** A module, from the project's root, whose default export draws each page's social card. */
    ogImageRenderer: z.string().min(1).optional(),

    theme: z
        .union([
            z.string().refine(isPreset, {
                message: `unknown theme; available: ${PRESET_NAMES.join(', ')}`,
            }),
            z.strictObject({ light: z.string(), dark: z.string() }),
        ])
        .default('default'),

    appearance: z
        .enum(['auto', 'light', 'dark'], {
            error: 'unknown appearance; available: auto, light, dark',
        })
        .default('auto'),

    /** Per-locale overrides for the bundled interface strings. */
    ui: z
        .record(
            z.string().refine(isLocale, { message: 'not a locale code' }),
            z.partialRecord(z.enum(UI_KEYS), z.string()),
        )
        .default({}),

    /** The documentation; left out, the site has none. */
    docs: docsConfigSchema.optional(),
    /** The blog; left out, the site has none. */
    blog: blogConfigSchema.optional(),
})

export type SiteConfig = z.output<typeof siteConfigSchema>

/** The options as written, before defaults. */
export type SiteUserConfig = z.input<typeof siteConfigSchema>

/** The options, checked: an unknown or invalid one stops the config from loading. */
export function parseConfig(options: SiteUserConfig): SiteConfig {
    const config = parseOptions(siteConfigSchema, options, { docs: docsConfigSchema, blog: blogConfigSchema })
    if (!config.docs && !config.blog) {
        throw new Error('jaamd: site() publishes nothing yet. Add docs: {}, blog: {}, or both.')
    }

    assertDefaultAuthor('docs', config.docs?.author, config.authors)
    assertDefaultAuthor('blog', config.blog?.author, config.authors)
    return config
}

/** A name the footer credits. */
export interface SiteCredit {
    name: string
    href: string
}

/** What `virtual:jaamd/site` serves: the options, plus what the project could
 *  tell. Inferred fields are null when unavailable. */
export interface SiteResolvedConfig extends Omit<SiteConfig, 'docs' | 'blog'> {
    repoUrl: string | null
    favicon: string | null
    /** Explicit, inferred from public/, or false when no valid image exists. */
    ogImage: string | false
    /** Every language of the docs and of the blog. Empty when neither is localised. */
    locales: Locale[]
    /** `lang` when the site is not localised. */
    defaultLocale: string
    /** CSS variables of the fonts in Astro's `fonts`, past the shell's own. */
    fonts: string[]
    feeds: SiteFeed[]
    credits: SiteCredit[]
    /** Null on a site without docs. */
    docs: DocsResolvedConfig | null
    /** Null on a site without a blog. */
    blog: BlogResolvedConfig | null
}

const DOCS_CREDIT: SiteCredit = { name: 'JAAD', href: 'https://docs.jaamd.org/site' }
const BLOG_CREDIT: SiteCredit = { name: 'JAAB', href: 'https://docs.jaamd.org/site' }

const FAVICONS = ['favicon.svg', 'favicon.ico', 'favicon.png']
const OG_IMAGES = ['og-image.png', 'og-image.jpg', 'og-image.jpeg', 'og-image.webp']

function findPublicAsset(publicDir: string, candidates: string[]): string | null {
    for (const name of candidates) {
        if (existsSync(join(publicDir, name))) {
            return `/${name}`
        }
    }
    return null
}

/** What jaamd gets for code blocks: a preset's Shiki theme, or the pair given. */
export function shikiTheme(config: Pick<SiteConfig, 'theme'>): string | { light: string; dark: string } {
    return typeof config.theme === 'string' ? presetOf(config.theme).shiki : config.theme
}

/** The languages of the docs, then the blog's others. */
function siteLocales(docs: DocsResolvedConfig | null, blog: BlogResolvedConfig | null): Locale[] {
    const byCode = new Map<string, Locale>()
    for (const locale of [...(docs?.locales ?? []), ...(blog?.locales ?? [])]) {
        if (!byCode.has(locale.code)) {
            byCode.set(locale.code, locale)
        }
    }
    return [...byCode.values()]
}

/** The config with what the project tells: repository, languages and public
 *  assets. `fonts` are the project's, by CSS variable. */
export function resolveConfig(
    config: SiteConfig,
    paths: ProjectPaths,
    project: ProjectFacts,
    fonts: string[] = [],
): SiteResolvedConfig {
    const docs = config.docs ? resolveDocsConfig(config.docs, config.lang, project) : null
    const blog = config.blog ? resolveBlogConfig(config.blog, config.lang, project) : null
    const locales = siteLocales(docs, blog)

    return {
        ...config,
        description: config.description ?? inferDescription(paths.root) ?? undefined,
        repoUrl: project.repo?.url ?? null,
        favicon: findPublicAsset(paths.publicDir, FAVICONS),
        ogImage: config.ogImage ?? findPublicAsset(paths.publicDir, OG_IMAGES) ?? false,
        locales,
        defaultLocale: defaultLocaleOf(locales, config.lang),
        fonts,
        feeds: blog?.feed ? blogFeeds(blog, config.title) : [],
        credits: [...(docs ? [DOCS_CREDIT] : []), ...(blog ? [BLOG_CREDIT] : [])],
        docs,
        blog,
    }
}

const requireFrom = createRequire(import.meta.url)

const styleInPackage = (name: string) => {
    return fileURLToPath(new URL(`./shell/styles/${name}`, import.meta.url))
}

/** The project's own stylesheet: `jaamd.css` in its source directory. */
function projectStylesheet(paths: ProjectPaths): string | null {
    const stylesheet = join(paths.srcDir, 'jaamd.css')
    return existsSync(stylesheet) ? stylesheet : null
}

/** Absolute paths, kept off the resolved config, which gets serialised. */
export function resolveStylesheets(config: SiteConfig, paths: ProjectPaths): SiteStylesheets {
    const slug = typeof config.theme === 'string' ? presetOf(config.theme).theme : null

    return {
        user: projectStylesheet(paths),
        // Resolved through JAAMD's export map rather than by path.
        theme: slug ? requireFrom.resolve(`@jaamd/astro/themes/${slug}.css`) : null,
        code: typeof shikiTheme(config) === 'object' ? requireFrom.resolve('@jaamd/astro/shiki-dual.css') : null,
        // A preset supplies the palette, so the colours travel the other way.
        bridge: styleInPackage(slug ? 'jaamd-reverse.css' : 'jaamd-forward.css'),
    }
}

/** The `ogImageRenderer` module, absolute; null when the site draws no cards.
 *  One that names no file stops the build, saying what to create. */
export function resolveOgImageRenderer(
    config: Pick<SiteConfig, 'ogImageRenderer'>,
    paths: ProjectPaths,
): string | null {
    if (!config.ogImageRenderer) {
        return null
    }

    const file = resolve(paths.root, config.ogImageRenderer)
    if (!existsSync(file)) {
        throw new Error(
            `jaamd: ogImageRenderer is "${config.ogImageRenderer}", which does not exist\n` +
                '  Create it, with a default export that draws a page as a PNG, or leave ogImageRenderer out.',
        )
    }
    return file
}
