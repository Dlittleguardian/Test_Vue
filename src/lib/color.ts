/** Small colour helpers (no dependencies). Colours are 6-digit hex, e.g. "#F7862A". */

type RGB = [number, number, number]

function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}

function rgbToHex(rgb: RGB): string {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

/** WCAG 2.x relative luminance (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Linear mix in sRGB: t = 0 gives `a`, t = 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return rgbToHex(ca.map((c, i) => c + (cb[i] - c) * t) as RGB)
}

const fillCache = new Map<string, string>()

/**
 * Solid bubble fill for a sector: start at `base` and step toward `ink` (t = 0, 0.05 … 1)
 * until white text on it reaches a 3:1 contrast ratio. Falls back to `ink`. Cached.
 */
export function solidFill(base: string, ink: string): string {
  const key = `${base}|${ink}`
  const cached = fillCache.get(key)
  if (cached) return cached
  let fill = ink
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(base, ink, step / 20)
    if (contrastRatio('#FFFFFF', candidate) >= 3) { fill = candidate; break }
  }
  fillCache.set(key, fill)
  return fill
}
