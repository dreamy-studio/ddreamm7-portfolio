import { test, expect } from './fixtures'

const routes = [
  { path: '/', heading: /hi, i'm/i },
  { path: '/skills', heading: /skills/i },
  { path: '/projects', heading: /projects/i },
  { path: '/projects/alpha', heading: /project alpha/i },
  { path: '/experience', heading: /experience/i },
  { path: '/contact', heading: /contact/i },
  { path: '/es', heading: /hola, soy/i },
  { path: '/es/skills', heading: /habilidades/i },
  { path: '/es/projects', heading: /proyectos/i },
  { path: '/es/projects/alpha', heading: /proyecto alpha/i },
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
