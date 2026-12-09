<script setup lang="ts">
/**
 * SectorGlobe — sector bubbles on a 3D globe the user can spin freely in any direction.
 *
 * - Drag / flick (mouse or touch) to spin. It coasts with momentum, then eases the
 *   nearest sector to the front. The front sector is the "active" one (emits `change`).
 * - Idle: after `idleDelay` ms without interaction it drifts slowly, the drift direction
 *   wanders, and every bubble floats on its own path (zero-gravity feel).
 * - Background: small decorative bubbles floating behind the globe.
 * - Bubble AREA is proportional to the startup count.
 *
 * Performance: positions are written straight to element styles inside one
 * requestAnimationFrame loop (no Vue re-render per frame). The loop pauses when the
 * section is off-screen or the tab is hidden. Respects prefers-reduced-motion.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Sector } from '../data/sectors'
import SectorIcon from './SectorIcon.vue'
import { solidFill } from '../lib/color'
import {
  DEG, IDENTITY, addNorm, apply, cross, fibonacciSphere, multiply, norm, orthonormalize,
  rotation, seededRandom, turnToFront, type Mat3, type Vec3,
} from '../lib/globe-math'

const props = withDefaults(
  defineProps<{
    sectors: Sector[]
    /** Diameter (px) of the largest sector's bubble at rest. */
    maxBubble?: number
    /** Smallest bubble diameter (px), keeps small sectors readable and tappable. */
    minBubble?: number
    /** Idle drift speed in degrees per second. */
    idleSpeed?: number
    /** Milliseconds of no interaction before the idle drift resumes. */
    idleDelay?: number
    /** Number of decorative background bubbles. */
    backgroundCount?: number
    /** Globe radius (px) on the 640px design stage. */
    radius?: number
    /** Solid colour bubbles (white count) instead of the glassy gradient. */
    solid?: boolean
  }>(),
  { maxBubble: 138, minBubble: 50, idleSpeed: 3, idleDelay: 3000, backgroundCount: 30, radius: 224, solid: false },
)

const emit = defineEmits<{ change: [index: number] }>()

const STAGE = 640 // design size; the stage is scaled down to fit narrower containers
const CENTER = STAGE / 2
const PERSPECTIVE = 1000
const DRAG_DEG_PER_PX = 0.32
const DRAG_THRESHOLD = 5
const MIN_COAST_SPEED = 25 // deg/s; below this, stop coasting and snap
const SNAP_RATE = 7 // higher = faster ease to front

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const bubbleEls: (HTMLElement | null)[] = []
const particleEls: (HTMLElement | null)[] = []
const active = ref(0)
const fit = ref(1)
const dragging = ref(false)

const homes = computed(() => fibonacciSphere(props.sectors.length))
const maxCount = computed(() => Math.max(1, ...props.sectors.map((s) => s.count)))
const sizes = computed(() =>
  props.sectors.map((s) => Math.max(props.minBubble, props.maxBubble * Math.sqrt(s.count / maxCount.value))),
)

interface FloatPath { t1: Vec3; t2: Vec3; a: number; b: number; w1: number; w2: number; p1: number; p2: number }
const floats = computed<FloatPath[]>(() => {
  const rand = seededRandom(9)
  return homes.value.map((h) => {
    const c = cross(h, [0, 1, 0])
    const t1: Vec3 = Math.hypot(c[0], c[1], c[2]) < 1e-3 ? [1, 0, 0] : norm(c)
    return {
      t1, t2: cross(h, t1),
      a: 0.09 + rand() * 0.07, b: 0.07 + rand() * 0.06,
      w1: 0.14 + rand() * 0.16, w2: 0.11 + rand() * 0.16,
      p1: rand() * Math.PI * 2, p2: rand() * Math.PI * 2,
    }
  })
})

