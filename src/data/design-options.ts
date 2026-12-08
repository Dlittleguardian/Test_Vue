/**
 * Design options for review. The switch in App.vue that picks between them is a review
 * tool only: the shipped section uses whichever option is chosen, set via props.
 */

export type DesignOptionId = '1' | '2' | '3'

export interface DesignOption {
  label: string
  /** Diameter (px) of the largest sector's bubble. */
  maxBubble: number
  /** Smallest bubble diameter (px). */
  minBubble: number
  /** Globe radius (px). */
  radius: number
  /** Decorative background bubbles. */
  backgroundCount: number
  /** Solid colour fill instead of the glassy gradient. */
  solid: boolean
}

export const DESIGN_OPTIONS: Record<DesignOptionId, DesignOption> = {
  '1': { label: 'Option 1', maxBubble: 150, minBubble: 54, radius: 228, backgroundCount: 0, solid: false },
  '2': { label: 'Option 2', maxBubble: 138, minBubble: 50, radius: 224, backgroundCount: 30, solid: false },
  '3': { label: 'Option 3', maxBubble: 138, minBubble: 50, radius: 224, backgroundCount: 30, solid: true },
}

export const DEFAULT_DESIGN_OPTION: DesignOptionId = '2'

export const DESIGN_OPTION_IDS = Object.keys(DESIGN_OPTIONS) as DesignOptionId[]

export function isDesignOptionId(value: unknown): value is DesignOptionId {
  return typeof value === 'string' && value in DESIGN_OPTIONS
}
