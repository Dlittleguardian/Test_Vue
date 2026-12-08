<script setup lang="ts">
/**
 * The whole "Where startups are clustering" section: heading, period filter,
 * the spinnable globe and the sector card.
 */
import { computed, ref } from 'vue'
import { shareOf, type Sector } from '../data/sectors'
import SectorGlobe from './SectorGlobe.vue'
import SectorCard from './SectorCard.vue'

export type Period = 'all' | '3m' | '6m' | '1y'

const props = defineProps<{
  sectors: Sector[]
  /** Passed through to SectorGlobe; leave unset to use its defaults. */
  maxBubble?: number
  minBubble?: number
  radius?: number
  backgroundCount?: number
  solid?: boolean
}>()
const emit = defineEmits<{ 'period-change': [period: Period] }>()

const PERIODS: { id: Period; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: '3m', label: '3 months' },
  { id: '6m', label: '6 months' },
  { id: '1y', label: '1 year' },
]
const period = ref<Period>('all')
function setPeriod(p: Period) {
  period.value = p
  emit('period-change', p) // parent loads the sectors for this period
}

const activeIndex = ref(0)
const activeSector = computed(() => props.sectors[activeIndex.value] ?? props.sectors[0])
const activeShare = computed(() => (activeSector.value ? shareOf(activeSector.value, props.sectors) : 0))
</script>

<template>
  <section class="flex flex-col gap-10" aria-labelledby="landscape-title">
    <header class="flex flex-wrap items-start justify-between gap-x-8 gap-y-6">
      <div class="flex flex-col gap-3.5">
        <h2
          id="landscape-title"
          class="font-display text-[clamp(30px,4vw,44px)] leading-[1.05] font-extrabold tracking-[-0.02em]"
        >
          Where startups are <span class="text-brand">clustering</span>
        </h2>
        <p class="text-lg text-subtle">Drag in any direction to spin the globe, or tap a sector.</p>
      </div>
      <div
        class="flex gap-0.5 rounded-full border border-[#f3e3d3] bg-white p-[5px] max-[560px]:w-full max-[560px]:overflow-x-auto"
        role="group"
        aria-label="Time period"
      >
        <button
          v-for="p in PERIODS"
          :key="p.id"
          type="button"
          class="h-11 cursor-pointer rounded-full px-5 text-base font-medium whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink max-[560px]:px-3.5 max-[560px]:text-[15px]"
          :class="
            period === p.id
              ? 'bg-[linear-gradient(135deg,#f39233,#d25a0b)] text-white shadow-[0_6px_14px_rgba(232,112,26,0.33)]'
              : 'text-[#4a3f38]'
          "
          :aria-pressed="period === p.id"
          @click="setPeriod(p.id)"
        >
          {{ p.label }}
        </button>
      </div>
    </header>

    <div v-if="sectors.length" class="flex items-center justify-between gap-12 max-[1100px]:flex-col">
      <SectorGlobe
        class="flex-[0_1_640px] max-[1100px]:flex-none"
        :sectors="sectors"
        :max-bubble="maxBubble"
        :min-bubble="minBubble"
        :radius="radius"
        :background-count="backgroundCount"
        :solid="solid"
        @change="activeIndex = $event"
      />
      <SectorCard v-if="activeSector" :sector="activeSector" :share="activeShare" />
    </div>
    <p v-else class="text-subtle">No startups registered for this period yet.</p>
  </section>
</template>
