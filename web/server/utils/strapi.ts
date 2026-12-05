import type { H3Event } from 'h3'

/** Lecture d'un contenu Strapi avec le jeton en lecture seule (uniquement côté serveur). */
export async function strapi<T = any>(event: H3Event, path: string, query: Record<string, string | number> = {}): Promise<T> {
  const { strapiUrl, strapiToken } = useRuntimeConfig(event)
  try {
    return await $fetch<T>(`${strapiUrl}/api${path}`, {
      query,
      headers: strapiToken ? { Authorization: `Bearer ${strapiToken}` } : {},
      timeout: 10_000,
    })
  } catch (e) {
    console.error(`[strapi] ${path} :`, (e as Error).message)
    throw createError({ statusCode: 502, statusMessage: 'Contenu momentanément indisponible' })
  }
}
