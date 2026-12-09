import { z } from 'zod'

/**
 * The release manifest (`latest.json`) published next to every build. It is the
 * only thing the app fetches, and the only network call it makes (docs/UPDATES.md).
 *
 * The contract is deliberately tiny and strict: every URL is https, every digest
 * is a lowercase SHA-256, and a version that needs a newer native shell says so
 * with `minNativeVersionCode`. The agent that writes the app cannot verify what
 * these values mean, so the module refuses anything it does not fully understand.
 */

export interface UpdateArtifact {
  url: string
  sha256: string
  size: number
}

export interface UpdateManifest {
  version: string
  versionCode: number
  schemaVersion: number
  minNativeVersionCode: number
  web: UpdateArtifact
  apk: UpdateArtifact
  notes: string[]
  publishedAt: string
  /** Ed25519 signature over `manifestPayload()`, lowercase hex. Checked whenever the app carries a public key. */
  signature?: string
}

export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
export const SHA256_HEX = /^[0-9a-f]{64}$/
/** An Ed25519 signature is 64 bytes; the public key is 32 bytes. */
export const SIGNATURE_HEX = /^[0-9a-f]{128}$/
export const PUBLIC_KEY_HEX = /^[0-9a-f]{64}$/

const httpsUrl = z.string().refine((value) => value.startsWith('https://'), {
  message: 'must be an https URL',
})

const artifact = z.object({
  url: httpsUrl,
  sha256: z.string().regex(SHA256_HEX, 'must be a lowercase SHA-256 hex digest'),
  size: z.number().int().nonnegative(),
})

const positiveInt = z.number().int().positive()

export const updateManifestSchema = z.object({
  version: z.string().regex(SEMVER, 'must be a version like 0.7.0'),
  versionCode: positiveInt,
  schemaVersion: positiveInt,
  minNativeVersionCode: positiveInt,
  web: artifact,
  apk: artifact,
  notes: z.array(z.string()).default([]),
  publishedAt: z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'must be an ISO date',
  }),
  signature: z.string().regex(SIGNATURE_HEX, 'must be a 128-character lowercase hex signature').optional(),
})

export type ManifestParse = { ok: true; manifest: UpdateManifest } | { ok: false; errors: string[] }

export function parseManifest(raw: unknown): ManifestParse {
  const parsed = updateManifestSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => `${issue.path.join('.') || 'manifest'}: ${issue.message}`),
    }
  }
  return { ok: true, manifest: parsed.data as UpdateManifest }
}

/** Numeric comparison of `x.y.z`; -1, 0 or 1. Anything else throws, because a guess here is a wrong update. */
export function compareVersions(a: string, b: string): number {
  const left = SEMVER.exec(a)
  const right = SEMVER.exec(b)
  if (!left || !right) throw new Error(`Not a version: ${!left ? a : b}`)
  for (let i = 1; i <= 3; i++) {
    const diff = Number(left[i]) - Number(right[i])
    if (diff !== 0) return diff > 0 ? 1 : -1
  }
  return 0
}

export interface RunningApp {
  version: string
  versionCode: number
}

export type UpdatePlan =
  | { kind: 'up-to-date' }
  | { kind: 'refused'; reason: 'downgrade' }
  | { kind: 'web' }
  | { kind: 'apk'; reason: 'native-upgrade' }

/**
 * What a manifest means for this install, in the order the rules matter:
 * a newer build only, never a lower database schema, and a web bundle only when
 * the native shell it needs is already installed.
 */
export function planUpdate(args: { manifest: UpdateManifest; running: RunningApp; storedSchema: number }): UpdatePlan {
  const { manifest, running, storedSchema } = args
  if (compareVersions(manifest.version, running.version) <= 0) return { kind: 'up-to-date' }
  if (manifest.schemaVersion < storedSchema) return { kind: 'refused', reason: 'downgrade' }
  if (manifest.minNativeVersionCode > running.versionCode) return { kind: 'apk', reason: 'native-upgrade' }
  return { kind: 'web' }
}

/**
 * The bytes an Ed25519 signature covers. A canonical JSON array is used instead
 * of the manifest object so that key order or whitespace in `latest.json`
 * cannot change what was signed; `scripts/release-manifest.mjs` signs the same
 * string.
 */
export function manifestPayload(manifest: UpdateManifest): string {
  return JSON.stringify([
    manifest.version,
    manifest.versionCode,
    manifest.schemaVersion,
    manifest.minNativeVersionCode,
    manifest.web.url,
    manifest.web.sha256,
    manifest.web.size,
    manifest.apk.url,
    manifest.apk.sha256,
    manifest.apk.size,
    manifest.notes,
    manifest.publishedAt,
  ])
}

/** The public key compiled into this build, or null when the app ships unsigned manifests. */
export function configuredPublicKey(): string | null {
  const key = typeof __UPDATE_PUBLIC_KEY__ === 'string' ? __UPDATE_PUBLIC_KEY__.trim().toLowerCase() : ''
  return PUBLIC_KEY_HEX.test(key) ? key : null
}

export type SignatureCheck = 'valid' | 'invalid' | 'missing' | 'unsupported'

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

/**
 * Verifies the manifest's Ed25519 signature. `unsupported` means the runtime has
 * no Ed25519 in Web Crypto (older Android WebView), which the caller treats as a
 * refusal rather than a pass: an unverifiable release must not be applied.
 */
export async function verifyManifest(
  manifest: UpdateManifest,
  publicKeyHex: string,
  subtle: SubtleCrypto | null = globalThis.crypto?.subtle ?? null,
): Promise<SignatureCheck> {
  if (!manifest.signature) return 'missing'
  if (!subtle) return 'unsupported'
  try {
    const key = await subtle.importKey('raw', hexToBytes(publicKeyHex) as BufferSource, { name: 'Ed25519' }, false, [
      'verify',
    ])
    const valid = await subtle.verify(
      { name: 'Ed25519' },
      key,
      hexToBytes(manifest.signature) as BufferSource,
      new TextEncoder().encode(manifestPayload(manifest)) as BufferSource,
    )
    return valid ? 'valid' : 'invalid'
  } catch {
    return 'unsupported'
  }
}
