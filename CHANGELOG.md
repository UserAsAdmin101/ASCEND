# Changelog

## Unreleased

### Added
- **The automatic safety copy taken before a restore is now password-protected** (A16 follow-up). Restoring no longer writes a readable copy of everything into Downloads. When the file being restored was itself encrypted, the password just typed is reused for the safety copy; for a plaintext file the preview asks for one. If the safety copy cannot be encrypted, nothing is replaced.
- **Backup reminder** (plan task A20). A banner under the page header appears when the last backup is 14 days old or 50 records have been added since, with "Back up now" and "Remind me later" (a one-week snooze). It stays off Settings → Backup and stays quiet for the first week of use, or while there are no records to lose. `recordBackupMade` now also stores `recordsAtLastBackup`, and bootstrap stores `firstUsedAt` once. Tests: the quiet first week, never backed up, fresh and stale backups, the record threshold, deleted records not counting as negative, snooze, an invalid snooze value, two timezones, the message text, and the settings written by a backup. The banner is audited by axe in light and dark inside the E2E spec.
- **Password-encrypted backups** (plan task A16). "Protect it with a password" on Settings → Backup and restore seals the download with AES-256-GCM, using a key derived from the password with PBKDF2-SHA-256 at 600 000 iterations, a random 16-byte salt and a 12-byte IV, all stored in the file. The plaintext envelope is unchanged underneath, so validation, the checksum and the backup migrations are reused. Restoring an encrypted file asks for the password first and shows the same preview. The header is authenticated as AES-GCM additional data, so an edited schema version, salt or iteration count fails to open instead of restoring something different. A wrong password and a damaged file share one message, because the cipher cannot tell them apart. The UI states plainly that a forgotten password means an unrecoverable backup; ASCEND never stores it. No new dependency: Web Crypto only.
- Settings → Storage now reports whether the browser **actually granted** persistent storage, with a re-check button, and explains that the browser decides by itself and may still refuse.
- Tests: encrypted round trip, no readable records in the file, wrong password, one flipped character, truncated file, edited header, unsupported iteration counts, non-envelope input, plaintext validation refusing a sealed file, an encrypted backup from an older schema restoring, a refused file leaving data untouched, and a short password being refused. 146 passing in total.

## 0.6.0 - Analytics and Journal

### Added
- **Schema migration 3 to 4** (adds the journal table; existing data untouched; older backups still restore). schemaVersion 4, appVersion 0.6.0.
- **Analytics** with a shared period selector (weekly, monthly, quarterly, yearly) and four tabs. Charts use the same patterned, dithered style as the rest of the app. Every chart has a hidden data table for screen readers, so no value depends on color or pattern alone. Unfinished periods are drawn dashed and labelled "partial".
  - **Career:** practice hours per period, practice by subject, learning consistency (share of days with a completed mission, study session or habit log), skill progression against targets with evidence counts, and all-time milestone, project and resource completion.
  - **Finance:** income vs expenses, a table of saved, savings rate and amounts moved to investments, net worth history with a rebuild button, investment allocation (estimates marked), goal progress.
  - **Habits and learning:** mission completion rate (skipped and rescheduled are not counted) and a chart per habit.
  - **Monthly report:** one page combining study time, missions, active days, habits, income, expenses, savings, net worth and its change for the month, and journal highlights. Download as Markdown. The current month is labelled incomplete.
- **Journal:** daily entries, weekly reflections and monthly reviews (one per period). Title, tags (achievement, challenge, lesson learned, career, financial), free text, and five optional prompts. Month calendar with a dot on days that have an entry. Searchable history with a tag filter. Autosave, with a save when you switch day or type, when the tab is hidden, and a warning if you try to leave with unsaved text. Clearing an entry moves it to Trash instead of leaving it blank, and "Move to Trash" has Undo. Journal entries are included in global search and backups.
- Command palette action "Write today's journal entry".
- Tests: periods, study and habit analytics, mission rate, consistency, range finance, allocation, journal helpers, monthly report and Markdown, journal saving, journal search, schema 4 migration, and schema 3 backup restore. 113 passing in total.

