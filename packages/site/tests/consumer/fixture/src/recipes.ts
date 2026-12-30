import { getCollection } from 'astro:content'

/** The project's own collection keeps its types beside the site's. */
export async function recipeTitles(): Promise<string[]> {
    const recipes = await getCollection('recipes')

    return recipes.map((recipe) => {
        return recipe.data.title
    })
}
