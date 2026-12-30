/**
 * What each template writes: the files of its `layers`, directories of
 * `templates/`. The last of them has the `astro.config.mjs`, with every option
 * of the site. `content` is where the Markdown goes.
 */
export const TEMPLATES = {
    docs: {
        label: 'Documentation site',
        hint: 'docs at /',
        dir: 'my-docs',
        layers: ['_shared', '_docs', 'docs'],
        content: ['docs'],
    },
    site: {
        label: 'Website with documentation',
        hint: 'landing page at /, docs at /docs',
        dir: 'my-site',
        layers: ['_shared', 'site'],
        content: ['docs'],
    },
    blog: {
        label: 'Blog',
        hint: 'posts at /',
        dir: 'my-blog',
        layers: ['_shared', '_blog', 'blog'],
        content: ['blog'],
    },
    'docs-blog': {
        label: 'Docs and a blog',
        hint: 'docs at /, blog at /blog',
        dir: 'my-site',
        layers: ['_shared', '_docs', '_blog', 'docs-blog'],
        content: ['docs', 'blog'],
    },
}
