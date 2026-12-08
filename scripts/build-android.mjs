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
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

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
