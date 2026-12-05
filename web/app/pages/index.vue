<script setup lang="ts">
import afficheSansTexte from '~/assets/images/affiche-sanstexte.png'
import rimbaultTransparent from '~/assets/images/rimbault-transparent.png'

const { data: evenements } = await useFetch('/api/evenements')
const { public: { siteUrl } } = useRuntimeConfig()

const titre = "L'autre terre libérée - Champ Libre - A la rencontre de Louis Rimbault"
const description = "Programme des journées Champ Libre organisées par l'association L'autre terre libérée à Luynes"
useSeoMeta({
  title: titre,
  description,
  twitterCard: 'summary',
  twitterTitle: titre,
  twitterDescription: description,
  twitterImage: siteUrl + rimbaultTransparent,
  ogTitle: titre,
  ogDescription: description,
  ogImage: siteUrl + rimbaultTransparent,
  ogUrl: `${siteUrl}/`,
  ogSiteName: "L'autre terre libérée, à la rencontre de Louis Rimbault à Luynes",
  ogLocale: 'fr_FR',
  ogType: 'article',
})
</script>

<template>
  <div class="img-header text-center flex justify-center mb-10">
    <img :src="afficheSansTexte" alt="Affiche Champ Libre 2023" class="w-60 max-w-full" />
  </div>

  <article v-for="e in evenements" :key="e.id">
    <h1 class="frankie text-2xl md:text-4xl lg:text-6xl text-center text-white bg-atl-black p-4 my-8">{{ e.titre }}</h1>
    <div class="contenu contenu-evenement" v-html="e.html" />
  </article>

  <div class="text-center flex justify-center my-16">
    <img loading="lazy" decoding="async" :src="rimbaultTransparent" alt="Portrait Louis Rimbault" />
  </div>
</template>