### Changed
- The placeholder "coming soon" pages are gone; all eight sections are built.
- Charts are drawn with the app's own patterned components instead of Recharts, to keep the Kontor look and avoid another dependency.

### Not done
- Milestones, projects and resources have no completion date, so Analytics shows their totals rather than change over time.
- Dense charts (more than 8 periods) show values on hover and in the accessible table rather than printed above each bar.
- Encrypted backup, an accessibility pass, a security review and the remaining tooling (ESLint, Prettier, Playwright suite, shadcn) are planned for V1.0.

## 0.5.0 - Finance

### Added
- **Schema migration 2 to 3** (adds 12 finance tables; existing data untouched; older backups still restore). schemaVersion 3, appVersion 0.5.0.
- **Finance section** with Overview, Transactions, Accounts, Investments, Goals and Reports, in the Kontor style. Amounts are INR, stored as integer paise.
- **Accounts:** cash, bank, savings, emergency fund, wallet, with opening balances and archive. Balances are always calculated from the opening balance and your records, never typed in.
- **Transactions:** income, expense and transfer, with category, payment method, notes and recurring income. Search and filters by type, category, account and month. Edit and delete (with Undo). A transfer is two linked entries created together; deleting or restoring one side does the same to the other.
- **Investments:** manual buy, sell and dividend records with fractional units (6 decimals) and prices (4 decimals), a funding account, and manual valuations. Money invested, current value, unrealised profit, realised profit (FIFO cost basis) and dividends are kept separate. Selling more than you hold is blocked.
- **Liabilities:** loans and debts with payments that reduce what is owed and, optionally, the paying account.
- **Net worth** = assets minus liabilities, recomputable for any past date. Transfers and investment purchases do not change it. Holdings without a valuation are carried at cost and labelled as estimates. If you trade after your latest valuation, the value is adjusted and labelled.
- **Net worth snapshots** are saved when Finance opens (one per day) and can be rebuilt month by month from your records.
- **Goals:** target, date, priority, progress from contributions or an account balance, and the even monthly amount needed. It states plainly that it assumes no investment returns.
- **Reports:** any month, income and expenses by category, savings rate, last 12 months. The current month is labelled partial, and estimates are labelled.
- **CSV import:** column mapping (auto-guessed), single signed amount or separate debit and credit columns, day-first dates, preview with counts, per-row reasons for rejected rows, duplicate detection against existing records, and an all-or-nothing commit. Nothing existing is ever changed. **CSV export** of the filtered list.
- Dashboard finance card now shows real net worth, this month's income, expenses and savings.
- 89 tests including: balances, transfers, FIFO rounding, net worth invariants, same-day valuation ordering, CSV parsing and import rules, atomic transfers, import rollback, snapshots, and migrations.

### Fixed
- Re-selecting the same CSV file did nothing (browser fires no change event).
- A valuation followed by a same-day sale kept the full old value; same-day entries are now ordered by when they were recorded.

### Not done
- **Excel (.xlsx) import.** The official SheetJS package is not on npm and could not be installed in this environment, and the old npm copy has known vulnerabilities, so it is left out on purpose. Save the sheet as CSV for now. To add it later: `pnpm add https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` and feed its rows into the same preview.
- Editing a transfer (delete and re-add instead), fees and taxes on trades, automatic loan interest, charts in Analytics (V0.6), dashboard-wide recurring income reminders.

## 0.4.1 - Design refresh (Kontor-style)

The whole interface now follows the uploaded Kontor reference. No data or schema changes (schemaVersion 2, appVersion 0.4.1).

