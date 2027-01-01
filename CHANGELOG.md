# Changelog

## Unreleased

- Training now has a dedicated offline Exercise Library, with fifteen illustrated movement cards, Push/Pull/Legs progression paths, responsive card stacking and a reduced-motion fallback.
- Recognize legacy incline push-up and bodyweight squat names when suggesting a workout from existing history. Keep existing workout data and quick logs intact.
- Simplify Training by removing the redundant standalone skill-tree panel and updating the onboarding tour.

## 0.12.5 - Offline Plan Coach

- Open Today and select **What should I do next?** for one recommended action based on your time budget, mission priorities, commitments and goals.
- Resume running or paused work first, or review overloaded plans before taking on more. The coach explains why its suggestion fits.
- The coach is rule-based and works offline without API costs, new permissions, changes to your plan or database migrations.

## 0.12.4 - Adaptive daily planning

- Choose a total time budget for your unfinished missions. Accepted and running missions reserve their estimated time first, and new suggestions fit only the remaining capacity.
- See committed minutes, available time, suggestions and any over-budget warning without losing your existing commitments. The planner no longer recommends a task that exceeds the available time.
- Today's preset or custom time budget, including zero minutes, stays saved across reopening ASCEND. **Use default** returns to your planning preferences, and a new local day starts from the default automatically.
- Planning still works offline. These changes require no new permissions or database schema migration; existing mission history, accepted plans and earned XP are preserved.

## 0.12.0 - Offline music practice (2026-12-19)

- Learn now has 22 guitar lessons and 18 singing lessons. New workshops cover F shapes, chord changes, lead guitar, voice control, falsetto, vibrato and Hindustani ornaments.
- Play synthesized examples inside lessons and follow guitar diagrams. Practice with a metronome, a drone in your saved Sa and guided sessions of 5, 10 or 15 minutes.
- Settings → Updates can hide the in-app APK banner while keeping manual installation available. Android security prompts are unchanged.

## 0.11.1 - Release verification (2026-12-19)

- Isolate unsigned Android notification fixtures from release builds and wait for setup to finish before testing the XP journal.

## 0.11.0 - Guided music practice and XP journal (2026-12-19)

- Find a starting Sa from a hum, repeat it, check Pa and confirm comfort before saving. Pitch Coach gives a first exercise and the Small Steps guitar chords for your key. Microphone access remains optional.
- Learn starts guitar with tuning. Guitar and Hindustani Singing have five-attempt practice checks with a previous result and a next step.
- Reject backups missing a table required by their source version. Older valid exports remain supported.
- The XP journal follows the actual completed mission after rescheduling. Untimed retrospective activity logs remain in history and earn no new XP. Previously earned points are preserved.

## 0.10.0 - Music practice and Pitch Coach (2026-12-19)

### Added

- Fifteen new lessons from beginner to advanced, covering guitar rhythm, chord changes, play-and-sing practice, Hindustani Sa and sargam, alankars, laya, and phrasing.
- Pitch Coach plays a reference and gives live high, low, or on-target feedback for a selected swara. Microphone capture starts only when requested and is never recorded or uploaded. Pitch cues are for held notes, not a grade for singing technique.
- Turn on daily practice for any course to get its next lesson in Missions. Missed practice rolls forward without piling up; completing a practice mission earns ordinary mission XP once.

## 0.9.0 - Career Compass and mission XP (2026-12-19)

### Added

- Career Compass in Career > Overview suggests offline practice across application support, networking, and infrastructure. Add to Today commits only the mission you choose. Completion evidence and manually logged hiring signals stay separate.
- Completed missions earn 10 XP once, including activities logged after the fact. The dashboard tracks a level every 100 XP. Reopening or rescheduling a mission does not grant another award. Reward animations respect Reduced Motion.
- Run `pnpm demo` for a local preview with fictional records in a separate database. The normal web build and APK never seed demo data.

## 0.8.1 - Android updates and daily tracking (2026-12-18)

### Fixed

- Today now lets you recover unfinished missions from earlier days. Move one to today, pick a new date or close it without marking it complete. The dashboard's earlier-mission count links to those actions.
- Schedule a work session for a project task on a chosen date. The project and mission keep a link after rescheduling and restoring a backup. A task can have only one open session at a time, and logging work does not mark the whole task done. Schema 13 adds the optional link; existing missions keep their data.

### Added

- ASCEND now shows an in-app notice when a new Android APK is available. Download it deliberately or choose Later; opt into an Android notification from Settings → Updates.
- Log something you already did from Missions → Today, without scheduling it first. Enter an activity like “I exercised for 30 minutes” to get editable time and category suggestions. The entry appears under Completed today and in History.
- **XP ledger (V090-001).** This release includes the append-only foundation for future XP features. Schema 12 adds the `xpEvents` table; each row stores the amount, reason, rule version, source record, the time the work happened, an optional audit note, a reference to the event it reverses, and a unique dedupe key. There is no editable total: `xpTotal` derives the current XP from the live rows, `xpLedger` lists them oldest first, and `xpForSource` finds the rows for one source. `awardXp` returns the existing row with `duplicate: true` when the same reason and source are awarded again, so a repeated completion cannot grant XP twice. The key comes only from the reason and source record: a new rule version is stored as provenance and does not award the same completion again, and a supplied key cannot override it. `reverseXp` adds one compensating negative row that points at the original, and reversing the same event twice is refused. A manual adjustment needs an explicit dedupe key and may be negative; automatic awards need a source and add points. The repository refuses edits to ledger rows, and trashing a source record keeps its XP. The 11 → 12 backup migration is the identity, a schema 12 fixture joins the upgrade matrix (`tests/fixtures/schema/v12.json`), and tests cover the rules, duplicate (including a race) and reversal cases, source deletion, soft delete and restore, and backup round-trip (`tests/unit/xp-ledger.test.ts`, `tests/integration/xp-ledger.test.ts`). No screen shows XP yet; that comes with the level display (V090-002).

