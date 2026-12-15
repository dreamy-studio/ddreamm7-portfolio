import type { AccentId } from '@/types'

interface AccentMeta {
  id: AccentId
  /** CSS color for the swatch preview (flavor-aware via Catppuccin variables). */
  color: string
}

export const accents: readonly AccentMeta[] = [
  { id: 'rosewater', color: 'var(--catppuccin-color-rosewater)' },
  { id: 'flamingo', color: 'var(--catppuccin-color-flamingo)' },
  { id: 'pink', color: 'var(--catppuccin-color-pink)' },
  { id: 'mauve', color: 'var(--catppuccin-color-mauve)' },
  { id: 'red', color: 'var(--catppuccin-color-red)' },
  { id: 'maroon', color: 'var(--catppuccin-color-maroon)' },
  { id: 'peach', color: 'var(--catppuccin-color-peach)' },
  { id: 'yellow', color: 'var(--catppuccin-color-yellow)' },
  { id: 'green', color: 'var(--catppuccin-color-green)' },
  { id: 'teal', color: 'var(--catppuccin-color-teal)' },
  { id: 'sky', color: 'var(--catppuccin-color-sky)' },
  { id: 'sapphire', color: 'var(--catppuccin-color-sapphire)' },
  { id: 'blue', color: 'var(--catppuccin-color-blue)' },
  { id: 'lavender', color: 'var(--catppuccin-color-lavender)' },
] as const

export const DEFAULT_ACCENT: AccentId = 'mauve'

export function isAccentId(v: unknown): v is AccentId {
  return typeof v === 'string' && accents.some((a) => a.id === v)
}
