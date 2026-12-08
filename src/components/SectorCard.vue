<script setup lang="ts">
import { computed } from 'vue'
import type { Sector } from '../data/sectors'
import SectorIcon from './SectorIcon.vue'

const props = defineProps<{ sector: Sector; share: number }>()

const MAX_LOGOS = 5
// Placeholder avatars until real logos are supplied via `sector.logos`.
const PLACEHOLDER = [
  ['#8E4FD1', '#FFFFFF'], ['#3F3A36', '#FFFFFF'], ['#D93B3B', '#FFFFFF'], ['#4A2A26', '#FFFFFF'], ['#F2E3D3', '#5A4D44'],
] as const
const LETTERS = 'KMADNSBTLRPGHVC'

const avatars = computed(() => {
  const s = props.sector
  const shown = Math.min(MAX_LOGOS, s.count)
  if (s.logos?.length) return s.logos.slice(0, shown).map((src) => ({ src, letter: '', bg: '#FFFFFF', fg: '#000000' }))
  const seed = s.key.length + s.count
  return Array.from({ length: shown }, (_, i) => ({
    src: '',
    letter: LETTERS[(seed + i * 3) % LETTERS.length],
    bg: PLACEHOLDER[i][0],
    fg: PLACEHOLDER[i][1],
  }))
})
const more = computed(() => Math.max(0, props.sector.count - avatars.value.length))

const vars = computed(() => ({
  '--base': props.sector.colors.base,
  '--ink': props.sector.colors.ink,
  '--tint': props.sector.colors.tint,
  '--box': `${props.sector.colors.tint}99`,
  '--glow': `${props.sector.colors.base}2E`,
}))
</script>

<template>
  <article
    class="w-full max-w-[460px] rounded-[28px] border-[1.5px] border-white bg-card p-8 text-ink shadow-[0_0_0_1px_#f6e6d6,0_10px_30px_rgba(150,100,50,0.08)] max-[480px]:p-6"
    :style="vars"
    aria-live="polite"
  >
    <Transition
      mode="out-in"
      enter-active-class="transition-[opacity,transform] duration-[180ms] motion-reduce:transition-none"
      leave-active-class="transition-[opacity,transform] duration-[180ms] motion-reduce:transition-none"
      enter-from-class="translate-y-1.5 opacity-0"
      leave-to-class="opacity-0"
    >
      <div :key="sector.key" class="flex flex-col gap-[26px]">
        <header class="flex items-center gap-6 max-[480px]:gap-4">
          <div
            class="flex size-[116px] flex-none items-center justify-center rounded-[28px] bg-(--tint) transition-colors duration-300 max-[480px]:size-[84px] max-[480px]:rounded-[22px]"
          >
            <div class="flex size-[58px] items-center justify-center rounded-[14px] bg-white shadow-[0_6px_16px_var(--glow)]">
              <SectorIcon :name="sector.icon" :color="sector.colors.base" :size="30" />
            </div>
          </div>
          <div class="flex min-w-0 flex-col items-start gap-3">
            <h3 class="text-2xl leading-[1.25] font-bold tracking-[0.01em] uppercase max-[480px]:text-[19px]">
              {{ sector.name }} startups
            </h3>
            <span class="inline-flex h-[30px] items-center rounded-full border border-(--base) px-3 text-[15px] text-(--ink)">
              {{ share }}% Ecosystem Share
            </span>
          </div>
        </header>

        <div class="flex flex-col items-center gap-1.5 rounded-2xl bg-(--box) px-5 py-6">
          <div class="text-[44px] leading-[1.05] font-bold text-(--ink)">{{ sector.count }}</div>
          <div class="text-base tracking-[0.06em] text-muted uppercase">Active startups</div>
          <div class="mt-3 flex items-center pl-1.5">
            <span
              v-for="(a, i) in avatars"
              :key="i"
              class="-ml-1.5 flex size-10 items-center justify-center overflow-hidden rounded-full border-2 border-card text-[15px] font-bold"
              :style="{ background: a.bg, color: a.fg }"
              aria-hidden="true"
            >
              <img v-if="a.src" :src="a.src" alt="" class="size-full object-cover" />
              <template v-else>{{ a.letter }}</template>
            </span>
            <span
              v-if="more > 0"
              class="-ml-1.5 flex h-10 min-w-10 items-center justify-center rounded-full border-2 border-card bg-(--tint) px-1.5 text-[17px] font-normal text-(--ink)"
            >
              +{{ more }}
            </span>
          </div>
        </div>

        <p class="text-lg leading-[1.65] text-muted">{{ sector.description }}</p>

        <a
          class="flex h-[52px] items-center justify-center gap-2.5 rounded-full bg-(--tint) text-[17px] font-medium text-(--ink) no-underline transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
          :href="sector.href ?? '#'"
        >
          Explore Startup
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentC olor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
          </svg>
        </a>
      </div>
    </Transition>
  </article>
</template>
