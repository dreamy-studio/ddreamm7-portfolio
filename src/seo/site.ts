export const SITE_URL_FALLBACK = 'https://ddreamm7-portfolio.vercel.app'

/** One base for canonical, hreflang, og:url and the sitemap (D13). */
export function resolveSiteUrl(explicit?: string): string {
  return (explicit || SITE_URL_FALLBACK).replace(/\/+$/, '')
}
