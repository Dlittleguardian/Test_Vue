<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SectorLandscape from './components/SectorLandscape.vue'
import { SAMPLE_SECTORS } from './data/sectors'
import {
  DEFAULT_DESIGN_OPTION, DESIGN_OPTIONS, DESIGN_OPTION_IDS, isDesignOptionId, type DesignOptionId,
} from './data/design-options'

// REVIEW ONLY: the design-option switch below is for comparing options and must not ship.
// The shipped section uses the chosen option's values as props on <SectorLandscape>.
function readOptionFromUrl(): DesignOptionId {
  const value = new URLSearchParams(window.location.search).get('option')
  return isDesignOptionId(value) ? value : DEFAULT_DESIGN_OPTION
}

const optionId = ref<DesignOptionId>(readOptionFromUrl())
const option = computed(() => DESIGN_OPTIONS[optionId.value])

watch(optionId, (id) => {
  const url = new URL(window.location.href)
  url.searchParams.set('option', id)
  history.replaceState(history.state, '', url)
})
</script>

<template>
  <main class="mx-auto max-w-[1280px] px-16 py-14 max-[720px]:px-5 max-[720px]:py-8">
    <div
      class="mb-8 inline-flex gap-1 rounded-full border border-dashed border-[#D9C3AE] bg-white p-[3px]"
      role="group"
      aria-label="Design option"
    >
      <button
        v-for="id in DESIGN_OPTION_IDS"
        :key="id"
        type="button"
        class="h-[34px] cursor-pointer rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        :class="optionId === id ? 'bg-[#1F1A17] text-white' : 'bg-transparent text-[#4A3F38]'"
        :aria-pressed="optionId === id"
        @click="optionId = id"
      >
        {{ DESIGN_OPTIONS[id].label }}
      </button>
    </div>

    <SectorLandscape
      :sectors="SAMPLE_SECTORS"
      :max-bubble="option.maxBubble"
      :min-bubble="option.minBubble"
      :radius="option.radius"
      :background-count="option.backgroundCount"
      :solid="option.solid"
    />
  </main>
</template>
