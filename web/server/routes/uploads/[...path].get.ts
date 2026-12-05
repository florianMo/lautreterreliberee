// Les médias (images, PDF, audio) restent hébergés par Strapi ; on les sert sous le même domaine que le site.
export default defineEventHandler((event) => {
  const { strapiUrl } = useRuntimeConfig(event)
  const path = getRouterParam(event, 'path') ?? ''
  return proxyRequest(event, `${strapiUrl}/uploads/${path}`)
})
