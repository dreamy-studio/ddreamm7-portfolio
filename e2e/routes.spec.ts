import { test, expect } from './fixtures'

const routes = [
  { path: '/', heading: /hi, i'm/i },
  { path: '/skills', heading: /skills/i },
  { path: '/projects', heading: /projects/i },
  { path: '/projects/dark-forest', heading: /project alpha/i },
  { path: '/experience', heading: /experience/i },
  { path: '/contact', heading: /contact/i },
  { path: '/es', heading: /hola, soy/i },
  { path: '/es/skills', heading: /habilidades/i },
  { path: '/es/projects', heading: /proyectos/i },
  { path: '/es/projects/dark-forest', heading: /proyecto alpha/i },
  { path: '/es/experience', heading: /experiencia/i },
  { path: '/es/contact', heading: /contacto/i },
]

for (const route of routes) {
  test(`${route.path} loads directly`, async ({ page }) => {
    await page.goto(route.path)
    await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
    await expect(page.locator('main')).toBeVisible()
  })
}

test('unknown slug renders 404 without redirecting', async ({ page }) => {
  await page.goto('/projects/nope')
  await expect(page.getByRole('heading', { name: /404/ })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/projects/nope')
})

test('unknown path renders 404', async ({ page }) => {
  await page.goto('/this/does/not/exist')
  await expect(page.getByRole('heading', { name: /404/ })).toBeVisible()
})

test('projects grid lists every project', async ({ page }) => {
  await page.goto('/projects')
  await expect(page.getByTestId('project-card')).toHaveCount(5)
})

test('unknown paths answer 404, not 200', async ({ page }) => {
  const response = await page.goto('/definitely-not-a-route')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('404')
})

test('every real route answers 200', async ({ page }) => {
  for (const path of ['/', '/skills', '/es', '/es/projects', '/es/projects/dark-forest']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
  }
})
