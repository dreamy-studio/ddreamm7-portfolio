import { test, expect } from './fixtures'

const IDS = ['hero', 'about', 'skills', 'projects', 'experience', 'contact']

for (const path of ['/', '/es']) {
  test(`${path} holds the six sections in order`, async ({ page }) => {
    await page.goto(path)
    const ids = await page.locator('main section[id]').evaluateAll((els) => els.map((el) => el.id))
    expect(ids).toEqual(IDS)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  })
}

test('projects is a capped preview with a way out', async ({ page }) => {
  await page.goto('/')
  const section = page.locator('#projects')
  await expect(section.getByTestId('project-card')).toHaveCount(3)
  await expect(section.getByRole('link', { name: /view all|ver todos/i }))
    .toHaveAttribute('href', '/projects')
})
