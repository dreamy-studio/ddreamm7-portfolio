export interface OgCardInput {
  title: string
  subtitle: string
  siteName: string
  accent: string
  secondary: string
}

const ACCENTS: [string, string][] = [
  ['#cba6f7', '#7c3aed'],
  ['#94e2d5', '#209fb5'],
  ['#fab387', '#fe640b'],
  ['#a6e3a1', '#40a02b'],
  ['#f5c2e7', '#ea76cb'],
]

export function pickAccent(routePath: string): [string, string] {
  let hash = 0
  for (let i = 0; i < routePath.length; i++) hash = (hash * 31 + routePath.charCodeAt(i)) >>> 0
  return ACCENTS[hash % ACCENTS.length]
}

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function wrapTitle(title: string, maxChars = 18, maxLines = 2): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (line && next.length > maxChars && lines.length < maxLines - 1) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const head = lines.slice(0, maxLines - 1)
    const tail = lines.slice(maxLines - 1).join(' ')
    return [...head, tail]
  }
  return lines.length ? lines : [title]
}

export function renderOgSvg(input: OgCardInput): string {
  const titleLines = wrapTitle(input.title)
  const titleSize = titleLines.some((l) => l.length > 22) ? 72 : 84
  const titleY = 250
  const titleLineHeight = Math.round(titleSize * 1.15)
  const titleTspans = titleLines
    .map((line, i) => `<tspan x="96" dy="${i === 0 ? 0 : titleLineHeight}">${esc(line)}</tspan>`)
    .join('')

  const subtitleY = titleY + titleLineHeight * (titleLines.length - 1) + 64

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img">
  <defs>
    <linearGradient id="band" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${input.accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${input.secondary}" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="line" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${input.accent}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${input.secondary}" stop-opacity="0.4"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#1e1e2e"/>
  <path d="M0 630 L0 320 L520 0 L1200 0 L1200 630 Z" fill="url(#band)"/>
  <circle cx="1010" cy="170" r="220" fill="${input.accent}" fill-opacity="0.07"/>
  <circle cx="1080" cy="470" r="160" fill="${input.secondary}" fill-opacity="0.06"/>
  <rect x="40" y="40" width="1120" height="550" rx="18" fill="none" stroke="#313244" stroke-width="1"/>
  <rect x="96" y="88" width="120" height="6" rx="3" fill="url(#line)"/>
  <text x="96" y="${titleY}" font-family="Inter" font-weight="700" font-size="${titleSize}" fill="#cdd6f4" letter-spacing="-1">${titleTspans}</text>
  <text x="96" y="${subtitleY}" font-family="Inter" font-weight="400" font-size="34" fill="#a6adc8">${esc(input.subtitle)}</text>
  <text x="96" y="548" font-family="Inter" font-weight="400" font-size="26" fill="#6c7086">${esc(input.siteName)}</text>
</svg>`
}