### Changed
- **Look:** paper-and-ink palette with signal orange (light is the new default, dark kept and toggled from the top bar), square corners, hairline borders, paper grain, ink scrollbars, hard offset shadows on hover.
- **Type:** Instrument Serif for page titles and big numbers, Manrope for text, JetBrains Mono for small uppercase labels. All fonts are bundled locally (no CDN), so the app still works offline.
- **Page headers:** roman-numeral kicker, serif title, mono meta line on every section. Tabs became toolbar chips.
- **Sidebar:** ASCEND mark and tagline, ink-filled active item, live count chips (skills, open missions today, resources), user chip, Keys and Collapse links.
- **Top bar:** search field, on-device and backup status, density toggle, theme toggle, Ctrl K button, Add mission.
- **Command Centre:** a dithered field band whose density follows this week's completion and whose orange bursts mark open missions from earlier days; serif hero number with a dithered 12-week sparkline; quarter progress with a patterned bar; weekly habit bars with distinct patterns; a 13-week activity heatmap; mission list; activity feed. All of it still comes from stored data, and cards can still be reordered and hidden.
- **Project board:** heavy column rules with roman numerals and count chips, lift-on-hover cards, orange overdue marker.
- **Dialogs:** modal header with mono title, dithered backdrop. Command palette is now always-dark with a preview pane and actions (add mission, go to a section, toggle theme, download backup) next to search results.

### Added
- Toasts with Undo: every move to Trash now offers an immediate Undo.
- Keyboard shortcuts: / or Ctrl K search, N add mission, 1 to 8 go to a section, ? for the list. Ignored while typing.
- Compact density toggle (saved).
- Tests for the new dashboard data (weekly completion, open-from-earlier, weekly series, activity grid, heat levels). 42 passing in total.

### Fixed
- Icon-only buttons collapsing to a dot, and global resets overriding spacing utilities.

### Left out on purpose
- The reference's custom cursor and intro cursor labels (they hurt accessibility), saved views, bulk-select bar and drag-and-drop between columns (no matching feature yet).
- Not yet restyled to the same depth: Career overview, quarter detail and Settings pages use the new tokens and labels but not custom layouts.

## 0.4.0 - Knowledge, habits and search

### Added
- **Database migration 1 to 2** (first real migration): adds resources, resourceNotes, resourceSkills, resourceMilestones, readingLists and readingListItems. Existing data is untouched. Tested by opening a real schema-1 database with the new code, and by restoring a schema-1 backup. Backups now carry schemaVersion 2.
- Knowledge section with the PRD layout: filters on the left, resources in the centre, details on the right (route /knowledge/:resourceId). Resource types: website, video, course, documentation, PDF, book, note, exercise, repository. Fields: link (http/https only), description, category, difficulty, status, rating, progress, bookmark. Filters by title, type, status, skill, category, bookmarks and reading list; sorting by recent, status, title or rating.
- Personal notes on each resource, reading lists, and links to skills and milestones. Skills show a resource count that opens the Knowledge page filtered to that skill; quarter pages show resources linked to each milestone.
- Habits (Missions > Habits): add habits with a unit and weekly target, log amounts, weekly progress, and a one-click starter set (Fitness, Reading, Japanese, Guitar). A Personal development card was added to the Command Centre.
- Global search (Ctrl+K or the Search button): missions, skills, goals, milestones, projects, habits, resources and resource notes. Items in Trash are not searched. Arrow keys and Enter work.
- Resource categories seeded once as configuration.
- Tests: resource filters and sorting, habit totals, link syncing, migration from a v1 fixture, v1 backup restore, search (37 passing in total).

### Notes
- Not done: tags (the table exists, no UI), separate "attachment reference" field (links are http/https only, leave empty for books or local files), reading list ordering UI, and search over journal entries (Journal arrives in V0.6).
- appVersion is 0.4.0, schemaVersion is 2.

## 0.3.0 - Missions

