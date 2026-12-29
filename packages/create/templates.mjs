/**
 * What each template writes. `layers` are directories of `templates/`, copied
 * in order, a later one winning over an earlier one. The last holds the
 * template's `astro.config.mjs`, with every option of the site.
 */
export const TEMPLATES = {
    docs: {
        label: 'Documentation site',
        hint: 'docs at /',
        dir: 'my-docs',
        adds: 'the docs',
        layers: ['_shared', '_docs', 'docs'],
        samples: ['docs/01-introduction.md'],
    },
    site: {
        label: 'Website with documentation',
        hint: 'landing page at /, docs at /docs',
        dir: 'my-site',
        adds: 'the docs',
        layers: ['_shared', 'site'],
        samples: ['docs/01-introduction.md'],
    },
    blog: {
        label: 'Blog',
        hint: 'posts at /',
        dir: 'my-blog',
        adds: 'the blog',
        layers: ['_shared', '_blog', 'blog'],
        samples: ['blog/hello-world.md'],
        // The blog's index is served at /, where a page of the project stops the build.
        rootConflict: 'serves the blog index at /: move the page, or use the docs-blog template for a blog at /blog',
    },
    'docs-blog': {
        label: 'Docs and a blog',
        hint: 'docs at /, blog at /blog',
        dir: 'my-site',
        adds: 'the docs and the blog',
        layers: ['_shared', '_docs', '_blog', 'docs-blog'],
        samples: ['docs/01-introduction.md', 'blog/hello-world.md'],
    },
}

/** The directories a template writes markdown in: `docs`, `blog`, or both. */
export function contentDirsOf(template) {
    return TEMPLATES[template].samples.map((sample) => {
        return sample.split('/')[0]
    })
}
