<script setup lang="ts">
import SectorLandscape from './components/SectorLandscape.vue'
import { SAMPLE_SECTORS } from './data/sectors'
</script>

<template>
  <main class="mx-auto max-w-[1280px] px-16 py-14 max-[720px]:px-5 max-[720px]:py-8">
    <SectorLandscape :sectors="SAMPLE_SECTORS" />
  </main>
</template>
