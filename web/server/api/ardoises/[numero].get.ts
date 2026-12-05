const getArdoises = defineCachedFunction(
  async (event: any) => {
    const res = await strapi(event, '/ardoises', { sort: 'numero:asc', 'pagination[pageSize]': 100, populate: 'audio' })
    return res.data.map((a: any) => ({
      numero: a.numero,
      titre: a.titre,
      texteArdoise: docToHtml(a.texteArdoise),
      description: extrait(a.texteArdoise),
      transcription: docToHtml(a.transcription),
      audio: a.audio?.url ?? null,
    }))
  },
  { maxAge: 60, swr: true, staleMaxAge: 60 * 60 * 24, name: 'ardoises', getKey: () => 'all' },
)

export default defineEventHandler(async (event) => {
  const numero = getRouterParam(event, 'numero') ?? ''
  // Seuls les numéros décimaux simples sont acceptés (pas de 0, 01, 1e0, 0x1…)
  if (!/^[1-9]\d*$/.test(numero)) throw createError({ statusCode: 404, statusMessage: 'Ardoise introuvable' })
  const toutes = await getArdoises(event)
  const index = toutes.findIndex((a: any) => a.numero === Number(numero))
  if (index < 0) throw createError({ statusCode: 404, statusMessage: 'Ardoise introuvable' })
  return {
    ardoise: toutes[index],
    previous: index > 0 ? toutes[index - 1].numero : null,
    next: index < toutes.length - 1 ? toutes[index + 1].numero : null,
  }
})