## 0.8.0 - Life goals (2026-12-18)

### Added
- **0.8.0 quality gate (V080-012).** New tests close the 0.8.0 release gate. `tests/integration/goal-release-gate.test.ts` backs up and restores every new record and relation with soft-deleted rows, restores an empty backup and a schema 5 backup from before 0.8.0, and checks a life goal whose children are already in Trash. `tests/e2e/goals.spec.ts` creates a life goal, links a project and a mission to it, completes the mission, checks the **Goal progress** card and opens the goal page; it also checks the empty states on a fresh profile. `tests/unit/goal-dashboard.test.ts` checks the evidence day across a timezone midnight, and `tests/unit/analytics.test.ts` checks the monthly report at the UTC month boundary. No product code changed.
- **Life goals: one broad goal that links your career and finance goals.** Career → Life goals lists long-term goals with a title, description, domain, priority, status, target date, success criteria and an optional parent goal. Each goal has **Link goals**, where you tick the career goals and finance goals that support it. Existing goals stay in Career → Overview and Finance → Goals; nothing is moved or copied. This is the first step of release 0.8.0 (task V080-003).
- **Schema 6 adds two tables, `strategicGoals` and `strategicGoalLinks`.** Existing data is untouched; the 5 → 6 backup migration is the identity, like the earlier table-only upgrades. A schema 6 fixture joins the upgrade matrix (`tests/fixtures/schema/v6.json`).
- **Soft-delete rules for the new tables.** A life goal takes its link rows to Trash with it and puts them back on restore. A career goal or finance goal with a live link cannot be moved to Trash until the link is removed. A life goal with a live sub-goal cannot be moved to Trash. The parent picker hides a goal's own sub-goals, so a goal can never sit under itself. Command palette search finds live life goals under “Life goal”.
- **Missions show why they exist.** The Add mission dialog has a **Life goal (optional)** select. Today, Upcoming and History show “Why: <life goal>” under each linked mission, and a rescheduled copy keeps the link.
- **Milestones, projects, project tasks and skills show why they exist.** The add forms for milestones (Quarter detail), projects (Projects board) and skills (Skills) each have a **Life goal (optional)** select, and the record shows “Why: <life goal>” under its name. Project tasks store the same optional link; they have no screen yet. The shared line is `src/components/ui/GoalWhy.tsx`.
- **Schema 7 adds a `strategicGoalId` index on `missions`.** Old mission rows are unchanged and count as having no life goal. The 6 → 7 backup migration is the identity. A schema 7 fixture joins the upgrade matrix (`tests/fixtures/schema/v7.json`).
- **Schema 8 adds a `strategicGoalId` index on `milestones`, `projects`, `projectTasks` and `skills`.** Old rows are unchanged and count as having no life goal. The 7 → 8 backup migration is the identity. A schema 8 fixture joins the upgrade matrix (`tests/fixtures/schema/v8.json`).
- **Projects link to milestones and skills, and a project detail view shows all its links.** Open a project from the Projects board (or from search) to see its life goal, description, deadline, repo link, linked milestones and linked skills. **Link milestones** and **Link skills** open checklists and save with `setProjectMilestones` and `setProjectSkills` in `src/services/projectActions.ts`. The detail page is `/career/projects/:projectId` (`src/features/career/ProjectDetail.tsx`). A milestone in the list links to its quarter. `FormDialog` now uses `useId` for its title, so a page with more than one dialog announces the correct title.
- **Life goals show movement at a glance.** Each life goal in Career → Life goals shows how many linked missions are done (“2 of 5”) with a small progress bar, and lists its active linked career and finance goals. Linked career goals that are paused, achieved or dropped show under “Not active” with their status. Finance goals have no status field, so a live linked finance goal counts as active. The summary comes from `lifeGoalProgress` in `src/services/calculations/career.ts`.
- **Schema 9 adds the `projectMilestones` join table.** Existing data is untouched; the 8 → 9 backup migration is the identity. A schema 9 fixture joins the upgrade matrix (`tests/fixtures/schema/v9.json`). `projectSkills` already existed in schema 1 and is now surfaced in the UI.
- **Soft-delete rules for project links.** A project takes its milestone and skill link rows to Trash with it and puts them back on restore. Trashing a milestone or a skill removes its project link rows (and `milestoneSkills` rows) the same way. Project link rows are restored only when their own parent is restored.
- **Soft-delete rule for life-goal links.** A life goal with a live sub-goal, mission, milestone, project, project task or skill pointing at it cannot be moved to Trash. A trashed record does not block the goal. This completes the link part of task V080-004.
- **Project tasks on the project page, and Convert to mission.** The project detail page now has a **Tasks** card: add a task with an optional life goal, tick it done, move it to Trash, and press **Convert to mission** to create a planned mission for today. The mission copies the task title and description (“From project: <project>”) and takes the task's life goal, or the project's life goal when the task has none. The task stays on the project. `convertTaskToMission` in `src/services/taskActions.ts` does the write. A project now takes its tasks to Trash with it and restores them together.
- **Detail pages with relationship chips.** Each life goal title (in Career → Life goals, search, and every “Why” line) opens `/career/goals/:goalId` (`src/features/career/LifeGoalDetail.tsx`). It shows the goal, its parent and progress, plus chips for linked career and finance goals, sub-goals, projects, milestones, missions, tasks and skills; each chip opens the record's page. Each mission title (Today, Upcoming, History and search) opens `/missions/mission/:missionId` (`src/features/missions/MissionDetail.tsx`) and shows its life goal, skill, category, notes and study sessions. The shared chip is `src/components/ui/RelationChip.tsx`. No schema change.
- **Milestones link to skills.** Each milestone in Quarter detail has a **Link skills** button that opens a checklist, saved with `setMilestoneSkills` in `src/services/skillActions.ts` without duplicate rows. Linked skills show as chips under the milestone. The Skills screen now shows chips for the projects and milestones that use each skill, and links to their pages. The `milestoneSkills` table already existed in schema 1.
- **Project tasks have full CRUD.** On the project detail page a task can be added, ticked done, edited (title and life goal), converted to a mission, and moved to Trash. A ticked task stores **Done <date>** in a new optional `completedAt` field.
- **Job-readiness stays honest when evidence goes away.** Removing a piece of skill evidence now runs `removeSkillEvidence` in `src/services/skillActions.ts`. If a Job-ready skill (level 6) has no live practical evidence left, it drops to level 5 and in progress. Undo restores the evidence and the level. The Skills screen shows the change in a toast.
- **Schema 10 adds an optional `completedAt` on project tasks.** No new store or index; old task rows are unchanged and count as having no completion date. The 9 → 10 backup migration is the identity. A schema 10 fixture joins the upgrade matrix (`tests/fixtures/schema/v10.json`).
- **Guided setup on first launch (V080-006).** A new install opens `/setup` (`src/features/onboarding/SetupPage.tsx`) with four optional steps: your name and timezone, the life domains to show, one or more current goals, and your usual free time windows plus preferred mission durations. Every step has **Skip this step**, and **Skip setup** leaves without writing answers. Later, Settings → Profile → **Guided setup** has **Open setup**. An install from before this version counts as set up, so an update never opens setup on its own. Setup writes only the answers you give: settings and life goals, with no sample transactions, missions or achievements. Saving a step again (for example after **Back**) does not add the same goal twice. The logic lives in `src/services/onboarding.ts`.
- **Setup preferences change the screens.** Active domains hide life goals in other domains from Career → Life goals (the goals stay saved, with a note and a link to Setup). Preferred mission durations appear in the Missions → Today “I have” chips and the shortest becomes the first choice.
- **Personal planning preferences (V080-007).** Settings → Profile → **Planning preferences** holds your planning style (Balanced, Quick wins, Deep focus), mission size (15, 30 or 60 minutes), optional working/study hours, optional quiet hours and priority areas. Mission size sets the default estimate in the Add mission dialog. Today adds optional **Low / Normal / High** energy chips per day and a **Skip check-in** button. In Today suggestions, priority areas come first; Quick wins, low energy or quiet hours put the shortest missions first; Deep focus puts the longest missions that fit first; inside working hours the “I have” minutes are capped to the time left. Only the preferences screen and the energy check-in write these settings, never an inference or a background rule. No schema change: all values are `settings` rows, so backups and restores carry them automatically. Logic lives in `src/services/planning.ts`.
- **Daily plan confirmation (V080-011).** Today has a **Daily plan** card built from the deterministic suggestions and your planning preferences. It shows committed work separately from suggestions that still wait for a decision, with committed minutes, suggested minutes and the estimated total workload. Each suggestion has **Accept**, **Edit** (title, estimate, priority) and **Skip** actions. **Confirm plan** accepts all suggestions at once, and **Reopen plan** lets you review them again. Accepted ids are stored in the `dailyPlan` setting for the local day only. Logic lives in `src/services/dailyPlan.ts`. No schema change.
- **Goal progress dashboard (V080-010).** The Command Centre has a new **Goal progress** card. Each active life goal shows linked mission progress, milestone progress, its next open milestone with a link to that quarter, and up to two recent evidence items: completed linked missions and skill assessments for skills linked to the goal. A goal with no evidence yet or none newer than 14 days is marked **Needs attention** and listed at the top. The card can be reordered or hidden with **Customise**, and older saved layouts get the new card added automatically. Logic lives in `goalProgressCards` (`src/services/calculations/goalDashboard.ts`). No schema change.
- **Goal-aware mission details (V080-009).** Each mission page now has a **Why this matters** card. It names the linked life goal and its parent goal, the linked skill and its level target, and the projects and milestones that share the same life goal, with chips that open each one. **Edit links** on the mission page changes only the optional life goal and skill, so the date, recurrence template, status and estimate stay the same. The Add mission dialog keeps both selects optional and says so, and a mission with no goal explains that this is fine for small tasks. Logic lives in `explainMissionWhy` (`src/services/calculations/missions.ts`) and `updateMissionLinks` (`src/services/missionActions.ts`). No schema change.
- **Personal context record (V080-008).** Settings → Profile → **Personal context** holds ambitions, constraints, strengths and current responsibilities. You can add, edit, confirm and move items to Trash (with Undo and Trash restore). Items you type are marked **Confirmed** with their source (“You added this”), added date and confirmed date. **Suggest from my goals and skills** proposes items from active life goals and skills at level 4 or higher only; nothing is saved until you add it, and added suggestions stay **Inferred · not confirmed** with a **Confirm** button until you accept them. Journal entries, notes and finance records are never an input, so sensitive detail is not stored here by default. Command palette search finds live items under “Context”. Logic lives in `src/services/contextProfile.ts`.
- **Schema 11 adds the `contextItems` table.** Existing data is untouched; the 10 → 11 backup migration is the identity. A schema 11 fixture joins the upgrade matrix (`tests/fixtures/schema/v11.json`). A context item has no children, so moving it to Trash is allowed and restoring it is symmetrical.
- **Tests: planning helpers, preference saving,** clearing, ignoring bad values, per-day energy, onboarding not overwriting them and backup round-trip (`tests/unit/planning.test.ts`, `tests/integration/planning.test.ts`), planner style, energy, quiet-hours and priority-area ordering (`tests/unit/missions.test.ts`), plus the existing onboarding tests: onboarding helpers, first launch vs existing install, saving only the answers given, a repeated goal save adds no duplicate, no sample data, skip without writes, backup round-trip (`tests/integration/onboarding.test.ts`), plus the existing relationship tests: linking and unlinking without duplicates, links kept apart per goal, cascade and restore, blocked deletes for linked career and finance goals, blocked delete for a parent goal, mission link kept on reschedule, blocked delete for a goal with a live mission, milestone/project/task/skill links block the goal delete, search, project-to-milestone and project-to-skill links, project link cascade and restore (`tests/integration/strategic-goals.test.ts`, `tests/integration/missions.test.ts`, `tests/integration/project-links.test.ts`), life goal relation grouping (`tests/unit/career.test.ts`), task-to-mission conversion plus project-task cascade (`tests/integration/task-conversion.test.ts`), and milestone–skill links plus job-readiness recompute (`tests/integration/skill-links.test.ts`). The Life goals screen, the mission “Why” line and the project detail view (link and unlink milestones and skills, links kept after reload, milestone link to the quarter) were checked in a browser. The new life-goal and mission detail routes join the E2E route list (`/career/goals/sg-1`, `/missions/mission/mis-today-1`), and `/setup` joins it too. The fresh-install redirect, all four setup steps, skip, the saved answers, the dashboard greeting, the new Today duration chip and the **Open setup** link were checked in a browser on a fresh profile.

