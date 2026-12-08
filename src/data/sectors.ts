import type { SectorIconName } from '../components/sector-icons'

export interface SectorColors {
  /** Main sector colour: bubble border, icon, glow. */
  base: string
  /** Darker shade of base, used for text so it stays readable on the tint. */
  ink: string
  /** Light background tint. */
  tint: string
}

export interface Sector {
  key: string
  name: string
  /** Number of active, registered startups in this sector. Drives bubble size. */
  count: number
  icon: SectorIconName
  colors: SectorColors
  description: string
  /** Optional logo image URLs for the avatar row on the card. Falls back to initials. */
  logos?: string[]
  /** Where "Explore Startup" goes. */
  href?: string
}

/** Share of the whole ecosystem, one decimal place (e.g. 9.4). */
export function shareOf(sector: Sector, all: Sector[]): number {
  const total = all.reduce((sum, s) => sum + s.count, 0)
  return total ? Math.round((sector.count / total) * 1000) / 10 : 0
}

/**
 * SAMPLE DATA — every figure except Edu & Social (22) is a placeholder.
 * Replace with the real API response before review.
 */
export const SAMPLE_SECTORS: Sector[] = [
  {
    key: 'fintech', name: 'Fintech', count: 50, icon: 'fintech',
    colors: { base: '#F7862A', ink: '#B9560C', tint: '#FFE6CF' },
    description: 'Strong demand for digital finance drives mobile payments, digital lending and wallets. Development partners and investors catalyse early-stage growth.',
  },
  {
    key: 'saas', name: 'SaaS', count: 41, icon: 'saas',
    colors: { base: '#A64FD6', ink: '#7E33AA', tint: '#F2E0FB' },
    description: 'Business software for SMEs (accounting, HR, POS and inventory) built for Khmer-speaking teams.',
  },
  {
    key: 'agri', name: 'Agri-tech', count: 32, icon: 'agri',
    colors: { base: '#5FAE3A', ink: '#3D7A20', tint: '#E1F2D5' },
    description: 'Tools that connect farmers with buyers, financing, and weather and crop data.',
  },
  {
    key: 'ai', name: 'AI', count: 29, icon: 'ai',
    colors: { base: '#3B87C2', ink: '#21649B', tint: '#DCEBF7' },
    description: 'Applied AI for Khmer language, document processing and customer service.',
  },
  {
    key: 'edu', name: 'Edu & Social', count: 22, icon: 'edu',
    colors: { base: '#12A8B5', ink: '#0A747E', tint: '#D5F1F4' },
    description: 'Learning platforms, community apps and creator tools for students and young professionals.',
  },
  {
    key: 'ecom', name: 'E-commerce', count: 15, icon: 'ecom',
    colors: { base: '#EE5A7D', ink: '#BE2F54', tint: '#FFDFE6' },
    description: 'Online marketplaces and social-commerce storefronts for local brands.',
  },
  {
    key: 'logi', name: 'Logistics', count: 14, icon: 'logi',
    colors: { base: '#D9A21B', ink: '#8C6506', tint: '#FBEECB' },
    description: 'Delivery, fleet and last-mile services across Phnom Penh and the provinces.',
  },
  {
    key: 'health', name: 'Health-tech', count: 12, icon: 'health',
    colors: { base: '#5A63D8', ink: '#3C44B0', tint: '#E2E4FA' },
    description: 'Telemedicine, pharmacy and clinic-management platforms.',
  },
  {
    key: 'media', name: 'Media & Ads', count: 11, icon: 'media',
    colors: { base: '#E5533D', ink: '#B2321E', tint: '#FDE0D9' },
    description: 'Digital media, ad-tech and content studios.',
  },
  {
    key: 'other', name: 'Other', count: 100, icon: 'other',
    colors: { base: '#8A94A6', ink: '#566074', tint: '#E8EBF0' },
    description: 'Startups outside the main sectors, from clean energy to travel.',
  },
]
