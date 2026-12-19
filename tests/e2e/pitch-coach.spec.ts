import { expect, test } from '@playwright/test'

type PitchFixture = {
  requests: number
  tone?: OscillatorNode
  track?: MediaStreamTrack
  resolve?: () => void
}
declare global {
  interface Window {
    pitchFixture: PitchFixture
  }
}

test.beforeEach(async ({ page }) => {
  // A local oscillator stands in for the microphone. Never touch host audio devices.
  await page.addInitScript(() => {
    const fixture: PitchFixture = { requests: 0 }
    window.pitchFixture = fixture
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      configurable: true,
      value: (_constraints: MediaStreamConstraints) => {
        fixture.requests++
        const context = new AudioContext()
        void context.resume()
        const oscillator = context.createOscillator()
        oscillator.frequency.value = 261.63
        const output = context.createMediaStreamDestination()
        oscillator.connect(output)
        oscillator.start()
        const [track] = output.stream.getAudioTracks()
        fixture.tone = oscillator
        fixture.track = track
        const stop = track!.stop.bind(track)
        track!.stop = () => {
          stop()
          oscillator.stop()
          void context.close()
        }
        return new Promise<MediaStream>((resolve) => {
          fixture.resolve = () => resolve(output.stream)
        })
      },
    })
  })
})

test('tracks a selected swara from quiet in-app synthetic audio and stops on exit', async ({ page }) => {
  await page.goto('/knowledge/learn')
  await page.getByRole('link', { name: 'Open Pitch Coach' }).click()
  await expect(page.getByRole('heading', { name: 'Pitch Coach' })).toBeVisible()
  expect(await page.evaluate(() => window.pitchFixture.requests)).toBe(0)

  await page.getByRole('button', { name: 'Choose manually' }).click()
  await page.getByRole('button', { name: 'Play reference tone' }).click()
  await expect(page.getByRole('button', { name: 'Start microphone' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Start microphone' })).toBeEnabled()
  expect(await page.evaluate(() => window.pitchFixture.requests)).toBe(0)
  await page.getByRole('button', { name: 'Start microphone' }).click()
  await expect(page.getByText('Waiting for microphone permission…')).toBeVisible()
  await page.evaluate(() => window.pitchFixture.resolve?.())
  await expect(page.getByText('In tune', { exact: true })).toBeVisible()

  await page.getByLabel('Target swara').selectOption('2')
  await expect(page.getByText('Too low', { exact: true })).toBeVisible()
  await page.getByLabel('Choose your Sa (tonic)').selectOption('57')
  await page.getByLabel('Target swara').selectOption('0')
  await expect(page.getByText('Too high', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Back to Learn' }).click()
  await expect(page.getByRole('link', { name: 'Open Pitch Coach' })).toBeVisible()
  expect(await page.evaluate(() => window.pitchFixture.track?.readyState)).toBe('ended')
})

test('cancelling pending permission stops the stream as soon as it arrives', async ({ page }) => {
  await page.goto('/knowledge/learn/pitch')
  await page.getByRole('button', { name: 'Start microphone' }).click()
  await page.getByRole('button', { name: 'Cancel microphone request' }).click()
  await page.evaluate(() => window.pitchFixture.resolve?.())
  await expect.poll(() => page.evaluate(() => window.pitchFixture.track?.readyState)).toBe('ended')
  await expect(page.getByText('Not listening', { exact: true })).toBeVisible()
})

test('suggests, verifies and saves a tonic only after comfort confirmation', async ({ page }) => {
  await page.goto('/knowledge/learn/pitch')
  for (const [i, hz] of [220, 220, 329.63].entries()) {
    await page.getByRole('button', { name: 'Start microphone' }).click()
    await expect.poll(() => page.evaluate(() => window.pitchFixture.requests)).toBe(i + 1)
    await page.evaluate((value) => {
      window.pitchFixture.tone!.frequency.value = value
      window.pitchFixture.resolve!()
    }, hz)
    await expect.poll(() => page.evaluate(() => window.pitchFixture.track?.readyState)).toBe('ended')
  }
  await page.getByRole('button', { name: 'Comfortable · Save Sa' }).click()
  await expect(page.getByLabel('Choose your Sa (tonic)')).toHaveValue('57')
  await page.reload()
  await page.getByRole('button', { name: 'Use saved Sa' }).click()
  await expect(page.getByLabel('Choose your Sa (tonic)')).toHaveValue('57')
  await expect(page.getByText(/A3–B3–A3/)).toBeVisible()
  await page.getByText('Play Small Steps in my key').click()
  await expect(page.getByText(/fret 2 and play/)).toContainText('A–D–A–A')
})

test('mobile tonic check allows a lower key and never confirms an incorrect repeat', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/knowledge/learn/pitch')
  const listen = async (n: number) => {
    await page.getByRole('button', { name: 'Start microphone' }).click()
    await expect.poll(() => page.evaluate(() => window.pitchFixture.requests)).toBe(n)
    await page.evaluate(() => window.pitchFixture.resolve!())
  }
  await listen(1)
  await page.getByRole('button', { name: 'Lower Sa' }).click()
  await expect(page.getByRole('heading', { name: /Match Sa · B3/ })).toBeVisible()
  await listen(2)
  await expect(page.getByText('Too high', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Stop microphone' }).click()
  await expect(page.getByRole('button', { name: /Save Sa/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Retest my Sa' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