interface Particle { color: string; size: number; ax: number; ay: number; wx: number; wy: number; px: number; py: number; far: boolean }
const particles = computed<Particle[]>(() => {
  const rand = seededRandom(21)
  const n = props.sectors.length || 1
  return Array.from({ length: props.backgroundCount }, (_, i) => {
    let ax = 110 + rand() * 170
    let ay = 110 + rand() * 170
    const r = Math.hypot(ax, ay)
    if (r > 280) { ax *= 280 / r; ay *= 280 / r }
    const far = rand() < 0.4
    return {
      color: props.sectors[(i * 3) % n]?.colors.base ?? '#F7862A',
      size: far ? 10 + rand() * 10 : 5 + rand() * 7,
      ax, ay, wx: 0.03 + rand() * 0.05, wy: 0.025 + rand() * 0.05,
      px: rand() * Math.PI * 2, py: rand() * Math.PI * 2, far,
    }
  })
})

interface Press { id: number; x: number; y: number; lx: number; ly: number; moved: boolean; samples: { t: number; dx: number; dy: number }[] }
const sim = {
  M: IDENTITY as Mat3,
  vx: 0, vy: 0, // coasting speed, deg/s
  snapTo: null as number | null,
  settled: false,
  spin: 0, // current idle drift speed, deg/s
  time: 0,
  last: 0,
  lastInteract: 0,
  press: null as Press | null,
  suppressClick: false,
  reduced: false,
  wheelTimer: 0 as ReturnType<typeof setTimeout> | 0,
}

const drift = (k: number, t: number): Vec3 => {
  const f = floats.value[k]
  const u = f.a * Math.sin(f.w1 * t + f.p1)
  const v = f.b * Math.sin(f.w2 * t + f.p2)
  return [f.t1[0] * u + f.t2[0] * v, f.t1[1] * u + f.t2[1] * v, f.t1[2] * u + f.t2[2] * v]
}
const idleAxis = (t: number): Vec3 => norm([0.6 * Math.sin(t * 0.045), 1, 0.5 * Math.cos(t * 0.031 + 1.3)])

function frontIndex(): number {
  let best = 0
  let bestZ = -2
  homes.value.forEach((h, k) => {
    const z = apply(sim.M, h)[2]
    if (z > bestZ) { bestZ = z; best = k }
  })
  return best
}

function markInteract() {
  sim.lastInteract = performance.now()
  sim.spin = 0
}

// ---------- simulation ----------
function step(now: number) {
  const dt = sim.last ? Math.min((now - sim.last) / 1000, 0.05) : 1 / 60
  sim.last = now
  if (!sim.reduced) sim.time += dt

  const coasting = Math.hypot(sim.vx, sim.vy) > MIN_COAST_SPEED
  const idle = !sim.reduced && !sim.press && sim.snapTo === null && !coasting && now - sim.lastInteract > props.idleDelay
  const target = idle ? props.idleSpeed : 0
  sim.spin += (target - sim.spin) * (1 - Math.exp(-dt / (idle ? 1.2 : 0.15)))

  if (sim.press?.moved) return // the pointer drives rotation directly

  if (coasting) {
    sim.M = multiply(rotation([0, 1, 0], sim.vx * dt * DEG), sim.M)
    sim.M = multiply(rotation([1, 0, 0], -sim.vy * dt * DEG), sim.M)
    const decay = Math.exp(-dt / 0.55)
    sim.vx *= decay
    sim.vy *= decay
    sim.settled = false
  } else if (sim.spin > 0.05 && sim.snapTo === null) {
    sim.vx = sim.vy = 0
    sim.M = multiply(rotation(idleAxis(sim.time), sim.spin * dt * DEG), sim.M)
    sim.settled = true
  } else if (!sim.settled) {
    sim.vx = sim.vy = 0
    const k = sim.snapTo ?? frontIndex()
    const r = turnToFront(sim.M, homes.value[k], Math.min(1, dt * SNAP_RATE))
    sim.M = r.M
    if (r.angle < 0.002) { sim.settled = true; sim.snapTo = null }
  }
  sim.M = orthonormalize(sim.M)
}

