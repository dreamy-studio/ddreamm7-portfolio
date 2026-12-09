import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'

export interface NavSection {
  key: string
  to: RouteLocationRaw
}

/** The five header/footer destinations, shared so the desktop nav, the mobile
 *  panel and the footer cannot drift apart. */
export const NAV_SECTIONS: readonly NavSection[] = [
  { to: { name: 'home', hash: '#about' }, key: 'about' },
  { to: { name: 'skills' }, key: 'skills' },
  { to: { name: 'projects' }, key: 'projects' },
  { to: { name: 'experience' }, key: 'experience' },
  { to: { name: 'contact' }, key: 'contact' },
]

/**
 * `about` is a hash target on the deck rather than a route of its own, so it is
 * current only through `useActiveSection`; a project detail page belongs to the
 * Projects entry.
 */
export function isNavItemCurrent(
  route: RouteLocationNormalizedLoaded,
  key: string,
  activeSection?: string,
): boolean {
  if (route.name === key) return true
  if (key === 'about' && route.name === 'home' && activeSection === 'about') return true
  if (key === 'projects' && route.name === 'project') return true
  return false
}