## 0.7.9 - The Install button goes away when the app is up to date (2026-12-16)

### Fixed
- **The Install APK button stayed after the app was already current.** Settings → Updates remembered the last APK it was offered (`updateApkAvailable`) and showed **Install** from that stored value alone. After the APK had been installed and a later check found nothing newer, the button stayed on screen. `runUpdateCheck` in `src/services/update/index.ts` now clears the remembered APK when the check ends as up to date. A check that still offers a newer APK keeps it. Pinned by an integration test in `tests/integration/update-flow.test.ts`: a stored APK is gone after an up-to-date check. Not yet seen on a real phone.

## 0.7.8 - The APK update makes its folder first (2026-12-15)

### Fixed
- **The full APK download failed on every phone with "No such file or directory".** Settings → Updates offered the full APK, then stopped with `Error downloading file: /data/user/0/app.ascend.desktop/cache/updates/ascend-0.7.6.apk: open failed: ENOENT (No such file or directory)`. The Capacitor Filesystem plugin's `downloadFile` does not create a missing folder on Android, even with `recursive: true`, so the first download into `cache/updates` had no folder to write to. `installApkUpdate` in `src/services/update/index.ts` now calls `Filesystem.mkdir` for the `updates` folder in the cache before the download and ignores "already exists". A phone on 0.7.5 or older could not update by the web bundle either, because those releases need a newer Android app; this APK is the one it can install. The fix is pinned by `tests/unit/apk-update.test.ts`: the folder call comes before the download, an existing folder does not stop it, and a wrong digest still deletes the file and never opens the installer. Not yet seen on a real phone.

