import { test, expect } from './fixtures'

const slugs = ['dark-forest', 'neon-runner', 'voxel-shooter', 'pixel-art-tool', 'terra-gen'] as const

test('status labels match the data', async ({ page }) => {
  await page.goto('/projects')
  const cards = page.getByTestId('project-card')
  await expect(cards).toHaveCount(5)

  const wip = page.locator('[data-testid="project-status"][data-status="wip"]')
  const concepts = page.locator('[data-testid="project-status"][data-status="concept"]')
  await expect(wip).toHaveCount(1)
  await expect(wip).toHaveText('In development')
  await expect(concepts).toHaveCount(4)
  await expect(concepts).toHaveText(['Concept', 'Concept', 'Concept', 'Concept'])

  await expect(cards.first().locator('[data-testid="project-status"][data-status="wip"]')).toHaveCount(1)
  await expect(cards.first().getByRole('heading', { level: 3 })).toHaveText(/dark forest/i)
})

test('no outbound project links exist today', async ({ page }) => {
  await page.goto('/projects')
  const cards = page.getByTestId('project-card')
  const count = await cards.count()
  for (let i = 0; i < count; i++) {
    await expect(cards.nth(i).locator('a[href^="http"]')).toHaveCount(0)
  }

  for (const slug of slugs) {
    await page.goto(`/projects/${slug}`)
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0)
  }
})

test('the in-development entry reads as unfinished', async ({ page }) => {
  await page.goto('/projects/dark-forest')
  await expect(page.locator('[data-testid="project-status"][data-status="wip"]')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: /next steps/i })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /highlights/i })).toHaveCount(0)
  await expect(page.getByText(/^Stack$/)).toHaveCount(0)
  await expect(page.locator('a[target="_blank"]')).toHaveCount(0)
})

test('every project page has one h1 and a captioned screenshot grid', async ({ page }) => {
  for (const slug of slugs) {
    await page.goto(`/projects/${slug}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 2, name: /screenshots|capturas/i })).toBeVisible()

    const figures = page.locator('figure')
    const figureCount = await figures.count()
    expect(figureCount).toBeGreaterThanOrEqual(2)

    for (let i = 0; i < figureCount; i++) {
      const caption = figures.nth(i).locator('figcaption')
      await expect(caption).toHaveCount(1)
      const text = (await caption.textContent())?.trim() ?? ''
      expect(text.length).toBeGreaterThan(0)
    }
  }
})

test('every card link resolves', async ({ page }) => {
  await page.goto('/projects')
  const hrefs = await page.locator('[data-testid="project-card"] h3 a').evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).getAttribute('href')).filter(Boolean),
  )
  expect(hrefs).toHaveLength(5)
  for (const href of hrefs) {
    const response = await page.request.get(href as string)
    expect(response.status(), href as string).toBe(200)
  }
})

test('sharing cards are announced and resolvable', async ({ page, baseURL }) => {
  const paths = ['/', '/projects/dark-forest', '/es/projects/dark-forest', '/es']
  for (const path of paths) {
    await page.goto(path)
    const ogImage = page.locator('meta[property="og:image"]')
    const imageUrl = await ogImage.getAttribute('content')
    expect(imageUrl, `${path} og:image`).toMatch(/^https:\/\//)
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200')
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630')

    const url = new URL(imageUrl as string)
    const localUrl = new URL(url.pathname + url.search, baseURL)
    const response = await page.request.get(localUrl.toString())
    expect(response.status(), `${path} -> ${localUrl.toString()}`).toBe(200)
    expect(response.headers()['content-type']).toContain('image/png')
    const body = await response.body()
    expect(body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  }

  const notFound = await page.request.get('/definitely-not-a-route')
  const html = await notFound.text()
  expect(html).not.toContain('property="og:image"')
  expect(html).not.toContain('summary_large_image')
})

test('spanish pages get a spanish card', async ({ page }) => {
  await page.goto('/projects/dark-forest')
  const enImage = await page.locator('meta[property="og:image"]').getAttribute('content')
  const enAlt = await page.locator('meta[property="og:image:alt"]').getAttribute('content')

  await page.goto('/es/projects/dark-forest')
  const esImage = await page.locator('meta[property="og:image"]').getAttribute('content')
  const esAlt = await page.locator('meta[property="og:image:alt"]').getAttribute('content')

  expect(esImage).toMatch(/\/og\/es\/projects\/dark-forest\.png$/)
  expect(enImage).toMatch(/\/og\/projects\/dark-forest\.png$/)
  expect(esAlt).not.toBe(enAlt)
})
