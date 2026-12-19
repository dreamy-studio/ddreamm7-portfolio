import { test, expect } from './fixtures'

test('html carries prerendered content before scripts run', async ({ page }) => {
  const response = await page.request.get('/projects')
  const html = await response.text()
  const text = html.replace(/<!--[\s\S]*?-->/g, '')
  expect(text).toMatch(/<h1[^>]*>[^<]*Projects/i)
  expect(text).toMatch(/<title>[^<]*Projects/i)
})

test('routes ship distinct translated titles', async ({ page }) => {
  await page.goto('/projects')
  await expect(page).toHaveTitle(/Projects/i)
  await page.goto('/es/projects')
  await expect(page).toHaveTitle(/Proyectos/i)
})

test('canonical follows the URL', async ({ page }) => {
  await page.goto('/es/projects')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/es\/projects$/)
})

test('hreflang alternates point both ways', async ({ page }) => {
  await page.goto('/projects')
  const alternates = page.locator('link[rel="alternate"][hreflang]')
  await expect(alternates).toHaveCount(3)
  await expect(page.locator('link[hreflang="es"]')).toHaveAttribute('href', /\/es\/projects$/)
  await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', /\/projects$/)
})

test('sitemap lists both languages and no 404', async ({ page }) => {
  const xml = await (await page.request.get('/sitemap.xml')).text()
  expect(xml).toContain('<loc>')
  expect(xml).toContain('/es/projects')
  expect(xml).not.toContain('/skills')
  expect(xml).not.toContain('404')
})

test('home page ships Person JSON-LD', async ({ page }) => {
  await page.goto('/')
  const json = await page.locator('script[type="application/ld+json"]').first().textContent()
  expect(JSON.parse(json ?? '{}')['@type']).toBe('Person')
})

test('404 page is noindex and has no canonical or hreflang', async ({ page }) => {
  const response = await page.request.get('/definitely-not-a-route')
  const html = await response.text()
  expect(response.status()).toBe(404)
  expect(html).toContain('noindex')
  expect(html).not.toContain('rel="canonical"')
  expect(html).not.toContain('hreflang=')
})

test('real route keeps canonical and hreflang', async ({ page }) => {
  const response = await page.request.get('/projects')
  const html = await response.text()
  const canonicals = html.match(/rel="canonical"/g) ?? []
  const hreflangs = html.match(/hreflang="/g) ?? []
  expect(canonicals).toHaveLength(1)
  expect(hreflangs).toHaveLength(3)
})

test('no served page still points at the retired host', async ({ page }) => {
  for (const path of ['/', '/es', '/projects', '/es/projects', '/projects/dark-forest']) {
    const html = await (await page.request.get(path)).text()
    expect(html, path).not.toContain('ddreamm7-portfolio.vercel.app')
  }
})

test('canonical host matches the sitemap host', async ({ page }) => {
  const xml = await (await page.request.get('/sitemap.xml')).text()
  const host = xml.match(/<loc>(https?:\/\/[^/<]+)/)?.[1]
  expect(host).toBe('https://dreamystudio.vercel.app')
  const html = await (await page.request.get('/projects')).text()
  const canonical = html.match(/<link[^>]+rel="canonical"[^>]*>/)?.[0] ?? ''
  expect(canonical).toContain(`${host}/projects`)
})