## 0.7.7 - A learning knowledge base, starting with guitar (2026-12-15)

### Added
- **Lessons inside the app, with their own subjects and courses.** Knowledge gains a second tab, **Learn**. A subject (Guitar first) holds courses, and a course holds short lessons. A lesson is text, its sources with the date they were checked, and 3 to 5 check questions: a choice or a short typed answer, each with an explanation. Guitar starts with one course, Open chords, and three lessons: the C major chord, the G major chord, and standard tuning and frets. Lesson content is code (`content/`, types in `src/content/types.ts`), lazy-loaded per subject and checked by `src/content/validate.ts` against the rules in `docs/LEARNING-KB.md`. It never enters the database or a backup, so a lesson opens with no table read and a backup holds only your progress.
- **Review cards that bring checks back on a schedule.** Finishing a lesson creates one card per check. A check answered right on the first try starts at step 1, anything else at step 0. Reviews use a fixed five-step table — 1, 3, 7, 14 and 30 days — with three ratings: Again, Hard and Good. The buttons show keys 1, 2 and 3. The Review screen shows the cards due today, at most 20 in a session, and skips cards whose lesson or check is no longer in the app without deleting them. Cards are stored apart from the question text, so a fixed typo reaches every card at once. `src/services/calculations/learning.ts` holds the pure rules and `src/services/learning.ts` the actions.
- **Progress that fits the rest of the app.** The Knowledge page sits under one layout with Resources and Learn tabs, and the command palette finds subjects and courses. The Command Centre shows a "Reviews due" link when something is waiting. Reset progress moves the lesson row and its cards to Trash together, and Undo or Trash restores both. A finished lesson links to the next one.

### Changed
- **Schema 5 adds two tables, `lessonProgress` and `reviewCards`.** `lessonProgress` is keyed by the lesson id, so one lesson can never have two progress rows. `reviewCards` has a unique index on lesson and check. Existing data is untouched; the 4 → 5 backup migration is the identity, like the earlier table-only upgrades. A schema 5 fixture joins the upgrade matrix (`tests/fixtures/schema/v5.json`).

