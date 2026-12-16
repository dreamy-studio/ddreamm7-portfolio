import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SRC = path.join(ROOT, 'src')
const TOKENS = path.join(SRC, 'styles/tokens.css')

const COLOR_HEX = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g
const COLOR_FN = /\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/g
const ARBITRARY_COLOR = /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|shadow)-\[[^\]]*(?:#|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(|var\(--)[^\]]*\]/g
const CTP_UTIL = /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|shadow)-ctp-[a-z0-9-]+\b/g
const ACCENT_TEXT = /\b(?:text|fill|stroke)-(?:primary|accent)(?![\w-])/g

const REQUIRED_ROLES = [
  '--md-sys-color-primary',
  '--md-sys-color-on-primary',
  '--md-sys-color-primary-container',
  '--md-sys-color-on-primary-container',
  '--md-sys-color-secondary',
  '--md-sys-color-on-secondary',
  '--md-sys-color-secondary-container',
  '--md-sys-color-on-secondary-container',
  '--md-sys-color-tertiary',
  '--md-sys-color-on-tertiary',
  '--md-sys-color-tertiary-container',
  '--md-sys-color-on-tertiary-container',
  '--md-sys-color-error',
  '--md-sys-color-on-error',
  '--md-sys-color-error-container',
  '--md-sys-color-on-error-container',
  '--md-sys-color-surface',
  '--md-sys-color-on-surface',
  '--md-sys-color-surface-variant',
  '--md-sys-color-on-surface-variant',
  '--md-sys-color-surface-container-lowest',
  '--md-sys-color-surface-container-low',
  '--md-sys-color-surface-container',
  '--md-sys-color-surface-container-high',
  '--md-sys-color-surface-container-highest',
  '--md-sys-color-outline',
  '--md-sys-color-outline-variant',
  '--md-sys-color-scrim',
]

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(vue|ts|css)$/.test(entry.name)) out.push(full)
  }
  return out
}

function rel(file: string) {
  return path.relative(ROOT, file)
}

function lines(content: string) {
  return content.split(/\r?\n/)
}

function pushMatches(
  errors: string[],
  file: string,
  content: string,
  re: RegExp,
  message: string,
) {
  const ls = lines(content)
  for (let i = 0; i < ls.length; i++) {
    const line = ls[i] ?? ''
    re.lastIndex = 0
    if (re.test(line)) {
      errors.push(`${rel(file)}:${i + 1} ${message}: ${line.trim()}`)
    }
  }
}

const errors: string[] = []
const files = walk(SRC).filter((f) => path.resolve(f) !== path.resolve(TOKENS))

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8')
  pushMatches(errors, file, content, COLOR_HEX, 'raw hex color')
  pushMatches(errors, file, content, COLOR_FN, 'raw color function')
  pushMatches(errors, file, content, ARBITRARY_COLOR, 'Tailwind arbitrary color utility')

  const inComponents = rel(file).startsWith('src/components/') || rel(file).startsWith('src/views/') || rel(file) === 'src/App.vue'
  if (inComponents) {
    pushMatches(errors, file, content, CTP_UTIL, 'Catppuccin palette utility (use role token)')
    pushMatches(errors, file, content, ACCENT_TEXT, 'accent used as text/icon color (decoration only)')
  }
}

const tokens = fs.readFileSync(TOKENS, 'utf8')
for (const role of REQUIRED_ROLES) {
  const re = new RegExp(`^\\s*${role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`, 'gm')
  const count = (tokens.match(re) ?? []).length
  // Defined once in :root and once in .latte override.
  if (count < 2) errors.push(`${rel(TOKENS)} missing required role ${role} (expected in :root and .latte)`)
}

if (errors.length > 0) {
  console.error('Style token guard failed:')
  for (const err of errors) console.error(`- ${err}`)
  process.exit(1)
}

console.log(`Style token guard passed (${files.length} files checked).`)
