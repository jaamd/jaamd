/** Where the documentation for language models is. */
export const GET = () => {
    return new Response(
        [
            '# JAAMD',
            '',
            '> Markdown, refined: alerts, code tabs, a table of contents, spoilers, heading anchors, copy buttons, a lightbox and themes.',
            '',
            '- [Documentation](https://docs.jaamd.org/llms.txt): JAAMD for Astro and for React, JAAD and JAAB, page by page',
            '- [Blog](https://jaamd.org/blog/llms.txt): notes on some releases',
            '',
        ].join('\n'),
        { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    )
}
