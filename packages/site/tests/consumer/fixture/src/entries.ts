/** Every entry a project imports from TypeScript. */

import site, { type OgImageRenderer, type SiteUserConfig } from '@jaamd/site'
import { getBlogIndex, getPost, getPosts, indexPagePaths, postPaths, type BlogPost } from '@jaamd/site/blog'
import { collections } from '@jaamd/site/collections'
import { docPaths, getDoc, getDocs, type PageMeta } from '@jaamd/site/docs'
import { markdownPathFor } from '@jaamd/site/negotiation'

export const blog = [getBlogIndex, getPost, getPosts, indexPagePaths, postPaths]
export const docs = [docPaths, getDoc, getDocs]
export const entries = [site, collections, markdownPathFor]
export type Types = OgImageRenderer | SiteUserConfig | BlogPost | PageMeta