## 0.7.6 - A journal line becomes a mission only once (2026-12-14)

### Fixed
- **The same journal line could become two missions.** The "From this entry" box read only the text of the entry, so after a reload it offered a line again that had just been added. A second tap made a duplicate mission for the same day. The box now also reads the missions planned for that day, and leaves out any line whose title matches one of them, whatever the case, spacing or final full stop. A mission on another day, a completed mission and one in the Trash do not hide the line. `withoutPlanned` in `src/lib/journalTasks.ts` does this, and `tests/unit/journal-tasks.test.ts` pins the four cases.

### Added
- **A journal entry offers its own work as missions.** Under the entry, a "From this entry" box lists up to five lines that read like work — a bullet or numbered item, or a sentence with a cue such as "I need to", "I should" or "remember to". Each has **+ Add as mission**, which plans it for today and names it after the action, with the cue words removed ("I should send the invoice." becomes "Send the invoice"). Questions, short fragments and plain prose are ignored, repeats are dropped, and a long line is cut at a word. It is `src/lib/journalTasks.ts`, a rule pass over text that is already on the device: no model, no download, no network call, no cost. The writer confirms every mission; nothing is created without a tap.

## 0.7.5 - The update check gets past the WebView (2026-12-14)

### Fixed
- **"Failed to fetch" in Settings → Updates, so no update could ever arrive.** The app is served from `https://localhost`, so the release file on github.com is another origin, and GitHub answers without an `Access-Control-Allow-Origin` header. The WebView therefore refused the request before the app saw an answer, and 0.7.4 recorded "Failed to fetch" on every check: baked-in address, correct file, no download. The release file is now fetched by native code (`CapacitorHttp`, already part of `@capacitor/core`), where an origin rule does not apply. The browser build still uses a plain `fetch`. `tests/unit/update-fetch.test.ts` pins both paths, and the fix was seen on an emulator: published 0.7.4 says "Failed to fetch", the fixed build says "ASCEND is up to date. (0.7.4)".

## 0.7.4 - Updates must be signed (2026-12-14)

### Changed
- **The app now refuses any release it cannot verify.** An Ed25519 key pair was made for this repository: the public key is a repository variable (`UPDATE_PUBLIC_KEY`) and is compiled into every Android build, and the private key is a repository secret (`UPDATE_SIGNING_KEY`) that signs `latest.json`. Until now the SHA-256 in `latest.json` was the only check, and that file comes from the same server it describes, so a host that could change one could change both. From this version on, a manifest with a missing, invalid or non-Ed25519 signature is refused before any download, and Settings → Updates says which case it was. The release workflow stops if the public key is set but the signing secret is empty, and it stops if the file it wrote has no signature, so a broken signing setup cannot reach the download page. The private key is kept outside the repository; the public half is listed in `docs/UPDATES.md`.

## 0.7.3 - The app finds its own update feed (2026-12-14)

### Added
- **A new install updates itself with no address to paste.** The Android build now compiles the public release feed into the app as the default update address (`scripts/release-url.mjs`, used by `scripts/build-web-android.mjs`), so Settings → Updates shows it filled in and the first check runs on the first launch. `VITE_UPDATE_MANIFEST_URL` still replaces it at build time, and the Settings field can still replace it on one phone. The address is the GitHub "latest release" file of this repository, `https://github.com/UserAsAdmin101/ASCEND/releases/latest/download/latest.json`, which needs no login. The site build is unchanged. A test (`tests/unit/release-url.test.ts`) fails if the built-in address and the one in `docs/UPDATES.md` ever differ.

## 0.7.2 - No cached shell inside the app (2026-12-14)

### Fixed
- **The APK shipped a service worker it never used.** `pnpm build` emits `sw.js` for the website, and `cap sync` copied it into `assets/public` — the published 0.7.1 APK holds `assets/public/sw.js`. Inside the app the worker was never registered, but the file was there for the WebView to serve, and a cached shell is exactly what beats the native update. `pnpm android:web` (`scripts/build-web-android.mjs`) now builds the Android bundle with `BUILD_TARGET=android`, which stops `vite.config.ts` from emitting the worker, and fails the build if a worker file still lands in `dist/`. `scripts/build-android.mjs` also deletes a stale `sw.js` or `workbox-*.js` from `android/app/src/main/assets/public` before Gradle runs, and refuses to build if one survives. The website build is unchanged: `pnpm build` still emits `/sw.js`.

### Added
- **A thumb slide from the left edge opens the menu on a phone.** The drawer was only reachable through the top bar button. A touch that starts within 72 px of the left edge and moves at least 56 px to the right now opens it, and a slide back to the left closes it. A mostly vertical move is ignored, so scrolling a page or a table never pulls the menu out, and the gesture is switched off from `md` up, where the sidebar is always visible. The 72 px is there because Android gives the outer strip of the screen to its own back gesture: on the emulator, a slide that started on the edge left the app instead of opening the menu.
- **Desk notes: one card that says what needs attention.** A new dashboard card (`src/lib/tips.ts`) reads only local data and prints up to three short lines, each with the link that fixes it: missions from earlier still open, a day with nothing planned, no backup or one older than a week, habit targets not met, no accounts recorded, a week under half done, no active goal. It is a rule engine, not a model — no download, no network call, no permission, and it keeps the rule that the update check is the app's only network call. It sits in the card list like every other card, so it can be reordered or hidden with **Customise**.
- **The release workflow opens the APK on an emulator before it publishes.** A device bug that a desktop build cannot show (0.7.0 crashed before its first screen) now stops the run instead of reaching the download page. `scripts/android-smoke.sh` installs the exact file the run would upload, starts it, and waits for `Current bundle loaded successfully` — the line the native updater writes only after the web bundle calls `notifyAppReady()`, which is also the gate a phone applies before it keeps an update. It fails on `FATAL EXCEPTION`, on a missing health line, or on an app that is no longer running, and keeps a screenshot with the other run artifacts. Dry runs execute it too, so the check can be proven without publishing.

