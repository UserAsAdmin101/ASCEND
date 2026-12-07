# Development Plan Review — V0.9 to V2.0

Reviewed on 7 December 2026 against the code in this folder (`ascend-v0.6.0`).
The review keeps the plan's own vocabulary (task IDs, S/M/L, P0/P1/P2) so the
sections below can be pasted back into it.

## 1. Verdict

The plan is well shaped: one task at a time, evidence per task, rules that
protect the things that are expensive to fix later (money, migrations, soft
delete, accessibility). Phase A is close to complete as a definition of V1.0,
and the Library plan is realistic because it puts a throw-away spike (B0) before
any commitment.

Two things need attention before task A2 starts: **the baseline named in the
plan is not the code in this folder**, and **several V1.0 safety nets the plan
assumes already exist are absent here**.

## 2. Baseline mismatch (decide first)

The plan says "Baseline code: `ascend-v0.9.0.zip` … Do not start from anything
older". This folder is `package.json` version **0.6.0**. What that changes:

| Plan assumes (V0.9)            | What is in this folder                                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Encrypted backup, AES-256-GCM  | `src/services/backup/backup.ts` writes `encrypted: false`; only a SHA-256 checksum. No WebCrypto anywhere. |
| Content-Security-Policy        | No CSP meta tag in `index.html`; nothing else sets one.                                                    |
| Accessibility audit, 0 issues  | No axe dependency, no Playwright, no audit harness.                                                        |
| 125 passing tests              | 12 spec files (`tests/unit`, `tests/integration`); `CHANGELOG.md` reports 113 at 0.6.0.                     |
| Tooling done (A1)              | ESLint, Prettier and `lint`/`format`/`typecheck`/`test` scripts exist. No `.editorconfig`, no aggregate `check` script, no pre-commit hook. |
| schema 4, 37 tables, 28 routes | Matches exactly.                                                                                            |

Recommendation: confirm which tree is the baseline before A2. E2E specs written
against the wrong tree are a rewrite, not a port. If this folder is the
baseline, fold A15/A16/A17 below into Phase A — V1.0 cannot ship without them.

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

If this folder is the baseline: **A21 + A22 + A23** first (a week of agent work,
no new features, removes the classes of bug that are expensive later), then
**A5**, then **A2/A3/A25** as one job, then **A15/A16/A17**. B0 can run on the
side as soon as the real drive details are known.
