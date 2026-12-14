import { readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { resolveSiteUrl } from '../src/seo/site.ts'

const DIST = 'dist'
const site = resolveSiteUrl(process.env.VITE_SITE_URL)

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return htmlFiles(full)
    return entry.name.endsWith('.html') ? [full] : []
  })
}

const urls = htmlFiles(DIST)
  .map((file) => relative(DIST, file).replace(/\\/g, '/'))
  .filter((file) => !/^(?:.*\/)?404\.html$/.test(file))
  .map((file) => (file === 'index.html' ? '/' : `/${file.replace(/\.html$/, '')}`))
  .sort()

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls.map((path) => {
    const base = path.startsWith('/es') ? path.slice(3) || '/' : path
    const en = `${site}${base === '/' ? '' : base}`
    const es = `${site}${base === '/' ? '/es' : `/es${base}`}`
    return `  <url><loc>${site}${path === '/' ? '' : path}</loc>` +
      `<xhtml:link rel="alternate" hreflang="en" href="${en}"/>` +
      `<xhtml:link rel="alternate" hreflang="es" href="${es}"/>` +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${en}"/></url>`
  }),
  '</urlset>',
  '',
].join('\n')

writeFileSync(join(DIST, 'sitemap.xml'), sitemap)
writeFileSync(
  join(DIST, 'robots.txt'),
  ['User-agent: *', 'Allow: /', `Sitemap: ${site}/sitemap.xml`, ''].join('\n'),
)
console.log(`sitemap: ${urls.length} urls`)
