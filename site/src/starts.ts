import type { ImageMetadata } from 'astro'
import jaabIndex from './assets/landing/jaab-index-catppuccin.png'
import jaabPost from './assets/landing/jaab-post-catppuccin-dark.png'
import jaadDocs from './assets/landing/jaad-docs-gruvbox.png'
import {
    type CommandLine,
    type PackageManager,
    astroAddCommand,
    createCommand,
    forEachPackageManager,
} from './commands.ts'

interface Shot {
    src: ImageMetadata
    alt: string
}

/** One thing to build: a tab of the landing's "What will you make with it?". */
export interface Start {
    id: string
    label: string
    /** The project's name; a package name (`@jaamd/…`) shows in monospace. */
    name: string
    what: string
    link: {
        label: string
        href: string
    }
    commands?: Record<PackageManager, CommandLine>
    /** One picture, or two shown overlapping. */
    shots?: Shot[]
    snippet?: string
    soon?: boolean
}

const JAAD_DOCS: Shot = { src: jaadDocs, alt: 'A JAAD documentation page in the Gruvbox theme' }

/** How a site that already has Astro wraps its markdown. */
const ASTRO_SNIPPET = `---
import MarkdownContent from '@jaamd/astro/components'
---

<MarkdownContent>
    <slot />
</MarkdownContent>`

const DOCUMENTATION = 'Documentation'

/** The directories match each template's default in `@jaamd/create`. */
export const STARTS: Start[] = [
    {
        id: 'docs',
        label: 'Docs',
        name: 'JAAD',
        what: 'A documentation site from a folder of markdown, with search and languages.',
        link: { label: DOCUMENTATION, href: 'https://docs.jaamd.org/jaad' },
        commands: forEachPackageManager((pm) => {
            return createCommand(pm, 'docs', 'my-docs')
        }),
        shots: [JAAD_DOCS],
    },
    {
        id: 'blog',
        label: 'Blog',
        name: 'JAAB',
        what: 'A blog from a folder of markdown, on the same base as JAAD. Each post is a file with a date.',
        link: { label: DOCUMENTATION, href: 'https://docs.jaamd.org/jaab' },
        commands: forEachPackageManager((pm) => {
            return createCommand(pm, 'blog', 'my-blog')
        }),
        shots: [{ src: jaabIndex, alt: 'The index of a JAAB blog in the Catppuccin theme' }],
    },
    {
        id: 'docs-blog',
        label: 'Docs + blog',
        name: 'JAAD + JAAB',
        what: 'Docs at the root and a blog at /blog, with one header, one footer and one theme.',
        link: { label: DOCUMENTATION, href: 'https://docs.jaamd.org/jaab' },
        commands: forEachPackageManager((pm) => {
            return createCommand(pm, 'docs-blog', 'my-site')
        }),
        shots: [JAAD_DOCS, { src: jaabPost, alt: 'A JAAB post in Catppuccin Mocha' }],
    },
    {
        id: 'astro',
        label: 'My Astro site',
        name: '@jaamd/astro',
        what: 'JAAMD as an Astro integration, with a component to wrap the markdown of the site you already have.',
        link: { label: DOCUMENTATION, href: 'https://docs.jaamd.org/jaamd' },
        commands: forEachPackageManager(astroAddCommand),
        snippet: ASTRO_SNIPPET,
    },
    {
        id: 'react',
        label: 'React',
        name: '@jaamd/react',
        soon: true,
        what: 'The same markdown, in a React component. It is not released yet.',
        link: { label: 'Follow it on GitHub', href: 'https://github.com/jaamd/jaamd' },
        snippet: '<MarkdownContent>{markdown}</MarkdownContent>',
    },
]
