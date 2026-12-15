import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { ogImagePath } from '../src/seo/og-image.ts'
import { pickAccent, renderOgSvg } from './og/template.ts'

const DIST = 'dist'
const FONTS = ['assets/fonts/Inter-Regular.ttf', 'assets/fonts/Inter-Bold.ttf']

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return htmlFiles(full)
    return entry.name.endsWith('.html') ? [full] : []
  })
}

function decodeEntities(value: string): string {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function metaContent(html: string, property: string): string | undefined {
  const patterns = [
    new RegExp(`<meta[^>]+property="${property}"[^>]+content="([^"]*)"`, 'i'),
    new RegExp(`<meta[^>]+content="([^"]*)"[^>]+property="${property}"`, 'i'),
    new RegExp(`<meta[^>]+name="${property}"[^>]+content="([^"]*)"`, 'i'),
    new RegExp(`<meta[^>]+content="([^"]*)"[^>]+name="${property}"`, 'i'),
  ]
  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match?.[1]) return decodeEntities(match[1])
  }
  return undefined
}

function titleOf(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i)
  return match?.[1] ? decodeEntities(match[1]).trim() : undefined
}

function stripSiteSuffix(title: string, siteName: string): string {
  const suffixes = [` — ${siteName}`, ` - ${siteName}`]
  for (const suffix of suffixes) {
    if (title.endsWith(suffix)) return title.slice(0, -suffix.length).trim()
  }
  return title
}

function routePathFromFile(file: string): string {
  const rel = relative(DIST, file).replace(/\\/g, '/')
  if (rel === 'index.html') return '/'
  return `/${rel.replace(/\.html$/, '')}`
}

const pages = htmlFiles(DIST)
  .filter((file) => !/404\.html$/.test(file))
  .sort()

for (const file of pages) {
  const html = readFileSync(file, 'utf8')
  const routePath = routePathFromFile(file)
  const title = titleOf(html)
  const subtitle = metaContent(html, 'og:image:alt')
  const pageUrl = metaContent(html, 'og:url')
  const siteName = metaContent(html, 'og:site_name')

  if (!title || !subtitle || !pageUrl || !siteName) {
    throw new Error(
      `Missing OG metadata for ${file} (title=${String(title)} subtitle=${String(subtitle)} url=${String(pageUrl)} siteName=${String(siteName)})`,
    )
  }

  const [accent, secondary] = pickAccent(routePath)
  const svg = renderOgSvg({
    title: stripSiteSuffix(title, siteName),
    subtitle,
    siteName,
    accent,
    secondary,
  })

  const out = join(DIST, ogImagePath(routePath))
  mkdirSync(dirname(out), { recursive: true })
  const png = new Resvg(svg, {
    font: {
      loadSystemFonts: false,
      fontFiles: FONTS,
      defaultFontFamily: 'Inter',
    },
  })
    .render()
    .asPng()
  writeFileSync(out, png)
}

console.log(`${pages.length} og cards`)