## 0.7.1 - The Android app opens again (2026-12-10)

### Added
- **Download link for the Android app.** Settings → About ASCEND shows a **Download 0.7.0** button that points at this version's APK on the release page, beside an **All releases** link for the case where the site is a version ahead of the release. The address is built in `src/lib/releases.ts` from the app version, and the buttons use the same look as the rest of the app through a new `buttonClass()` in `Button.tsx`. The block is hidden inside the Android app, where it would download the app again. `README.md` carries the same link, so the app can be installed from GitHub while the site stays behind its login gate.

### Fixed
- **The release APK opened and closed again on Android.** The minified build removed the constructors that AndroidX Startup and WorkManager look up by name, so every release install died before the first screen with `Unable to get provider androidx.startup.InitializationProvider`. `android/app/proguard-rules.pro` now keeps `androidx.startup`, `androidx.work` and every Room database (its no-argument constructor included). Reproduced and cleared on an Android 37 emulator.
- **`notifyAppReady()` never reached the native updater.** Capacitor hands a plugin back as a Proxy that answers every property with a function, so `await` on it called a method named `then` that does not exist (`"CapacitorUpdater.then()" is not implemented on android`). Every call was lost, the native layer waited 15 seconds and then treated the app as unhealthy — which, after a web update, would have rolled a good bundle back. `src/services/update/native.ts` now returns plain objects of closures for both the updater and the APK installer. On the emulator the launch now logs `'notifyAppReady()' was called` and `status: "success"`.
- **The updater plugin sent anonymous statistics to Capgo.** `statsUrl` defaults to `https://plugin.capgo.app/stats`, and a launch was posting there — against the rule that the update check is the app's only network call. `capacitor.config.ts` sets `statsUrl: ''`; no statistics request appears in the launch log after the change.

## 0.7.0 - Automatic updates (2026-12-09)

