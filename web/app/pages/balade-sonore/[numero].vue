<script setup lang="ts">
const route = useRoute()
const { data, error } = await useFetch(`/api/ardoises/${route.params.numero}`)
if (error.value || !data.value) {
  throw createError({ statusCode: error.value?.statusCode ?? 404, statusMessage: 'Ardoise introuvable', fatal: true })
}

const ardoise = computed(() => data.value!.ardoise)
useSeoMeta({
  title: () => `${ardoise.value.titre} — L'autre terre libérée`,
  description: () => ardoise.value.description,
})
</script>

<template>
  <div v-if="data" class="max-w-screen-lg m-auto pl-6 pr-6">
    <h5 class="frankie text-2xl">Ardoise {{ ardoise.numero }}</h5>
    <h1 class="frankie text-4xl">{{ ardoise.titre }}</h1>
    <div class="mb-4">
      <NuxtLink to="/balade-sonore" class="frankie text-2xl mb-6">Carte de la balade</NuxtLink>
    </div>
    <audio v-if="ardoise.audio" controls preload="none" :src="ardoise.audio" class="w-full mb-6" />

    <div class="balade-nav flex justify-between frankie text-4xl mt-8 mb-8 ml-3 mr-3">
      <NuxtLink v-if="data.previous" :to="`/balade-sonore/${data.previous}`" class="previous" title="Ardoise précédente">
        <span class="sr-only">Ardoise précédente</span>
      </NuxtLink>
      <NuxtLink v-if="data.next" :to="`/balade-sonore/${data.next}`" class="next ml-auto" title="Ardoise suivante">
        <span class="sr-only">Ardoise suivante</span>
      </NuxtLink>
    </div>

    <div class="contenu contenu-ardoise text-lg lg:text-2xl mb-6" v-html="ardoise.texteArdoise" />
    <div class="contenu contenu-transcription text-base lg:text-xl">
      <h5 class="frankie text-2xl mb-6">Transcription</h5>
      <div v-html="ardoise.transcription" />
    </div>

    <div class="text-center mt-8 italic">
      <p>Moyens techniques : <a href="https://masaoproductions.fr/" target="_blank" rel="noopener noreferrer">MASAO Productions</a></p>
      <p>Voix narrateur : Christophe Gaillard</p>
      <p>Voix Louis Rimbault : <a href="http://www.jean-barat.com/" target="_blank" rel="noopener noreferrer">Jean Barat</a></p>
      <p>Voix Nadaud : Marie-Désirée Martins</p>
      <p>Musique : Florian Motteau</p>
      <p>Stagiaires enregistrement sons : Albane Gaillard, Olive Motteau-Martins</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.balade-nav {
  display: flex;
  align-items: center;

  a {
    border-right: 10px solid #12133b;
    border-bottom: 10px solid #12133b;
    width: 30px;
    height: 30px;
    transform: rotate(-45deg);

    &.previous {
      transform: rotate(135deg);
    }
  }
}
</style>

<style lang="scss">
// Ardoises : textes plus grands et paragraphes plus serrés que les pages de texte
.contenu-ardoise p {
  @apply text-lg lg:text-2xl mb-2;
}

.contenu-transcription p {
  @apply text-base lg:text-xl mb-3;
}
</style>
