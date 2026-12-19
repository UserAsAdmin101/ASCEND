import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { openSeeded, ROUTES } from './seed'

/**
 * Plan task A3: the axe audit lives in Playwright now, over every route, in light
 * and dark. Any violation fails the build; nothing is suppressed.
 */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

async function auditEveryRoute(page: import('@playwright/test').Page, theme: string) {
  const problems: string[] = []
  for (const route of ROUTES) {
    await page.goto(route)
    await expect(page.locator('#main h1, #main h2').first()).toBeVisible()
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze()
    for (const violation of results.violations) {
      for (const node of violation.nodes) {
        const detail = node.any.map((check) => check.message).join(' | ')
        problems.push(`${theme} ${route}: ${violation.id} on ${node.target.join(' ')} — ${detail}`)
      }
    }
  }
  return problems
}

test('every route has no accessibility violations in light and dark', async ({ page }) => {
  // All listed routes x 2 themes: one axe pass per route, plus navigation. Needs its own budget.
  test.setTimeout(240_000)
  // The section entrance fades in, and the clock is pinned, so the fade would be
  // sampled mid-way. Audit the settled pixels instead: no animation, no transition.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'
      document.head.append(style)
    })
  })
  await openSeeded(page)

  const light = await auditEveryRoute(page, 'light')

  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const dark = await auditEveryRoute(page, 'dark')

  expect([...light, ...dark], `\n${[...light, ...dark].join('\n')}`).toEqual([])
})
