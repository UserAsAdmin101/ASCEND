/**
 * Builds (and optionally signs) the `latest.json` that the Android app reads
 * (docs/UPDATES.md). The GitHub workflow calls it with the files it built; it
 * can also be run by hand.
 *
 *   node scripts/release-manifest.mjs \
 *     --web ascend-web-0.7.0.zip --apk ascend-0.7.0.apk \
 *     --release-repo you/ascend-releases --tag v0.7.0 --out latest.json
 *
 * The signature covers the same canonical string the app verifies in
 * `src/services/update/manifest.ts`; both must change together.
 */
import { createHash, createPrivateKey, sign } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const root = new URL('../', import.meta.url)

export function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

/** The bytes an Ed25519 signature covers. Must match `manifestPayload()` in the app. */
export function manifestPayload(manifest) {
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

/** `privateKeyBase64` is an Ed25519 PKCS#8 DER key in base64, as kept in the CI secret. */
export function signManifest(manifest, privateKeyBase64) {
  const key = createPrivateKey({
    key: Buffer.from(privateKeyBase64, 'base64'),
    format: 'der',
    type: 'pkcs8',
  })
  return sign(null, Buffer.from(manifestPayload(manifest), 'utf8'), key).toString('hex')
}

export function buildManifest(input) {
  const manifest = {
    version: input.version,
    versionCode: Number(input.versionCode),
    schemaVersion: Number(input.schemaVersion),
    minNativeVersionCode: Number(input.minNativeVersionCode ?? input.versionCode),
    web: { url: input.webUrl, sha256: input.webSha256, size: Number(input.webSize) },
    apk: { url: input.apkUrl, sha256: input.apkSha256, size: Number(input.apkSize) },
    notes: input.notes ?? [],
    publishedAt: input.publishedAt ?? new Date().toISOString(),
  }
  if (input.signingKey) manifest.signature = signManifest(manifest, input.signingKey)
  return manifest
}

function packageVersion() {
  return JSON.parse(readFileSync(new URL('package.json', root), 'utf8')).version
}

function gradleVersionCode() {
  const gradle = readFileSync(new URL('android/app/build.gradle', root), 'utf8')
  const match = gradle.match(/versionCode\s+(\d+)/)
  if (!match) throw new Error('Could not read versionCode from android/app/build.gradle.')
  return Number(match[1])
}

function schemaVersion() {
  const migrations = readFileSync(new URL('src/database/migrations/index.ts', root), 'utf8')
  const versions = [...migrations.matchAll(/version:\s*(\d+),/g)].map((m) => Number(m[1]))
  if (!versions.length) throw new Error('Could not read the schema version from the migrations.')
  return Math.max(...versions)
}

function args(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]
    if (!key?.startsWith('--')) throw new Error(`Unexpected argument: ${key}`)
    out[key.slice(2)] = argv[i + 1]
  }
  return out
}

function main() {
  const options = args(process.argv.slice(2))
  const required = ['web', 'apk', 'release-repo', 'tag']
  const missing = required.filter((key) => !options[key])
  if (missing.length) {
    console.error(`Missing ${missing.map((key) => `--${key}`).join(', ')}.`)
    process.exit(1)
  }

  const version = packageVersion()
  const tag = options.tag.replace(/^v/, '')
  if (tag !== version) {
    console.error(`The tag is v${tag} but package.json says ${version}. Run pnpm version:bump first.`)
    process.exit(1)
  }

  const repo = options['release-repo']
  const base = `https://github.com/${repo}/releases/download/${options.tag}`
  const webName = options.web.split(/[\\/]/).pop()
  const apkName = options.apk.split(/[\\/]/).pop()
  const notes = options['notes-file'] ? JSON.parse(readFileSync(options['notes-file'], 'utf8')) : []

  const manifest = buildManifest({
    version,
    versionCode: gradleVersionCode(),
    schemaVersion: schemaVersion(),
    minNativeVersionCode: options['min-native-code'] ? Number(options['min-native-code']) : undefined,
    webUrl: `${base}/${webName}`,
    webSha256: sha256File(options.web),
    webSize: readFileSync(options.web).length,
    apkUrl: `${base}/${apkName}`,
    apkSha256: sha256File(options.apk),
    apkSize: readFileSync(options.apk).length,
    notes,
    signingKey: process.env.UPDATE_SIGNING_KEY || undefined,
  })

  const out = options.out ?? 'latest.json'
  writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`Wrote ${out} for ${version} (schema ${manifest.schemaVersion})${manifest.signature ? ', signed' : ''}.`)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main()
}
