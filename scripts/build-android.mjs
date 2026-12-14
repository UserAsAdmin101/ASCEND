/**
 * The Gradle half of `pnpm android:build` and `pnpm android:release`.
 *
 * A package script cannot cd into `android/` and run the wrapper portably:
 * cmd.exe does not resolve `gradlew.bat` from the current directory here (Node
 * sets NoDefaultCurrentDirectoryInExePath, so the current directory is not
 * searched for commands) and sh cannot execute a `.bat` at all. Spawning from
 * Node passes the wrapper by full path on Windows and runs the script directly
 * on POSIX, so the same command works in cmd, PowerShell and Git Bash.
 *
 * `release` needs android/keystore.properties; the keystore and its passwords are
 * never committed, and this script refuses to build a release APK without them
 * rather than leaving an unsigned file that looks finished.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * `pnpm android:web` never emits a service worker, but `cap sync` copies into a
 * folder it also keeps old files in: a `sw.js` left by an earlier build would
 * survive there and still be packaged. Delete it, then refuse to build if
 * anything worker-shaped is left, so the APK cannot carry a cached shell that
 * outlives the update system.
 */
const assetsDir = fileURLToPath(new URL('../android/app/src/main/assets/public/', import.meta.url))
const workerPattern = /^(sw|service-worker|registerSW)\.js$|^workbox-.*\.js$/i
if (existsSync(assetsDir)) {
  for (const name of readdirSync(assetsDir).filter((n) => workerPattern.test(n))) {
    rmSync(`${assetsDir}${name}`, { force: true })
    console.log(`Removed ${name} from the Android assets: the app must not ship a service worker.`)
  }
  const left = readdirSync(assetsDir).filter((n) => workerPattern.test(n))
  if (left.length > 0) {
    console.error(`Refusing to build: ${left.join(', ')} is still in android/app/src/main/assets/public.`)
    process.exit(1)
  }
}

const release = process.argv[2] === 'release'
const task = release ? 'assembleRelease' : 'assembleDebug'
const apk = `android/app/build/outputs/apk/${release ? 'release' : 'debug'}/app-${release ? 'release' : 'debug'}.apk`

const cwd = fileURLToPath(new URL('../android/', import.meta.url))
const wrapper = fileURLToPath(new URL('../android/gradlew.bat', import.meta.url))
const windows = process.platform === 'win32'

if (!process.env.JAVA_HOME) {
  console.error('JAVA_HOME is not set, so Gradle cannot start. See docs/ANDROID.md.')
  process.exit(1)
}

if (release && !existsSync(fileURLToPath(new URL('../android/keystore.properties', import.meta.url)))) {
  console.error('android/keystore.properties is missing, so this release would be unsigned.')
  console.error('Create the keystore and that file once; docs/ANDROID.md has the commands.')
  process.exit(1)
}

const result = windows
  ? spawnSync(`"${wrapper}" ${task}`, { cwd, stdio: 'inherit', shell: true })
  : spawnSync('./gradlew', [task], { cwd, stdio: 'inherit' })

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)

console.log(
  release ? `\nSigned release APK: ${apk}\nBump versionCode before handing out another one.` : `\nDebug APK: ${apk}`,
)
