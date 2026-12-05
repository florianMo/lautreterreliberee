export default defineCachedEventHandler(
  async (event) => {
    const res = await strapi(event, '/evenements', {
      sort: 'createdAt:desc',
      'pagination[pageSize]': 100,
      'fields[0]': 'titre',
      'fields[1]': 'contenu',
    })
    return res.data.map((e: any) => ({ id: e.documentId, titre: e.titre, html: docToHtml(e.contenu) }))
  },
  { maxAge: 60, swr: true, staleMaxAge: 60 * 60 * 24, name: 'evenements', getKey: () => 'all' },
)
