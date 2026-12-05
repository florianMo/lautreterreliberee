<script setup lang="ts">
import rimbaultTransparent from '~/assets/images/rimbault-transparent.png'

// Pages de texte gérées dans Strapi. Les adresses actuelles du site sont conservées :
// la plupart sont à la racine (/association…), deux sont rangées dans un dossier.
const ADRESSES: Record<string, string> = {
  'voyages-en-utopies-lecture-critique': '/bibliographie/voyages-en-utopies-lecture-critique',
  'guillaume-davranche-la-greve-des-metallos-et-la-revolution': '/conferences/guillaume-davranche-la-greve-des-metallos-et-la-revolution',
}

const route = useRoute()
const segments = ([] as string[]).concat(route.params.slug as string | string[])
const slug = segments.at(-1) ?? ''
const adresse = ADRESSES[slug] ?? `/${slug}`
if (route.path.replace(/\/$/, '') !== adresse) {
  throw createError({ statusCode: 404, statusMessage: 'Page introuvable', fatal: true })
}

const { data: page, error } = await useFetch(`/api/pages/${slug}`)
if (error.value || !page.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: 'Page introuvable', fatal: true })
}

const { public: { siteUrl } } = useRuntimeConfig()
const titre = `${page.value.titre} — L'autre terre libérée`
useSeoMeta({
  title: titre,
  description: page.value.description,
  twitterCard: 'summary',
  twitterTitle: titre,
  twitterDescription: page.value.description,
  twitterImage: siteUrl + rimbaultTransparent,
  ogTitle: titre,
  ogDescription: page.value.description,
  ogImage: siteUrl + rimbaultTransparent,
  ogUrl: siteUrl + adresse,
  ogSiteName: "L'autre terre libérée, à la rencontre de Louis Rimbault à Luynes",
  ogLocale: 'fr_FR',
  ogType: 'article',
})
</script>

<template>
  <article v-if="page">
    <h1 class="frankie text-center text-4xl md:text-6xl mb-4">{{ page.titre }}</h1>
    <div class="contenu contenu-page" :class="`contenu-${slug}`" v-html="page.html" />
  </article>
</template>