// ---------- rendering (direct DOM writes, no re-render) ----------
function render() {
  const n = props.sectors.length
  if (!n) return
  const t = sim.reduced ? null : sim.time
  const front = frontIndex()
  if (front !== active.value) {
    active.value = front
    emit('change', front)
  }
  const radius = props.radius
  for (let k = 0; k < n; k++) {
    const el = bubbleEls[k]
    if (!el) continue
    const dir = t === null ? homes.value[k] : addNorm(homes.value[k], drift(k, t))
    const v = apply(sim.M, dir)
    const z = v[2] * radius
    const s = PERSPECTIVE / (PERSPECTIVE - z)
    const x = CENTER + v[0] * radius * s
    const y = CENTER + v[1] * radius * s
    const scale = s
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(4)})`
    el.style.zIndex = String(300 + Math.round(z))
    el.style.opacity = (0.3 + 0.7 * ((v[2] + 1) / 2)).toFixed(3)
  }
  const pt = t ?? 0
  particles.value.forEach((p, i) => {
    const el = particleEls[i]
    if (!el) return
    const x = CENTER + p.ax * Math.sin(p.wx * pt + p.px)
    const y = CENTER + p.ay * Math.sin(p.wy * pt + p.py)
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%)`
  })
}

// ---------- loop control ----------
let raf = 0
let visible = true
function frame(now: number) {
  raf = 0
  step(now)
  render()
  schedule()
}
function schedule() {
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame)
}
function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  sim.last = 0
}

// ---------- public actions ----------
function focus(index: number) {
  const n = props.sectors.length
  if (!n) return
  markInteract()
  sim.snapTo = ((index % n) + n) % n
  sim.vx = sim.vy = 0
  sim.settled = false
  schedule()
}
const next = () => focus(active.value + 1)
const prev = () => focus(active.value - 1)
defineExpose({ focus, next, prev })

// ---------- input ----------
function onPointerDown(e: PointerEvent) {
  if (e.button !== 0) return
  markInteract()
  sim.suppressClick = false
  sim.press = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, samples: [] }
}

function onPointerMove(e: PointerEvent) {
  const p = sim.press
  if (!p || p.id !== e.pointerId) return
  if (!p.moved) {
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_THRESHOLD) return
    p.moved = true
    p.lx = e.clientX
    p.ly = e.clientY
    sim.snapTo = null
    sim.settled = false
    sim.vx = sim.vy = 0
    dragging.value = true
    try { stage.value?.setPointerCapture(e.pointerId) } catch { /* not critical */ }
    return
  }
  const dx = (e.clientX - p.lx) / fit.value
  const dy = (e.clientY - p.ly) / fit.value
  p.lx = e.clientX
  p.ly = e.clientY
  sim.M = multiply(rotation([0, 1, 0], dx * DRAG_DEG_PER_PX * DEG), sim.M)
  sim.M = multiply(rotation([1, 0, 0], -dy * DRAG_DEG_PER_PX * DEG), sim.M)
  const now = performance.now()
  p.samples.push({ t: now, dx, dy })
  while (p.samples.length > 1 && now - p.samples[0].t > 100) p.samples.shift()
  markInteract()
  schedule()
}

function onPointerUp(e: PointerEvent) {
  const p = sim.press
  if (!p || p.id !== e.pointerId) return
  sim.press = null
  try { stage.value?.releasePointerCapture(e.pointerId) } catch { /* not critical */ }
  if (!p.moved) return // plain click: the bubble's click handler takes over
  const span = p.samples.length > 1 ? (p.samples[p.samples.length - 1].t - p.samples[0].t) / 1000 : 0
  let sx = 0
  let sy = 0
  p.samples.forEach((q) => { sx += q.dx; sy += q.dy })
  const cap = (v: number) => Math.max(-900, Math.min(900, v))
  sim.vx = span > 0.008 ? cap((sx / span) * DRAG_DEG_PER_PX) : 0
  sim.vy = span > 0.008 ? cap((sy / span) * DRAG_DEG_PER_PX) : 0
  sim.settled = false
  sim.suppressClick = true
  dragging.value = false
  markInteract()
  schedule()
}

function onBubbleClick(index: number) {
  if (sim.suppressClick) { sim.suppressClick = false; return }
  focus(index)
}

function onWheel(e: WheelEvent) {
  // Only horizontal trackpad swipes turn the globe; vertical scrolling keeps scrolling the page.
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !e.deltaX) return
  e.preventDefault()
  markInteract()
  sim.M = multiply(rotation([0, 1, 0], -e.deltaX * DRAG_DEG_PER_PX * DEG), sim.M)
  sim.snapTo = null
  sim.settled = true
  clearTimeout(sim.wheelTimer)
  sim.wheelTimer = setTimeout(() => { sim.settled = false; schedule() }, 160)
  schedule()
}

