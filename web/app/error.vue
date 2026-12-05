<script setup lang="ts">
import rimbaultTransparent from '~/assets/images/rimbault-transparent.png'

const props = defineProps<{ error: { statusCode: number } }>()
useHead({ title: `Erreur ${props.error.statusCode} — L'autre terre libérée` })
const retour = () => clearError({ redirect: '/' })
</script>

<template>
  <NuxtLayout>
    <div class="container">
      <div class="img-header text-center flex justify-center mt-10">
        <img :src="rimbaultTransparent" alt="Portrait de Louis Rimbault" />
      </div>
      <div class="text-center mt-10">
        <h1 class="frankie text-atl-red">{{ error.statusCode }}</h1>
        <h1 class="frankie">Ceci est une erreur...</h1>
        <h2 v-if="error.statusCode === 404" class="frankie">Il n'y a (encore) rien ici</h2>
        <h2 v-else class="frankie">Quelque chose s'est mal passé...</h2>
        <a href="/" title="Retour à l'accueil" class="block mt-6" @click.prevent="retour">Retour à la page d'accueil</a>
      </div>
    </div>
  </NuxtLayout>
</template>
