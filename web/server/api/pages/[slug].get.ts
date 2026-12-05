export default defineCachedEventHandler(
  async (event) => {
    const slug = getRouterParam(event, 'slug') ?? ''
    const res = await strapi(event, '/pages', {
      'filters[slug][$eq]': slug,
      'pagination[pageSize]': 1,
      'fields[0]': 'titre',
      'fields[1]': 'contenu',
    })
    const page = res.data[0]
    if (!page) throw createError({ statusCode: 404, statusMessage: 'Page introuvable' })
    return { titre: page.titre, html: docToHtml(page.contenu), description: extrait(page.contenu) }
  },
  { maxAge: 60, swr: true, staleMaxAge: 60 * 60 * 24, name: 'page', getKey: (event) => getRouterParam(event, 'slug') ?? '' },
)
