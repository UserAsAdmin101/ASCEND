import { expect, test } from '@playwright/test'
import { openSeeded, SEED_TODAY, watchForErrors } from './seed'

/** A card's due date is pulled into today so the review flow can be checked on the pinned day. */
async function makeDueToday(page: import('@playwright/test').Page, checkId: string) {
  await page.evaluate(
    async ({ lessonId, checkId, today }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('ascend')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('reviewCards', 'readwrite')
        const store = tx.objectStore('reviewCards')
        const cursor = store.openCursor()
        cursor.onsuccess = () => {
          const c = cursor.result
          if (!c) return
          const row = c.value as { lessonId: string; checkId: string; dueDate: string }
          if (row.lessonId === lessonId && row.checkId === checkId) c.update({ ...row, dueDate: today })
          c.continue()
        }
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    { lessonId: 'guitar/open-chords/c-major', checkId, today: SEED_TODAY },
  )
}

test('a lesson becomes review cards, and a due card can be reviewed', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)

  await page.goto('/knowledge/learn')
  await expect(page.getByRole('heading', { name: 'Subjects' })).toBeVisible()
  await page.getByRole('link', { name: /Guitar/ }).click()
  await expect(page.getByRole('heading', { name: 'Guitar', level: 2 })).toBeVisible()
  await page.getByRole('link', { name: /The C major chord/ }).click()
  await expect(page.getByRole('heading', { name: 'The C major chord', level: 2 })).toBeVisible()

  // q1 right, q2 wrong, q3 right
  await page.getByRole('radio', { name: 'String 6, the low E' }).check()
  await expect(page.getByText('Right. The lowest note of the chord is C on string 5')).toBeVisible()
  await page.getByRole('textbox').fill('E G C')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText(/Not yet\. A major chord is the root/)).toBeVisible()
  await page.getByRole('radio', { name: '3rd fret' }).check()
  await page.getByRole('button', { name: 'Finish lesson', exact: true }).click()
  await expect(page.getByText('3 review cards scheduled')).toBeVisible()

  await expect
    .poll(async () => {
      const statuses = await page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('ascend')
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
        const rows = await new Promise<Array<{ checkId: string; step: number; dueDate: string }>>((resolve) => {
          const request = db.transaction('reviewCards').objectStore('reviewCards').getAll()
          request.onsuccess = () => resolve(request.result)
        })
        db.close()
        return rows.map((r) => `${r.checkId}:${r.step}:${r.dueDate}`).sort()
      })
      return statuses
    })
    .toEqual(['q1:1:2026-12-10', 'q2:0:2026-12-08', 'q3:1:2026-12-10'])

  await makeDueToday(page, 'q2')
  await page.goto('/dashboard')
  await expect(page.getByRole('link', { name: '1', exact: true })).toBeVisible()
  await page.goto('/knowledge/learn/review')
  await expect(page.getByText('Review 1 of 1')).toBeVisible()
  await page.getByRole('textbox').fill('C E G')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText(/^Right\./)).toBeVisible()
  await page.getByRole('button', { name: 'Good · 3' }).click()
  await expect(page.getByRole('heading', { name: 'Session done' })).toBeVisible()
  await expect(page.getByText('1 card reviewed · 1 right')).toBeVisible()

  expect(errors).toEqual([])
})
