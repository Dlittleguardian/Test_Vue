/**
 * Stroke icons on a 24×24 grid (paths only, stroke = currentColor).
 * Swap these for the project's own icon set if it has sector icons.
 */
export const SECTOR_ICONS = {
  fintech: ['M3 21h18', 'M6 18v-7', 'M10 18v-7', 'M14 18v-7', 'M18 18v-7', 'M12 3l8 5H4z'],
  saas: ['M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z'],
  agri: [
    'M7 20h10', 'M12 20v-9',
    'M12 11c0-3 2-5 6-5 0 3-2 5-6 5Z',
    'M12 13c0-2.5-1.8-4.5-5.5-4.5 0 2.5 1.8 4.5 5.5 4.5Z',
  ],
  ai: [
    'M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z',
    'M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
  ],
  edu: ['M22 10 12 5 2 10l10 5 10-5z', 'M6 12v5c3 2.5 9 2.5 12 0v-5', 'M22 10v5'],
  ecom: ['M6 3 3 7v13a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7l-3-4Z', 'M3 7h18', 'M16 11a4 4 0 0 1-8 0'],
  logi: [
    'M14 17V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v11h2', 'M14 9h4l4 4v4h-2', 'M9 17h6',
    'M4.5 17.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M15.5 17.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
  ],
  health: [
    'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z',
    'M3.5 12H9l1.5-2.5 2.5 5 1.5-2.5h6',
  ],
  media: ['M3 11l16-6v14L3 13z', 'M11.6 16.8a3 3 0 1 1-5.8-1.6'],
  other: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M3 14h7v7H3z', 'M14 14h7v7h-7z'],
} as const

export type SectorIconName = keyof typeof SECTOR_ICONS
