# Development Plan Review — V0.9 to V2.0

Reviewed on 7 December 2026 against the v0.6.0 tree, and **re-baselined on
16 December 2026 against ASCEND 0.7.9** (the current `package.json` version,
Dexie schema 10, 42 tables). The review keeps the plan's own vocabulary (task IDs,
S/M/L, P0/P1/P2) so the sections below can be pasted back into it.

## 1. Verdict

The plan is well shaped: one task at a time, evidence per task, rules that
protect the things that are expensive to fix later (money, migrations, soft
delete, accessibility). Phase A is close to complete as a definition of V1.0,
and the Library plan is realistic because it puts a throw-away spike (B0) before
any commitment.

Two things still need attention before task A2 starts: **the baseline named in
the plan is older than the code in this folder** (the plan names
`ascend-v0.9.0`, the repository is 0.7.9), and **a few V1.0 safety nets the plan
assumes already exist are still absent**.

## 2. Baseline: 0.7.9, not 0.6.0 and not 0.9.0

An earlier draft of this review was written against `ascend-v0.6.0`. The
repository is now `package.json` version **0.7.9** (16 December 2026).

The plan says "Baseline code: `ascend-v0.9.0.zip` … Do not start from anything
older". So the plan is still ahead of the code. What the plan assumes against
what is in this folder now:

| Plan assumes (V0.9)            | What is in this folder (0.7.9)                                                                                                                                                          |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Encrypted backup, AES-256-GCM  | **Present.** `src/services/backup/encryption.ts` seals a backup with AES-256-GCM under a PBKDF2-SHA-256 key (600 000 iterations). `tests/integration/backup-encryption.test.ts` covers it. The live IndexedDB is still not encrypted at rest. |
| Content-Security-Policy        | **Present as response headers** in `vercel.json` (browser deploy only). There is no meta CSP in `index.html`, so the Android package does not get one from here.                          |
| Accessibility audit, 0 issues  | **Present.** `tests/e2e/a11y.spec.ts` runs `@axe-core/playwright` over 38 routes in light and dark, plus `tests/e2e/keyboard.spec.ts`.                                                   |
| 125 passing tests              | 41 spec files: 16 unit, 12 integration and 13 Playwright E2E, plus the schema fixtures v1–v5. Run `pnpm test` for the current count.                                                     |
| Tooling done (A1)              | **Present.** `.editorconfig`, ESLint, Prettier and `pnpm check` (`typecheck && lint && test && format:check`). No pre-commit hook.                                                        |
| schema 4, 37 tables, 28 routes | Now **schema 10, 42 tables** (5 added `lessonProgress` and `reviewCards`; 6 adds `strategicGoals` and `strategicGoalLinks`; 7 adds a life-goal index on `missions`; 8 adds one on `milestones`, `projects`, `projectTasks` and `skills`; 9 adds `projectMilestones`; 10 adds the project task completion date with no new table) and 41 routes. |

### 2.1 Review items from section 3 that have since landed

| Item                               | Status in 0.7.9                                                                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| A15 CSP                            | Partly done: headers in `vercel.json`; no meta tag in `index.html` for the Android build.                              |
| A16 Encrypted backup               | Done (`src/services/backup/encryption.ts`, `tests/integration/backup-encryption.test.ts`).                              |
| A17 Accessibility harness          | Done (`tests/e2e/a11y.spec.ts`, `tests/e2e/keyboard.spec.ts`).                                                         |
| A18 Service worker and schema safety | Done (`src/pwa/schemaGuard.ts`, `tests/integration/schema-guard.test.ts`, reload prompt on update).                    |
| A19 Storage quota guard            | Settings → Storage exists (`src/features/settings/StorageSettings.tsx`). Check the 80 % / 90 % thresholds before closing. |
| A20 Backup nudge                   | Done (`src/components/layout/BackupNudge.tsx`, `tests/integration/backup-reminder.test.ts`).                           |
| A22 Error boundaries per section   | Done (`RouteError` in `src/app/router.tsx`).                                                                           |
| A23 Aggregate `check` script       | Done (`.editorconfig`, `pnpm check`; the hook was not added).                                                          |
| A25 Deterministic seed for E2E     | Done (`tests/e2e/seed.ts`).                                                                                            |

Not yet confirmed in the 0.7.9 tree: A19 thresholds, A21 (referential integrity
rules on soft delete), A24 (performance budget in CI) and A26
(`docs/DECISIONS.md`).

