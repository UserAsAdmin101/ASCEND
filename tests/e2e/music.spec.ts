import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('mobile music tools produce sound and release playback on navigation', async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() => {
    const original = AudioContext.prototype.createGain
    const state = { peak: 0, contexts: new Set<AudioContext>() }
    Object.assign(window, { musicProbe: state })
    AudioContext.prototype.createGain = function () {
      const gain = original.call(this)
      if (!state.contexts.has(this)) {
        state.contexts.add(this)
        const a = this.createAnalyser()
        gain.connect(a)
        const f = new Float32Array(a.fftSize)
        const timer = setInterval(() => {
          if (this.state === 'closed') {
            clearInterval(timer)
            return
          }
          a.getFloatTimeDomainData(f)
          state.peak = Math.max(state.peak, ...f)
        }, 25)
      }
      return gain
    }
  })
  await page.goto('/knowledge/learn/guitar/open-chords/g-major')
  await page.getByText('Hear this exercise').click()
  await expect(page.getByLabel('Audio example')).toHaveValue('g-major')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map((v) => v.id)).toEqual([])
  await page.getByLabel('Practice Sa').selectOption('57')
  await expect(page.getByRole('heading', { name: 'Tanpura drone · A3' })).toBeVisible()
  await page.getByLabel('Audio example').selectOption('your-key')
  await expect(page.getByText(/A–D–A–A/)).toBeVisible()
  await page.getByLabel('Audio example').selectOption('g-major')
  await context.setOffline(true)
  for (const label of ['Start click', 'Start drone', 'Play example']) {
    await page.evaluate(() => {
      ;(window as unknown as { musicProbe: { peak: number } }).musicProbe.peak = 0
    })
    await page.getByRole('button', { name: label }).click()
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { musicProbe: { peak: number } }).musicProbe.peak))
      .toBeGreaterThan(0.001)
    if (label !== 'Play example') await page.getByText('Stop all audio').click()
  }
  await context.setOffline(false)
  await page.getByRole('link', { name: 'Back to Learn' }).click()
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...(window as unknown as { musicProbe: { contexts: Set<AudioContext> } }).musicProbe.contexts].every(
          (c) => c.state === 'closed',
        ),
      ),
    )
    .toBe(true)
})
test('guided practice counts active time and saves only after all stages', async ({ page }) => {
  await page.clock.install()
  await page.goto('/knowledge/learn/music?track=singing')
  await expect(page.getByLabel('Practice focus')).toHaveValue('singing')
  for (const [i, ms] of [75000, 150000, 75000].entries()) {
    await page.getByText('Start exercise').click()
    await expect(page.getByText('Pause session')).toBeVisible()
    if (i === 0) {
      await page.clock.fastForward(5000)
      await page.getByText('Pause session').click()
      await page.clock.fastForward(90000)
      await page.getByText('Resume session').click()
    }
    await page.clock.fastForward(ms + 1000)
    await page.getByText(i === 2 ? 'Save session' : 'Next exercise').click()
  }
  await expect(page.getByText(/Session saved/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Completed today · repeating/)).toBeVisible()
})

test('new workshops show chord diagrams and play expressive references inside lessons', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const route of [
    'guitar/f-major/full-f',
    'guitar/lead-and-picking/hammer-pull',
    'singing/ornaments/gamak',
    'singing/voice-skills/vibrato',
    'singing/voice-skills/falsetto',
  ]) {
    await page.goto('/knowledge/learn/' + route)
    if (route.endsWith('full-f'))
      await expect(page.getByRole('img', { name: 'F frets from string six to one 1 3 3 2 1 1' })).toBeVisible()
    await page.getByRole('button', { name: 'Play here' }).click()
    await expect(page.getByText(/Beat 2\//)).toBeVisible()
    await page.getByRole('button', { name: 'Stop playback' }).click()
    await expect(page.getByRole('radio')).toHaveCount(6)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  expect(errors).toEqual([])
})