### Added
- **Free automatic app updates** (plan task 1, tier A). The Android app checks a public release file on start and whenever it returns to the foreground, at most once every six hours, and downloads a new web bundle in the background. `@capgo/capacitor-updater` (MPL-2.0, 9.0.6 — the reason for a dependency that is not hand-written: swapping the running bundle and rolling back when it fails is native code, and the alternative was writing that native code) runs in manual, self-hosted mode with `autoUpdate: 'off'`, so no Capgo account, cloud or paid plan is involved. The app reads `latest.json` itself, passes its SHA-256 to the plugin's `download()`, pairs that with `next()` so a bundle applies on the following cold start instead of under someone mid-task, and calls `notifyAppReady()` only after `bootstrap()` and the shell's first render both succeed; if that call never comes the native layer rolls back within 15 seconds. `src/services/update/manifest.ts` accepts only https URLs, lowercase SHA-256 digests and `x.y.z` versions, does nothing when the release is not newer, refuses a lower `schemaVersion` (never downgrade data), refuses a missing or invalid Ed25519 signature once `UPDATE_PUBLIC_KEY` is compiled in, and offers the APK instead of a bundle when `minNativeVersionCode` is above the installed `versionCode`. A failed check is silent everywhere except Settings → Updates: no error screen, no blocked boot.
- **Settings → Updates.** Current version and schema, the last check time, the outcome in words (up to date, ready to restart, needs full APK, refused, failed, waiting for Wi-Fi), the release notes, Check now, Restart now, Install APK, the automatic-update and Wi-Fi-only switches, the release address, the privacy statement and the pre-update copies below. Nothing sits at the bottom of the screen.
- **A version that rolls back is skipped, not retried on every launch.** A queued bundle becomes the running bundle on the next cold start, so after a healthy launch the app compares what is running with what it queued. If they differ, the update never started and the native layer reverted it; that version is remembered (`updateSkippedVersion`) and no longer downloaded, no longer offered as an APK, until a newer release appears. Settings → Updates names the version and its date with a **Clear** button that forgets it; the last check reads "skipped" until then. A damaged remembered value is ignored rather than blocking every future update. Tests: the skip, a newer release clearing it, Clear followed by a new download, a non-version value, the rollback found after boot, the queued bundle cleared once it starts, and a plugin that cannot answer leaving the record alone.
- **APK self-update** (tier B). `REQUEST_INSTALL_PACKAGES` is added, the existing FileProvider gains a cache path for downloaded APKs, and a small app-local plugin (`ApkInstallerPlugin.java`, registered in `MainActivity`) opens Android's installer after the app has checked the file's SHA-256 itself. Android still asks the user to confirm, and to allow "install unknown apps" the first time; the plugin opens that settings screen and says what to do instead of failing silently.
- **Data safety around updates.** Before a bundle that raises the database schema is queued, a full backup is written to the app's private `ascend-updates/` folder, keeping the last two; Settings → Updates lists them with Restore and Delete. An update is never applied while a mission timer runs or the Journal has unsaved text (the Journal now reports that state), and the toast says it will wait. The copies are not password-encrypted — the app cannot ask for a password in the middle of an automatic update — and `docs/UPDATES.md` says so instead of implying otherwise.
- **Release workflow.** `.github/workflows/release.yml` runs on a `v*` tag: `pnpm check`, build, zip `dist/`, build the signed release APK with the keystore from GitHub Secrets, write and sign `latest.json` with `scripts/release-manifest.mjs`, and publish all three to a release in this repository, whose public assets need no login: the run's own token is enough, and a separate releases repository plus a personal access token stay optional. **Run workflow** with `dry_run` on builds and checks the same three files and keeps them as a run artifact without publishing anything — that is how the pipeline was proven. The tag must match `package.json`, and a release without a keystore stops instead of publishing an unsigned APK. `pnpm release:manifest` writes the same file by hand. `docs/UPDATES.md` covers the one-time setup, the manifest contract, the device checklist and the keystore warning.
- Tests: manifest validation (https, digest, version, size, date), semver ordering, the up-to-date / downgrade / APK / web decisions, signature verification against the release script's own output (including a tampered manifest and a wrong key), the six-hour window and clock jumps, the Wi-Fi rule, the download/queue flow, a checksum mismatch, an interrupted download that retries after the window, the automatic-update switch, the boot-ready gate and its failure case, applying now versus a running timer or unsaved Journal text, and snapshot pruning. 25 unit tests and 18 integration tests added (220 passing in total); `Settings → Updates` is in the axe route list and has its own browser check.
- **Release signing for handing the APK to friends.** `android/app/build.gradle` loads `android/keystore.properties` (gitignored) into `signingConfigs.release`, and `buildTypes.release` uses it; without that file debug builds are unchanged. `pnpm android:release` builds, syncs and runs `assembleRelease`, and stops with a clear message when the properties file is missing, so an unsigned APK is never mistaken for a finished one. No keystore is created or committed: `docs/ANDROID.md` has the `keytool` command, the properties format, the output path and the rule for bumping `versionCode`/`versionName` before each hand-out.
- **A broken `keystore.properties` names its missing key.** A file that exists but leaves out (or blanks) `storeFile`, `storePassword`, `keyAlias` or `keyPassword` now fails Gradle configuration with that key quoted in the message, instead of a NullPointerException inside signing; surrounding spaces are trimmed away.
- **`pnpm version:bump patch|minor|major|x.y.z`** raises `versionCode` by one and sets `versionName` and `package.json`'s `version` to the same value in a single command, refusing a version that does not move forward, so the three numbers cannot drift apart before a hand-out.
- **Android app** (plan task A26). The same `dist/` build packaged with Capacitor 9 as a sideloaded APK: it runs from the app's own WebView at `https://localhost`, so the Vercel login gate plays no part and the data stays in that phone's IndexedDB. Native differences are one module (`src/lib/platform.ts`): no service-worker registration inside the app (the APK ships the shell, so an update is a new install), backups leave through the Android share sheet instead of a non-existent download manager (written to the cache, then Files/Drive/whatever the user picks), and hardware back navigates the router before exiting. `android:allowBackup` is off, so Google's backup never lifts the database off the device. Launcher icon, adaptive icon and launch splashes are painted by `scripts/generate-android-icons.mjs` from the same mark as the web icons, through the shared `scripts/png.mjs`; that move also fixed the icon generator's scale, which had been making the maskable icon larger than the plain one and pushing it outside the safe zone. Build steps and requirements are in `docs/ANDROID.md`.
- **Installable PWA** (plan task A9). A `manifest.webmanifest` (standalone, paper theme colour, `start_url: /`) plus a 192 px icon, a 512 px icon and a maskable 512 px icon, generated by `scripts/generate-icons.mjs` with zlib and a small PNG encoder rather than a new dependency. `index.html` links the manifest and an Apple touch icon. A hand-written service worker is emitted as `/sw.js` at build time by a small Vite plugin, with the app version and a per-build id substituted into its cache name, so a new build never reuses an old shell. Navigations are network-first (a deploy is picked up while online, the cached shell is only the offline fallback); fingerprinted `/assets/*` are cache-first; `activate` deletes every older `ascend-` cache. No new dependency.
- **Update prompt and schema guard** (plan task A18). A waiting worker never takes over on its own: the app shows "A new version of ASCEND is ready" with a Reload button, which messages `SKIP_WAITING` and reloads on `controllerchange`. Before the database is opened, startup compares the stored `schemaVersion` with the code's; if the browser holds newer data than the page, it shows an "Update ASCEND" screen with a Reload button instead of Dexie's version error. `indexedDB.databases()` is used so the check never creates a database.
- **The automatic safety copy taken before a restore is now password-protected** (A16 follow-up). Restoring no longer writes a readable copy of everything into Downloads. When the file being restored was itself encrypted, the password just typed is reused for the safety copy; for a plaintext file the preview asks for one. If the safety copy cannot be encrypted, nothing is replaced.
- **Backup reminder** (plan task A20). A banner under the page header appears when the last backup is 14 days old or 50 records have been added since, with "Back up now" and "Remind me later" (a one-week snooze). It stays off Settings → Backup and stays quiet for the first week of use, or while there are no records to lose. `recordBackupMade` now also stores `recordsAtLastBackup`, and bootstrap stores `firstUsedAt` once. Tests: the quiet first week, never backed up, fresh and stale backups, the record threshold, deleted records not counting as negative, snooze, an invalid snooze value, two timezones, the message text, and the settings written by a backup. The banner is audited by axe in light and dark inside the E2E spec.
- Tests: the schema guard reading a newer database, an equal one, a missing row, a missing database (and not creating it); the manifest and every icon served by a real build; the worker controlling the page and the dashboard still rendering with the network switched off; and a genuinely changed `sw.js` producing a waiting worker, the prompt, and the reload into it. 164 unit and integration tests plus 3 PWA end-to-end tests.
- **Password-encrypted backups** (plan task A16). "Protect it with a password" on Settings → Backup and restore seals the download with AES-256-GCM, using a key derived from the password with PBKDF2-SHA-256 at 600 000 iterations, a random 16-byte salt and a 12-byte IV, all stored in the file. The plaintext envelope is unchanged underneath, so validation, the checksum and the backup migrations are reused. Restoring an encrypted file asks for the password first and shows the same preview. The header is authenticated as AES-GCM additional data, so an edited schema version, salt or iteration count fails to open instead of restoring something different. A wrong password and a damaged file share one message, because the cipher cannot tell them apart. The UI states plainly that a forgotten password means an unrecoverable backup; ASCEND never stores it. No new dependency: Web Crypto only.
- Settings → Storage now reports whether the browser **actually granted** persistent storage, with a re-check button, and explains that the browser decides by itself and may still refuse.
- Tests: encrypted round trip, no readable records in the file, wrong password, one flipped character, truncated file, edited header, unsupported iteration counts, non-envelope input, plaintext validation refusing a sealed file, an encrypted backup from an older schema restoring, a refused file leaving data untouched, and a short password being refused. 146 passing in total.

