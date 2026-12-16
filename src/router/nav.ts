import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'

export interface NavSection {
  key: string
  to: RouteLocationRaw
}

export const NAV_SECTIONS: readonly NavSection[] = [
  { to: { name: 'home', hash: '#about' }, key: 'about' },
  { to: { name: 'home', hash: '#skills' }, key: 'skills' },
  { to: { name: 'projects' }, key: 'projects' },
  { to: { name: 'home', hash: '#experience' }, key: 'experience' },
  { to: { name: 'home', hash: '#contact' }, key: 'contact' },
]

/**
 * Anchors are current when the home page's active section matches. Projects is
 * also current on a project detail page.
 */
export function isNavItemCurrent(
  route: RouteLocationNormalizedLoaded,
  key: string,
  activeSection?: string,
): boolean {
  if (route.name === 'home' && activeSection === key) return true
  if (route.name === key) return true
  if (key === 'projects' && route.name === 'project') return true
  return false
}
