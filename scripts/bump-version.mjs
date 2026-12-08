/**
 * One command for the three version numbers that have to move together:
 * `package.json`'s `version` (the web build, `__APP_VERSION__`, backup files) and
 * `versionName` + `versionCode` in `android/app/build.gradle` (what Android shows
 * and what it compares before installing). Bumping them by hand is how they drift,
 * and Android silently refuses an APK whose code has not increased.
 *
 *   pnpm version:bump patch    0.6.0 -> 0.6.1
 *   pnpm version:bump minor    0.6.0 -> 0.7.0
 *   pnpm version:bump major    0.6.0 -> 1.0.0
 *   pnpm version:bump 0.7.2    explicit
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const pkgPath = fileURLToPath(new URL('../package.json', import.meta.url))
const gradlePath = fileURLToPath(new URL('../android/app/build.gradle', import.meta.url))

function fail(message) {
  console.error(message)
  process.exit(1)
}

const usage = 'Usage: pnpm version:bump <patch|minor|major|x.y.z>'
const arg = process.argv[2]
if (!arg) fail(usage)

const pkgText = readFileSync(pkgPath, 'utf8')
const pkg = JSON.parse(pkgText)
const gradleText = readFileSync(gradlePath, 'utf8')

const codeMatch = gradleText.match(/versionCode\s+(\d+)/)
const nameMatch = gradleText.match(/versionName\s+"([^"]*)"/)
if (!codeMatch || !nameMatch) {
  fail('Could not find versionCode and versionName in android/app/build.gradle.')
}

const current = pkg.version
const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(current)
if (!parts) fail(`package.json version "${current}" is not x.y.z, so there is nothing to raise.`)
const [major, minor, patch] = parts.slice(1).map(Number)

const semver = /^\d+\.\d+\.\d+$/
let next
if (arg === 'major') next = `${major + 1}.0.0`
else if (arg === 'minor') next = `${major}.${minor + 1}.0`
else if (arg === 'patch') next = `${major}.${minor}.${patch + 1}`
else if (semver.test(arg)) next = arg
else fail(`${arg} is neither patch, minor, major nor x.y.z.\n${usage}`)

const newer = next
  .split('.')
  .map(Number)
  .reduce((acc, part, index) => acc || part - [major, minor, patch][index], 0)
if (newer <= 0) fail(`The version must move forward from ${current}; ${next} does not.`)

const nextCode = Number(codeMatch[1]) + 1

pkg.version = next
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
writeFileSync(
  gradlePath,
  gradleText.replace(codeMatch[0], `versionCode ${nextCode}`).replace(nameMatch[0], `versionName "${next}"`),
)

console.log(`package.json version   ${current} -> ${next}`)
if (nameMatch[1] !== current) {
  console.log(`build.gradle versionName was ${nameMatch[1]} (drifted), now ${next}`)
} else {
  console.log(`build.gradle versionName ${nameMatch[1]} -> ${next}`)
}
console.log(`build.gradle versionCode ${codeMatch[1]} -> ${nextCode}`)
console.log('Commit both files, then build the APK.')
