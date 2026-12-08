# Sector Landscape — 360° globe (Vue 3 + TypeScript)

A standalone test of the "Where startups are clustering" section: sector bubbles on a globe
you can spin in any direction, with a detail card for the sector at the front.

## Run it

You need **Node.js 18 or newer** (check with `node -v`).

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).

`npm run build` type-checks and makes a production build in `dist/`.

## What to try

- Drag or flick the globe in any direction. It coasts, then eases the nearest sector to the front.
- Tap or click a bubble to turn it to the front.
- Click the globe, then use the arrow keys (Home / End jump to the first / last sector).
- Swipe sideways on a trackpad. Vertical scrolling still scrolls the page.
- Leave it alone for 3 seconds and it drifts by itself, with each bubble floating on its own path.
- Turn on "Reduce motion" in your OS settings: the drift, floating and glow stop.
- Make the window narrow: the globe scales down and the card moves underneath.

## Design options

The test page has a switch above the section to compare three designs. The choice is kept
in the URL (`?option=1`, `?option=2` or `?option=3`), so a link opens a specific option.

| | Option 1 | Option 2 (default) | Option 3 |
|---|---|---|---|
| Name in switch | Option 1 | Option 2 | Option 3 |
| maxBubble (px) | 150 | 138 | 138 |
| minBubble (px) | 54 | 50 | 50 |
| Globe radius (px) | 228 | 224 | 224 |
| Background bubbles | 0 | 30 | 30 |
| Bubble fill | current glassy gradient | current glassy gradient | solid colour |

In Option 3 each bubble's fill is the sector's `base` colour mixed toward `ink` just enough
for white text to reach a 3:1 contrast ratio (`solidFill` in `src/lib/color.ts`).

**The switch in `App.vue` is for review only and should not be shipped.** The section ships
with whichever option is chosen, set via the props on `<SectorLandscape>` (values in
`src/data/design-options.ts`).

## Files

```
src/
  components/
    SectorLandscape.vue   whole section: heading, period filter, globe + card
    SectorGlobe.vue       the spinnable globe (all motion and input lives here)
    SectorCard.vue        the detail card
    SectorIcon.vue        stroke icons
    sector-icons.ts       icon paths (swap for the project's icon set)
  data/sectors.ts         Sector type + SAMPLE data (replace with the API)
  data/design-options.ts  the three review options (review only)
  lib/globe-math.ts       small 3D math helpers (no dependencies)
  lib/color.ts            contrast / solid-fill colour helpers
```

## Integrating into the real project

1. Copy `src/components`, `src/lib` and `src/data/sectors.ts` (keep the `Sector` type, drop `SAMPLE_SECTORS`).
2. Render `<SectorLandscape :sectors="sectors" @period-change="loadSectors" />` with data from the API.
3. The section needs the Inter and Plus Jakarta Sans fonts (see `index.html`), or swap them for the project's fonts.
4. No extra npm packages are needed. It uses only Vue.

### Data the component expects

```ts
interface Sector {
  key: string                 // stable id, e.g. "fintech"
  name: string                // "Fintech"
  count: number               // active startups. Drives bubble size and the share %
  icon: SectorIconName        // one of the keys in sector-icons.ts
  colors: { base: string; ink: string; tint: string } // 6-digit hex
  description: string
  logos?: string[]            // optional logo URLs for the avatar row
  href?: string               // "Explore Startup" link
}
```

Bubble **area** is proportional to `count`, so a sector with twice the startups gets twice the
area. Ecosystem share is calculated from the counts (one decimal place), so it can't drift out
of sync with the numbers.

### Tunable props on `<SectorGlobe>`

| Prop | Default | What it does |
|---|---|---|
| `maxBubble` | 138 | Diameter (px) of the largest sector's bubble |
| `minBubble` | 50 | Smallest bubble diameter (px), keeps small sectors tappable |
| `idleSpeed` | 3 | Idle drift, degrees per second |
| `idleDelay` | 3000 | ms of no interaction before the drift resumes |
| `backgroundCount` | 30 | Decorative background bubbles |
| `radius` | 224 | Globe radius (px) on the 640px stage |
| `solid` | false | Solid colour bubbles with a white count instead of the glassy gradient |

`<SectorLandscape>` accepts `maxBubble`, `minBubble`, `radius`, `backgroundCount` and `solid`
and passes them to the globe.

It also exposes `focus(index)`, `next()` and `prev()` through a template ref, and emits
`change(index)` when a different sector reaches the front.

### Performance notes

- One `requestAnimationFrame` loop writes transforms directly to the elements. Vue does not
  re-render every frame. Only the card re-renders, when the front sector changes.
- The loop stops when the section scrolls off-screen or the tab is hidden.
- Everything animates with `transform` and `opacity` only.

## Still open (decide before production)

- **Mobile interaction.** On phones the globe takes the whole width and dragging it blocks
  page scrolling over that area. Consider a tap-to-activate state or a simpler swipe row
  on small screens.
- **The card changes while the globe drifts** (whichever bubble is at the front). If users
  find that distracting, keep the card fixed during idle drift and only update it after a
  drag or tap.
- **Real data:** logos, descriptions and the period filter (`period-change` event) need the API.
- All figures in `SAMPLE_SECTORS` are placeholders except Edu & Social (22).
