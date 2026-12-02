/** Whether a file or directory is left out of a content tree, as Astro's
 *  glob loader leaves it: `.DS_Store`, a `.drafts/` directory. Code that
 *  walks a tree on disk skips the same entries the collections never load. */
export function isHidden(name: string): boolean {
    return name.startsWith('.')
}
