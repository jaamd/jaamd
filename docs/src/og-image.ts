// The cards share the site's identity, and its drawing.
import { createCardRenderer } from '../../site/src/og/card.ts'

// The card of each page of the documentation, drawn by JAAD at build time.
export default createCardRenderer('docs.jaamd.org')
