/** Types for `release-manifest.mjs`, so the tests can check it against the app's verifier. */

export interface ManifestInput {
  version: string
  versionCode: number | string
  schemaVersion: number | string
  minNativeVersionCode?: number | string
  webUrl: string
  webSha256: string
  webSize: number
  apkUrl: string
  apkSha256: string
  apkSize: number
  notes?: string[]
  publishedAt?: string
  signingKey?: string
}

export interface BuiltManifest {
  version: string
  versionCode: number
  schemaVersion: number
  minNativeVersionCode: number
  web: { url: string; sha256: string; size: number }
  apk: { url: string; sha256: string; size: number }
  notes: string[]
  publishedAt: string
  signature?: string
}

export function sha256File(path: string): string
export function manifestPayload(manifest: Pick<BuiltManifest, Exclude<keyof BuiltManifest, 'signature'>>): string
export function signManifest(manifest: Omit<BuiltManifest, 'signature'>, privateKeyBase64: string): string
export function buildManifest(input: ManifestInput): BuiltManifest
