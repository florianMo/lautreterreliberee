<script setup lang="ts">
import logoSmall from '~/assets/images/logo-small.jpg'
import labelRenaissance from '~/assets/images/label-renaissance-2023.jpg'

const route = useRoute()
const linkClasses = 'text-sm xl:text-lg'
const menuBgColor = computed(() => (route.path.includes('/balade-sonore') ? 'bg-atl-brown' : 'bg-atl-red'))
</script>

<template>
  <nav aria-label="Menu principal" class="menu flex flex-wrap fixed top-0 w-full justify-center" :class="menuBgColor">
    <NuxtLink to="/" :class="linkClasses">Événements</NuxtLink>
    <NuxtLink to="/association" :class="linkClasses">L'association</NuxtLink>
    <NuxtLink to="/balade-sonore" :class="linkClasses">Balade sonore</NuxtLink>
    <NuxtLink to="/rucher-ecole-de-luynes" :class="linkClasses">Rucher école de Luynes</NuxtLink>
  </nav>

  <div class="container p-4 pt-16">
    <div class="inner">
      <slot />
    </div>
  </div>

  <footer class="mb-6">
    <div class="footer text-center">
      <img loading="lazy" decoding="async" :src="logoSmall" alt="Logo de l'association L'autre terre libérée à Luynes" />
      <a
        href="https://www.centre-valdeloire.fr/lactualite-de-la-region-centre-valdeloire/lancement-des-nouvelles-renaissances-2023"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img loading="lazy" decoding="async" :src="labelRenaissance" alt="Label Renaissance(s) 2023" />
      </a>
    </div>
    <div class="flex justify-center text-sm">
      <NuxtLink to="/" class="m-2">Accueil</NuxtLink>
      <NuxtLink to="/bibliographie" class="m-2">Bibliographie</NuxtLink>
      <NuxtLink to="/mentions-legales" class="m-2">Mentions légales</NuxtLink>
      <a href="https://www.facebook.com/lautreterreliberee/" class="m-2" target="_blank" rel="noopener noreferrer">Facebook</a>
    </div>
  </footer>
</template>