## 3. Additions to Phase A

### A15. Content-Security-Policy (P0, S)

Meta CSP in `index.html`, tightened until it breaks, then recorded in
`docs/SECURITY.md`. Practical minimum for this app: `default-src 'self'`,
`script-src 'self'`, `style-src 'self' 'unsafe-inline'` (Tailwind runtime and
pdf.js inject style sheets), `img-src 'self' data: blob:` (canvas, covers),
`font-src 'self'` (fonts are bundled), `worker-src 'self' blob:`, `connect-src
'none'`. Add a build-time check that the emitted `index.html` still carries it,
so a Vite plugin change cannot silently drop it.

### A16. Encrypted backup (P0, M)

AES-256-GCM via WebCrypto, key from PBKDF2-SHA-256 (≥600 000 iterations,
16-byte salt, 12-byte IV, stored in the envelope). Keep the plaintext format as
the internal shape and wrap it, so validation and the existing checksum path are
reused. Tests: wrong password, single flipped byte, truncated file, older
schema, and that a rejected file leaves existing data untouched. State plainly
in the UI that a forgotten password means unrecoverable data.

### A17. Accessibility harness (P0, S)

Move the audit into Playwright with `@axe-core/playwright`: every route, light
and dark, seeded data, fail on any violation. Keep a keyboard-only spec:
focus order, dialog focus trap and restore, Escape closes, skip link.

### A18. Service worker and schema safety (P0, S)

A cached shell can outlive a migration. After A9, on startup compare the stored
`schemaVersion` in settings with `SCHEMA_VERSION` in code and, if the database is
**newer** than the app, show a "reload / update ASCEND" screen instead of
throwing. Use `skipWaiting` plus a reload prompt on update, and never cache
`dist` assets across a version bump without a cache name change.

### A19. Storage quota guard (P1, S)

`navigator.storage.estimate()` already has a natural home in Settings → Storage
(the persistent-storage request exists in `src/database/bootstrap.ts`). Add a
usage bar, a warning at 80 %, and block CSV import, backup restore and any scan
above 90 % with a plain explanation. Tests for the threshold function.

### A20. Backup nudge (P1, S)

The risk table mentions reminders, but no task exists. `lastBackupAt` is already
written by `recordBackupMade`. Show a banner after N days or M new records,
with snooze, and keep it quiet in the first week of use.

### A21. Referential integrity rules on soft delete (P0, M)

A6's data check finds broken references; nothing yet stops them being created.
Write the rules down and test each: soft-deleting an account that has
transactions, a quarter that has milestones, a skill that has assessments or
evidence, a habit with logs, a reading list with items, a mission template with
generated missions. Decide explicitly between block with a message, cascade to
the children, or allow and flag. A6 then only needs to backstop older data.

### A22. Error boundaries per section (P0, S)

A6 asks for a global boundary. A single bad record should not blank the whole
app: put a boundary around each section layout in `src/app/router.tsx` (via
`errorElement` or a small class component), each offering a backup download and
a link back to the dashboard. There is no boundary in the codebase today.

### A23. Aggregate `check` script and hook (P0, S)

`pnpm check` = `typecheck && lint && test && format:check`. Add `.editorconfig`,
and a pre-commit hook only if the team wants one. This is the plan's A1 residue.

### A24. Performance budget in CI (P1, S)

Route-level splitting was already done (main chunk 843 kB → 364 kB). Keep it:
fail the build when the entry chunk regresses past a set size, and record the A4
timings in `docs/PERFORMANCE.md` so future tasks can be compared against them.

### A25. Deterministic seed for E2E (P0, S)

A2 needs a fixed clock and a fixed dataset, or specs drift every day. A small
`tests/e2e/seed.ts` writing an IndexedDB fixture through `page.addInitScript`,
plus `page.clock` (or an injected `Date.now`) pinned to one date, makes mission,
analytics and finance specs stable.

### A26. Formatting decisions written down (P1, S)

The app is INR with Indian digit grouping — pin it in `docs/DECISIONS.md`
(grouping, decimals on charts, "lakh/crore" wording if used, date format
`dd MMM yyyy`), otherwise Analytics and Finance drift apart as new charts land.

## 4. Additions to Phase B (Library)

### B16. Reader hardening (P0, S)

