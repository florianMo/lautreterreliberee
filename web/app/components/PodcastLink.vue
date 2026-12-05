<script setup lang="ts">
defineProps<{ number: string | number }>()
</script>

<template>
  <NuxtLink :to="`/balade-sonore/${number}`" class="podcast-link">podcast {{ number }}</NuxtLink>
</template>

<style scoped lang="scss">
.podcast-link {
  display: inline-block;
  text-align: center;
  height: 24px;
  line-height: 24px;
  font-weight: bold;
  border-radius: 12px;
  margin-left: 4px;
  margin-right: 4px;
  padding-left: 8px;
  padding-right: 8px;
  background-color: theme('colors.atl-brown');
  color: white;
  font-size: 10px;

  &:hover {
    text-decoration: none;
  }
}
</style>
