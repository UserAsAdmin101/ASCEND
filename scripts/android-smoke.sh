#!/usr/bin/env bash
# Open the built APK on a booted emulator and prove that it works.
#
# Launching is not enough. The app counts as healthy only when its web bundle
# calls notifyAppReady(): the native updater then logs "Current bundle loaded
# successfully". Without that call the plugin rolls the bundle back on a real
# phone, and an APK that crashes before its first screen (0.7.0) never gets
# there. The release workflow runs this against the exact file it would upload.
#
# Usage: bash scripts/android-smoke.sh <apk> [screenshot.png]
set -euo pipefail

APK="${1:?usage: android-smoke.sh <path-to-apk> [screenshot.png]}"
SHOT="${2:-smoke.png}"
APP_ID="app.ascend.desktop"
ACTIVITY="$APP_ID/.MainActivity"
HEALTHY="Current bundle loaded successfully"
BOOT_TRIES=150 # x2s = 5 min
READY_TRIES=45 # x2s = 90 s
LOG="$(mktemp)"

fail() {
  echo "SMOKE FAILED: $*" >&2
  if [ -s "$LOG" ]; then
    echo "--- last 40 lines of logcat ---" >&2
    tail -40 "$LOG" >&2
  fi
  exit 1
}

echo "Waiting for the emulator to finish booting."
adb wait-for-device
for _ in $(seq 1 "$BOOT_TRIES"); do
  if [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; then
    break
  fi
  sleep 2
done
[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] ||
  fail "the emulator did not finish booting"

echo "Installing $APK"
adb shell pm uninstall "$APP_ID" >/dev/null 2>&1 || true
adb install -r "$APK" >/dev/null || fail "the APK did not install"
adb logcat -c

echo "Starting $ACTIVITY"
adb shell am start -W -n "$ACTIVITY" >/dev/null 2>&1 || true

for _ in $(seq 1 "$READY_TRIES"); do
  adb logcat -d >"$LOG" 2>/dev/null || true
  if grep -q "$HEALTHY" "$LOG"; then
    break
  fi
  if grep -q "FATAL EXCEPTION" "$LOG"; then
    fail "the app crashed during launch"
  fi
  sleep 2
done

grep -q "$HEALTHY" "$LOG" ||
  fail "the app started but never reported itself healthy (no notifyAppReady)"
if grep -q "FATAL EXCEPTION" "$LOG"; then
  fail "the app crashed during launch"
fi

PID="$(adb shell pidof "$APP_ID" 2>/dev/null | tr -d '\r')"
[ -n "$PID" ] || fail "the app is not running after launch"

adb exec-out screencap -p >"$SHOT" 2>/dev/null || true
grep "CapgoUpdater" "$LOG" | tail -5 || true
echo "SMOKE OK: $APP_ID started and reported itself healthy (pid $PID). Screenshot: $SHOT"