pdf.js with `isEvalSupported: false` and scripting disabled; EPUB sanitised
before rendering; no remote resources loaded from inside a book; archive limits
(max entry size, total uncompressed size, entry count, nesting depth) to stop
zip bombs; a MIME allowlist derived from extension, not from the file's own
claim. This is the single highest-risk part of the feature.

### B17. Reading position format (P1, S)

Store EPUB CFI, PDF page plus scroll offset, plain-text character offset.
Test that a position survives a restart, a window resize and a zoom change, and
that a missing book degrades to "page unknown" rather than resetting to page 1.

### B18. Crash-safe scan journal (P0, S)

B4 says resume; add a persisted cursor per root (directory index, last file
name, batch number) so a crash, a closed tab or an unplugged drive resumes
rather than restarting. Test by killing the worker mid-batch.

### B19. Handle storage and recovery (P0, S)

Keep `FileSystemHandle` values in a separate IndexedDB database
(`ascend-handles`), never in Dexie's main schema and never in a backup. Test
three failure modes: handle present but permission lapsed, handle invalid after
a browser update, handle gone after site data is cleared — each with a plain
"pick the folder again" path.

### B20. Permission states, on the real machine (P0, S)

`queryPermission` for display, `requestPermission` only from a click. Verify
Chrome's "Allow on every visit" behaviour and the installed-app behaviour on
this machine, not in theory; write down what the user will see after a reboot
and after re-plugging the drive.

### B21. Bundle discipline for the readers (P1, S)

pdf.js and an EPUB parser are large. Lazy-load them per route, measure the
entry chunk before and after, and record the numbers in `docs/PERFORMANCE.md`.
If pdf.js cannot be lazily loaded without hurting the reader, say so with
measurements rather than guessing.

## 5. Answers to the plan's open questions (section 9)

1. **The drive:** still unknown. B0 must answer files, formats, layout, drive
   type and Windows version; nothing else in Phase B should be sized before it.
2. **Browser:** Chrome/Edge only for the Library is acceptable — but say so on
   the connect screen, and disable "Continue reading" in Firefox/Safari where
   the folder picker cannot persist a handle.
3. **Full-text search:** not in the first Library release. Title, author, folder
   and path search first; B11's full-text stays opt-in and waits for B14.
4. **Desktop app:** stay in the browser. Revisit only if B0 shows a scan slow
   enough to hurt.
5. **Order:** finish V1.0 first, but run B0 in parallel — it is a throw-away
   page and its numbers decide Phase B's shape.

## 6. Sequencing corrections

- **A5 before B2.** The fixture matrix must exist before the first Library
  migration (schema 5), or the new migration ships untested across versions.
- **A9 before B3/B4.** Persistent folder permission depends on the installed-app
  path; the Library gate cannot pass without it.
- **A2/A3 before A12d/A12e.** Drag-and-drop and the calendar view are the most
  interaction-heavy screens; without an E2E harness every later change is
  checked by hand.
- **A4 before B14.** B14 needs the synthetic-data generator and timing harness
  A4 builds.

## 7. What I would defer

- **A12k XLSX** to 1.1. CSV covers the need, and the official tarball install
  sits outside the normal lockfile flow.
- **A12j printed chart values** only for ≤6 bars, behind the existing toggle;
  more than that is a readability regression.
- **B11 full-text** until after B14's measurement.

## 8. Suggested rule additions (section 3)

11. **Timezone tests:** every date-boundary calculation is tested in at least
    two timezones (Asia/Kolkata and America/Los_Angeles) so "today" cannot be
    wrong only near midnight.
12. **No whole-table reads for lists:** a screen that renders a list uses an
    indexed range plus pagination or virtualization. The transaction list
    already paginates with "Show more"; make that the floor.
13. **A new persisted field is one task, not four:** schema migration, fixture
    test, backup forward migration, Trash/export/search coverage ship together.
14. **Every task ends with `pnpm check`**, and the report quotes its output.
15. **Phase-gated features default off:** Library screens stay behind a flag
    until the phase gate passes, so a half-built phase never reaches a backup.

## 9. Where I would start

On 0.7.9, A22, A23 and A25 are already done, and the schema 5 fixture matrix
(A5) exists in `tests/fixtures/schema/v1.json`–`v5.json`. Start with **A21**
(integrity rules on soft delete — no new features, removes the class of bug that
is expensive later), then **A2/A3** on the existing E2E harness, then the open
items **A15** (meta CSP for the Android build), **A19**, **A24** and **A26**.
B0 can run on the side as soon as the real drive details are known.