function onKeydown(e: KeyboardEvent) {
  const map: Record<string, () => void> = {
    ArrowRight: next, ArrowDown: next, ArrowLeft: prev, ArrowUp: prev,
    Home: () => focus(0), End: () => focus(props.sectors.length - 1),
  }
  const action = map[e.key]
  if (!action) return
  e.preventDefault()
  action()
}

// ---------- lifecycle ----------
let resizeObserver: ResizeObserver | undefined
let intersectionObserver: IntersectionObserver | undefined
let motionQuery: MediaQueryList | undefined
const onMotionChange = () => { sim.reduced = !!motionQuery?.matches; schedule() }
const onVisibility = () => (document.hidden ? stop() : schedule())

function resetOrientation() {
  sim.M = homes.value.length ? turnToFront(IDENTITY, homes.value[0], 1).M : IDENTITY
  sim.settled = false
  active.value = 0
}

onMounted(() => {
  resetOrientation()
  sim.lastInteract = performance.now() - props.idleDelay + 1000 // start drifting ~1s after load

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  sim.reduced = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)

  resizeObserver = new ResizeObserver(() => {
    const w = root.value?.clientWidth ?? STAGE
    fit.value = Math.min(1, w / STAGE)
  })
  if (root.value) resizeObserver.observe(root.value)

  intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
    else stop()
  })
  if (root.value) intersectionObserver.observe(root.value)

  stage.value?.addEventListener('wheel', onWheel, { passive: false })
  document.addEventListener('visibilitychange', onVisibility)

  render()
  schedule()
})

onBeforeUnmount(() => {
  stop()
  clearTimeout(sim.wheelTimer)
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  motionQuery?.removeEventListener('change', onMotionChange)
  stage.value?.removeEventListener('wheel', onWheel)
  document.removeEventListener('visibilitychange', onVisibility)
})

watch(
  () => props.sectors.map((s) => s.key).join('|'),
  () => { resetOrientation(); render(); schedule() },
  { flush: 'post' },
)

// Design-option props (size, radius, background bubbles, fill) only restyle the globe:
// no remount and no orientation reset, so a spin or drift carries on where it was.
watch(
  () => props.backgroundCount,
  (count) => { particleEls.length = Math.min(particleEls.length, count) },
)
watch(
  () => [props.maxBubble, props.minBubble, props.radius, props.backgroundCount, props.solid],
  () => { render(); schedule() },
  { flush: 'post' },
)

const bubbleStyles = computed(() =>
  props.sectors.map((s, i) => {
    const d = sizes.value[i]
    const base = s.colors.base
    return {
      width: `${d}px`,
      height: `${d}px`,
      '--base': base,
      '--ink': s.colors.ink,
      '--tint': s.colors.tint,
      '--fill': solidFill(base, s.colors.ink),
      '--line': `${base}66`,
      '--glow': `${base}1C`,
      '--glow-strong': `${base}40`,
      '--solid-glow': `${base}55`,
      '--solid-ring': `${base}40`,
      '--solid-glow-strong': `${base}80`,
      '--halo': `${base}24`,
      '--tile': `${Math.round(d * 0.38)}px`,
      '--count-size': `${Math.max(12, Math.round(d * 0.2))}px`,
    } as Record<string, string>
  }),
)

/** Fill, border and shadow for one bubble: glassy (default) or solid, front or not. */
function bubbleClass(isActive: boolean): string {
  if (props.solid) {
    return isActive
      ? 'bg-(--fill) border-[1.5px] border-transparent outline-none shadow-[0_0_24px_3px_var(--solid-ring),0_0_64px_7px_var(--solid-glow-strong)]'
      : 'bg-(--fill) border-[1.5px] border-[#FFFFFF99] shadow-[0_0_40px_2px_var(--solid-glow)]'
  }
  return isActive
    ? 'bg-[radial-gradient(circle_at_50%_30%,#ffffff_0%,var(--tint)_78%)] border-[1.5px] border-(--base) shadow-[0_14px_34px_var(--glow-strong)]'
    : 'bg-[radial-gradient(circle_at_50%_30%,#ffffff_0%,var(--tint)_78%)] border-[1.5px] border-(--line) shadow-[0_10px_24px_var(--glow)]'
}

