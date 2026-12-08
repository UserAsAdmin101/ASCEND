/**
 * The Gradle half of `pnpm android:build`.
 *
 * A package script cannot cd into `android/` and run the wrapper portably:
 * cmd.exe does not resolve `gradlew.bat` from the current directory here (Node
 * sets NoDefaultCurrentDirectoryInExePath, so the current directory is not
 * searched for commands) and sh cannot execute a `.bat` at all. Spawning from
 * Node passes the wrapper by full path on Windows and runs the script directly
 * on POSIX, so the same command works in cmd, PowerShell and Git Bash.
 * JAVA_HOME still has to be set; only Gradle needs it.
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../android/', import.meta.url))
const wrapper = fileURLToPath(new URL('../android/gradlew.bat', import.meta.url))
const windows = process.platform === 'win32'

if (!process.env.JAVA_HOME) {
  console.error('JAVA_HOME is not set, so Gradle cannot start. See docs/ANDROID.md.')
  process.exit(1)
}

const result = windows
  ? spawnSync(`"${wrapper}" assembleDebug`, { cwd, stdio: 'inherit', shell: true })
  : spawnSync('./gradlew', ['assembleDebug'], { cwd, stdio: 'inherit' })

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)

console.log('\nDebug APK: android/app/build/outputs/apk/debug/app-debug.apk')
