# ASCEND

A local-first personal operating system for career, money, learning and growth. Your data stays in this browser (IndexedDB via Dexie).

## Run it

Requires Node 22 LTS and pnpm.

    pnpm install
    pnpm dev          # http://localhost:5173
    pnpm test         # unit + integration tests (Vitest, fake-indexeddb)
    pnpm typecheck
    pnpm build && pnpm preview   # also serves the installable app and its service worker
    pnpm android:sync            # copy the build into the Android project
    pnpm android:build           # ...and build a debug APK (needs a JDK and the SDK, see docs/ANDROID.md)

## Get the Android app

The app is sideloaded, not on Play. Download the newest APK from the public releases page:

- **[Latest Android release](https://github.com/UserAsAdmin101/ASCEND/releases/latest)** (Android 8.0 and newer). Choose the `ascend-<version>.apk` asset.
- [All releases](https://github.com/UserAsAdmin101/ASCEND/releases)

Android asks for permission to install an app from this source the first time. The app then updates itself (docs/UPDATES.md).

## Rules the code follows

- **Soft delete everywhere.** Repositories never remove rows. `softDelete` sets `deletedAt`; reads hide those rows; Settings > Trash restores them. Permanent delete exists only in Trash, behind a typed confirmation. Backups include deleted rows. (`settings` is configuration, not user records, so it is not soft-deleted.)
- **Versions.** `schemaVersion` (the Dexie version, see `src/database/migrations/index.ts`) and `appVersion` (from package.json) are written to settings on every start and into every backup.
- **Migrations are append-only.** Add a new numbered entry; never edit a released one.
- **Money is integer paise.** Quantities are micro-units, unit prices are 1e-4 rupees, products use BigInt (`src/lib/money.ts`).
- **Dates.** Business dates are `YYYY-MM-DD` local strings in the chosen timezone; audit fields are UTC ISO timestamps.
- **Records live in Dexie, not Zustand.** Zustand only holds transient UI state.
- **It also installs as an Android app.** The same build is packaged with Capacitor and sideloaded as an APK; it loads nothing from the deployment, keeps its own database on the phone, and moves data with the encrypted backup. No service worker inside the app, and backups leave through the share sheet. `docs/ANDROID.md` has the toolchain and build steps.
- **It installs and runs offline.** A manifest and a service worker ship in the build only (`pnpm dev` has no worker). Navigations are network-first so a deploy is picked up, fingerprinted assets are cache-first, and a new worker waits until you click Reload. Every cache name carries the build id, so an old shell is deleted on activate. Startup refuses to run a shell that is older than the database, rather than opening it with Dexie.
- **The update check is the only network call.** Inside the Android app, ASCEND reads a public `latest.json` at most once every six hours, downloads a new web bundle when there is one, and applies it on the next cold start. It sends no identifiers, no data and no custom headers; there is no analytics and no crash reporting. The browser build does not check at all. `docs/UPDATES.md` has the release process, the keystore warning and the data-safety rules.
- **Backups can be encrypted.** Settings → Backup and restore seals the JSON with AES-256-GCM under a password-derived key (PBKDF2-SHA-256, 600 000 iterations). The password is never stored; a lost password means a lost backup. The database itself is still not encrypted at rest.

## Structure

`src/database` (schema, migrations, Dexie, repositories, bootstrap), `src/services` (backup, calculations), `src/features` (dashboard, missions quick-add, settings), `src/components` (layout, ui), `tests`.

IndexedDB is not encrypted: anyone using the same OS account and browser profile can read it. Encrypted backups protect the copies that leave the machine, not the live database.