const liveText = computed(() => {
  const s = props.sectors[active.value]
  return s ? `${s.name}, ${s.count} startups` : ''
})
</script>

<template>
  <div ref="root" class="relative w-full max-w-[640px]" :style="{ height: `${STAGE * fit}px` }">
    <div
      ref="stage"
      class="absolute top-0 left-0 size-[640px] origin-top-left touch-none rounded-full bg-[radial-gradient(circle_at_50%_50%,#fff8f1_60%,#ffebd8_100%)] shadow-[0_0_0_1px_#fbddc0,0_0_80px_rgba(247,134,42,0.19)] outline-none select-none focus-visible:shadow-[0_0_0_1px_#fbddc0,0_0_80px_rgba(247,134,42,0.19),0_0_0_4px_#1f1a17]"
      :class="dragging ? 'cursor-grabbing' : 'cursor-grab'"
      :style="{ transform: `scale(${fit})` }"
      tabindex="0"
      role="region"
      aria-roledescription="carousel"
      aria-label="Startup sectors. Drag to spin the globe, or use the arrow keys."
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="onKeydown"
    >
      <div
        class="pointer-events-none absolute inset-14 rounded-full border-[1.5px] border-dashed border-[#f6be8c] opacity-80"
        aria-hidden="true"
      />

      <span
        v-for="(p, i) in particles"
        :key="`p${i}`"
        :ref="(el) => { particleEls[i] = el as HTMLElement | null }"
        class="pointer-events-none absolute top-0 left-0 z-1 rounded-full will-change-transform"
        aria-hidden="true"
        :style="{
          width: `${p.size}px`,
          height: `${p.size}px`,
          background: p.color,
          opacity: p.far ? 0.22 : 0.4,
          filter: p.far ? 'blur(2px)' : undefined,
        }"
      />

      <button
        v-for="(s, i) in sectors"
        :key="s.key"
        :ref="(el) => { bubbleEls[i] = el as HTMLElement | null }"
        type="button"
        tabindex="-1"
        class="absolute top-0 left-0 flex cursor-pointer flex-col items-center justify-center gap-[3px] rounded-full p-0 will-change-transform transition-[box-shadow,border-color] duration-300"
        :class="bubbleClass(i === active)"
        :style="bubbleStyles[i]"
        :aria-label="`${s.name}, ${s.count} startups`"
        @click="onBubbleClick(i)"
      >
        <span
          v-if="i === active"
          class="pointer-events-none absolute -inset-[18px] -z-1 animate-breathe rounded-full motion-reduce:animate-none"
          :class="solid
            ? 'bg-[radial-gradient(circle,var(--halo)_35%,transparent_71%)] blur-md'
            : 'bg-[radial-gradient(circle,var(--halo)_55%,transparent_71%)]'"
          aria-hidden="true"
        />
        <span
          class="pointer-events-none flex size-(--tile) items-center justify-center rounded-[30%] bg-white shadow-[0_6px_14px_var(--glow)]"
        >
          <SectorIcon :name="s.icon" :color="s.colors.base" :size="Math.max(12, Math.round(sizes[i] * 0.2))" />
        </span>
        <span
          class="pointer-events-none font-display text-(length:--count-size) leading-none font-extrabold"
          :class="solid ? 'text-white' : 'text-(--ink)'"
        >
          {{ s.count }}
        </span>
        <span
          class="pointer-events-none absolute top-[calc(100%+12px)] left-1/2 -translate-x-1/2 rounded-full px-[9px] py-[3px] text-[11px] leading-[normal] font-semibold tracking-[0.05em] whitespace-nowrap text-(--ink) uppercase"
          :class="{ 'bg-white': i === active }"
        >
          {{ s.name }}
        </span>
      </button>
    </div>
    <p class="sr-only" aria-live="polite">{{ liveText }}</p>
  </div>
</template>
