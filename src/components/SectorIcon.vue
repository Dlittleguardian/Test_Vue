<script setup lang="ts">
import { computed } from 'vue'
import { SECTOR_ICONS, type SectorIconName } from './sector-icons'

const props = withDefaults(defineProps<{ name: SectorIconName; size?: number; color?: string }>(), {
  size: 24,
  color: 'currentColor',
})

const paths = computed(() => SECTOR_ICONS[props.name] ?? SECTOR_ICONS.other)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    :stroke="color"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="(d, i) in paths" :key="i" :d="d" />
  </svg>
</template>
