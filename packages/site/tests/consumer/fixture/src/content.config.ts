import { collections as site } from '@jaamd/site/collections'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

const recipes = defineCollection({
    loader: () => {
        return [{ id: 'bread', title: 'Bread' }]
    },
    schema: z.object({ title: z.string() }),
})

export const collections = { recipes, ...site }