### Fixed
- **A restore no longer revives a record trashed earlier.** Deleting a habit (or a reading list) stamps it and its live children with one `deletedAt`, and a restore brings back exactly the rows with that stamp. Two deletes in the same millisecond produced the same stamp, so restoring the habit also brought back a log that had been in Trash before it — first seen as an intermittent failure of `tests/integration/integrity.test.ts` on a fast machine. The new stamp now steps past any stamp the parent's children already carry (`freshStamp` in `src/database/integrity.ts`), and a test with a frozen clock pins the case. 221 tests pass.
- **The release workflow runs on Linux.** Four faults stopped it: `android-actions/setup-android` installs the legacy `tools` package that current SDK repositories no longer publish; the Android 17 platform is `platforms;android-37.0`, not `android-37`; the Capacitor CLI needs Node 24; and `android/gradlew` was committed without the executable bit. The SDK step now installs the two packages directly, the runner uses Node 24, and the wrapper is executable in git.

### Not done
- The publish path had only run as a dry run on this repository — `pnpm check`, the signed APK, `latest.json` and the artifacts — before this tag, so the `v*` tag run is the first real one. No Ed25519 key exists yet, so signature checking is unexercised on a device. `docs/UPDATES.md` lists the one-time setup and a device checklist.
- The debug APK builds with the updater plugin and the new permission (`pnpm android:build`, `aapt dump permissions`), but it has not been launched and no phone was attached: the installer dialog, the "install unknown apps" detour, the 15-second rollback and the ready toast are unobserved. The native behaviour is covered only by the fakes in the integration tests. The updater plugin's own manifest also adds `WAKE_LOCK`, `ACCESS_NETWORK_STATE`, `RECEIVE_BOOT_COMPLETED` and `FOREGROUND_SERVICE` to the APK.
- Pre-update copies are stored in the app's private folder but not password-encrypted; the update cannot ask for a password mid-flight. Encrypting the database at rest would change that and is planned with app lock (release 1.0.0).
- Task 2 (mobile layout), task 3 (game layer) and task 4 (notifications, automatic backups, app lock, sync) are untouched; this release is task 1 only.

### Changed
- **Backup reminder fixes** (0.6.1 follow-up, seen in the release APK). The banner stacked its icon, sentence and buttons on one wrapping row, and `flex-1 min-w-0` let the sentence shrink until it was one word per line on a phone; the text now takes the row and the buttons sit below it on narrow screens, going back inline from `sm`. The record count added up every Dexie table, so settings and the 40 seeded categories made a fresh install with one mission claim "50 records"; `countRecords` in `src/database/records.ts` now counts soft-delete rows except `settings` and `categories`, and both the banner and `recordBackupMade` use it, so the threshold compares like with like. A new test counts a settings row, two categories and one mission and expects 0 before the mission and 1 after, both in the counter and in what a backup records. The never-backed-up sentence now agrees with the count, because the honest number made "1 records … removes them" visible.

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
- **Android back closes the menu drawer first** (A26 follow-up). The drawer is not a history entry, so back used to leave the app while the menu was open. `backAction` in `src/lib/platform.ts` now decides in order: drawer open → close it, history available → go back, otherwise exit; the native listener only feeds it state, and the three cases are unit-tested.
- **A dismissed share sheet is not a backup** (A26 follow-up). In the Android app the export now reports what actually happened: the Share plugin names the app that received the file, rejects when the sheet is dismissed, and resolves with an empty id when it cannot say. Only a browser download or a share that named its target records `lastBackupAt`, so the reminder no longer says "Backed up today" when nothing was saved. A cancelled or unconfirmed hand-off deletes the cache copy, leaves a plain notice on Settings → Backup and restore, and offers "I saved the file" in the unconfirmed case. A restore is refused while its encrypted safety copy has not been confirmed as leaving the app, and the command palette and the section error screen follow the same rule.
- **Layouts survive narrow windows and phones** (part of A26). The sidebar becomes a drawer under 768 px with a menu button, the topbar drops density, the search field and button labels there, and page padding shrinks. Knowledge's three-column grid used viewport breakpoints while the 236 px sidebar ate the same window, so at ~1100 px the middle column collapsed to ~90 px and "Add resource" spilled over the detail panel; it now uses container queries (filters + list from 720 px, the detail column from 1180 px) and shows one column on a phone, with the selected resource replacing the list and a "← All resources" way back.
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
