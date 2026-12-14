import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEFAULT_MANIFEST_URL, manifestUrl } from '../../scripts/release-url.mjs'

describe('the update address built into the app', () => {
  it('is the address docs/UPDATES.md publishes, so the two cannot drift', () => {
    const doc = readFileSync(new URL('../../docs/UPDATES.md', import.meta.url), 'utf8')
    const documented = doc.match(/https:\/\/github\.com\/\S+\/releases\/latest\/download\/latest\.json/)
    expect(documented?.[0]).toBe(DEFAULT_MANIFEST_URL)
  })

  it('is a public release asset over https, not the login-gated site', () => {
    expect(DEFAULT_MANIFEST_URL.startsWith('https://github.com/')).toBe(true)
    expect(DEFAULT_MANIFEST_URL.endsWith('/releases/latest/download/latest.json')).toBe(true)
    expect(DEFAULT_MANIFEST_URL).not.toMatch(/vercel/)
  })

  it('gives way to VITE_UPDATE_MANIFEST_URL when the build sets one', () => {
    const custom = 'https://example.com/ascend/latest.json'
    expect(manifestUrl({ VITE_UPDATE_MANIFEST_URL: custom })).toBe(custom)
    expect(manifestUrl({ VITE_UPDATE_MANIFEST_URL: `  ${custom}  ` })).toBe(custom)
  })

  it('falls back to the default when the build sets nothing usable', () => {
    expect(manifestUrl({})).toBe(DEFAULT_MANIFEST_URL)
    expect(manifestUrl({ VITE_UPDATE_MANIFEST_URL: '' })).toBe(DEFAULT_MANIFEST_URL)
    expect(manifestUrl({ VITE_UPDATE_MANIFEST_URL: '   ' })).toBe(DEFAULT_MANIFEST_URL)
  })
})