### Added
- Missions section with Today, Upcoming, Recurring and History tabs.
- Planner: pick available time (20 min, 45 min, 90 min, 2 hours or custom) and get suggested missions by priority that fit. Recommendations only. Missions without an estimate count as 25 minutes.
- Timer with start, pause, resume and finish. It is stored in settings, so it survives reloads. Finishing records a study session, adds the time to the mission and saves completion notes. Study time on the dashboard and practice hours on Skills now fill in from these sessions.
- Skip, reschedule (the original stays in history as rescheduled and a copy is planned on the new date), priority change, and Trash.
- Recurring missions: daily, weekdays or chosen days. The next 7 days are generated when the app opens, when a template changes and when Missions opens. Generation is idempotent and never recreates deleted, skipped or rescheduled days, and never back-fills the past.
- History grouped by date with outcome filter, notes and minutes logged.
- Quick-add now has an optional skill link.
- Tests: suggestions, recurrence rules, timer maths, recurring generation, finish/skip/reschedule actions (29 passing in total).

### Fixed
- Width overrides on shared form controls (Tailwind important modifier).

### Notes
- No migration: schema version stays 1. appVersion is 0.3.0.
- Not done: drag-and-drop ordering (priority selector instead), mission templates beyond recurring ones, calendar view, optional streaks and XP (P2).

## 0.2.0 - Career

### Added
- Career section with four tabs: Overview, Roadmap, Skills, Projects.
- Career goals (add, edit, status, target date) and the three-stage career path reference.
- 12-quarter roadmap created from a chosen start date (four quarters per stage), quarter detail page with editable title, status, objectives and assessment criteria, and milestones (add, complete, move to Trash). The dashboard Career focus card now shows the current open milestone.
- Skills grouped by category with search, current and target level, practice hours derived from study sessions, and evidence records. Job-ready is blocked until practical evidence exists.
- Projects on a four-column board (Planned, In progress, Review, Completed) with move buttons; links accept only http(s).
- Skill categories (Technical, Infrastructure, Education, Language, Physical, Knowledge, Creative) are seeded once as configuration, not sample data.
- Tests: roadmap generation, evidence rule, practice hours, link validation (17 passing in total).

### Notes
- No database migration: schema version stays 1 (the tables already existed). appVersion is 0.2.0.
- Not done in this release: dragging project cards (buttons instead), project tasks, linking skills to milestones and projects (tables exist, no UI yet), and re-checking a Job-ready level if its evidence is later deleted.

## 0.1.0 - Foundation

### Added
- Vite + React + TypeScript project, Tailwind v4 theme tokens (dark default, light supported), Inter and JetBrains Mono bundled locally.
- Dexie database, schema version 1, append-only migration framework, schemaVersion and appVersion stored in settings.
- Repository layer with soft delete, restore and purge; Trash page.
- App shell: collapsible sidebar (8 sections), topbar with backup status and Add mission.
- Command Centre: today progress, study time, goals, today's missions (complete, move to Trash), career focus, finance snapshot (empty state), recent activity. Cards can be reordered and hidden; layout is saved.
- Quick-add mission dialog (React Hook Form + Zod).
- Settings: profile (name, timezone, week start), theme, JSON backup and restore with checksum, schema check, preview and automatic safety download, storage page with persistent-storage request.
- Tests: money helpers, date and dashboard calculations, soft delete, backup round trip, tamper and newer-schema rejection (13 passing).

### Installed versions (pinned by pnpm-lock.yaml)
react 19.3.1, react-router 8.5.1, vite 8.3.8, typescript 7.0.2, tailwindcss 4.3.5, dexie 4.4.7, zod 4.6.7, zustand 5.1.0, react-hook-form 7.92.0, vitest 5.1.0. Recharts and SheetJS are not installed yet (needed from V0.5/V0.6).

### Known issues and not yet done
- shadcn/ui is not installed; src/components/ui has small hand-written primitives instead.
- No ESLint, Prettier, Husky or Playwright suite yet (browser checks so far were run manually).
- Restore replaces all data; merge mode is not implemented. Encrypted backup is planned for V1.0.
- Dashboard reads whole tables; switch to indexed range queries before large datasets.
- Settings routes are Profile, Appearance, Backup and restore, Trash, Storage, About.
