# ASCEND — Versioned Development Roadmap

**Roadmap baseline:** ASCEND `0.7.9`  
**Baseline date:** 16 December 2026  
**Companion document:** `PRD.md`  
**Status:** Proposed roadmap; release versions are planning targets, not promises or calendar commitments.

---

## Implementation update · 19 December 2026

The released v0.9.0 covers Career Compass and mission XP. The released v0.10.0 covers music, daily practice and Pitch Coach. The planning IDs below describe scope, not release history. The AI work in V0100 remains separate. Use CHANGELOG.md for shipped features. XP Journal, safer restores, the tonic check and practice benchmarks are under review in the isolated Studio branch.

## 1. How to use this roadmap

This document is the implementation sequence for the ASCEND PRD. The coding agent must use it together with the current source tree and changelog.

### 1.1 Priority labels

- **P0 — Release blocker:** Required for correctness, security, data safety or the release's core promise.
- **P1 — Important:** Expected for a coherent, useful release.
- **P2 — Later:** Valuable but can be deferred without undermining the release.

### 1.2 Status labels

- **DONE:** Present in the 0.7.9 codebase and should be preserved.
- **PARTIAL:** Some data structures or behavior exist, but end-to-end workflow or UX is incomplete.
- **TODO:** Not implemented as a complete capability.
- **AUDIT:** Inspect current code and tests before deciding whether implementation is still needed.

### 1.3 Versioning policy

- Patch versions (`0.7.10`, `0.7.11`, etc.) are for fixes, hardening and small improvements without intentionally changing product scope.
- Minor versions (`0.8.0`, `0.9.0`, etc.) introduce coherent feature groups and additive database changes.
- `1.0.0` means the product is dependable enough for a broader public release, not that every long-term AI ambition is complete.
- Do not assign a release number to a half-finished feature. Release only when the acceptance gate is met.
- Dates are intentionally omitted. Ship based on verified quality, not arbitrary deadlines.

### 1.4 Non-negotiable coding-agent rules

1. **Inspect before coding.** Read the current implementation, tests, `CHANGELOG.md`, schema and relevant docs before changing a feature.
2. **Do not rebuild completed features.** Extend the current implementation and preserve its behavior.
3. **Do not trust stale documentation.** The uploaded repository is `0.7.9`; `docs/DEVELOPMENT-PLAN-REVIEW.md` references an older baseline. Refresh it before using it.
4. **Migrations are append-only.** Never edit a released migration. Add a new Dexie version and migration fixture.
5. **Backup compatibility ships with schema changes.** Add or update backup forward-migration tests and verify old backups restore.
6. **Preserve soft deletion.** Define cascade/block/retain behavior for every new relationship and test restore behavior.
7. **Money remains deterministic.** Keep INR values in integer paise and use the existing fixed-point rules for investment units and prices. Never ask an LLM to calculate balances.
8. **Dates remain explicit.** Business dates use the configured timezone; audit timestamps use UTC ISO strings. Test timezone boundaries.
9. **Records live in Dexie repositories.** Zustand remains transient UI state, not the source of truth for persisted records.
10. **Offline still matters.** Core mission, journal, finance and learning workflows must work when AI or the network is unavailable.
11. **AI never writes directly to the database.** It proposes validated actions through typed application services. Consequential writes require user confirmation.
12. **Keep secrets server-side.** Never ship model API keys or integration secrets in the React bundle.
13. **No silent data loss.** Imports, restore, migrations and sync conflicts must be atomic or recoverable.
14. **Use one orchestrator first.** Do not build a swarm of autonomous agents before one controlled orchestrator is proven.
15. **Every task ends with checks.** Run `pnpm check`, production build and the relevant E2E/Android checks. Record results in the changelog.

---

## 2. Current baseline: version 0.7.9

### 2.1 Implemented feature inventory

| Area | Current implementation | Status |
|---|---|---|
| Application shell | React/Vite app, sidebar, topbar, routing, command palette, keyboard shortcuts | DONE |
| Local storage | Dexie/IndexedDB, repositories, soft delete, Trash, append-only migrations | DONE |
| Dashboard | Customizable cards, mission progress, study time, goals, finance snapshot, recent activity and desk notes | DONE |
| Career | Career goals, quarterly roadmap, milestones, skills, assessments/evidence, project board | DONE / PARTIAL relationships |
| Missions | Today, Upcoming, Recurring, Habits, History, timer, estimated/actual time, study sessions | DONE |
| Planning | Available-time, priority-based mission suggestions | DONE, rule-based and limited |
| Knowledge | Resource library, notes, reading lists, skill/milestone links | DONE / AUDIT remaining UI relationships |
| Structured learning | Subjects, courses, lessons, checks, progress and spaced-repetition reviews | DONE |
| Finance | Accounts, transactions, transfers, investments, liabilities, goals, net worth, CSV and reports | DONE |
| Journal | Daily/weekly/monthly entries, prompts, tags, autosave, history and search | DONE |
| Journal actions | Rule-based extraction of up to five potential missions with user confirmation | DONE |
| Analytics | Career, finance, habits/learning and monthly report | DONE |
| Backups | JSON export/restore, encrypted backup option, integrity checks and reminders | DONE |
| Security/reliability | Deployment headers/access gate, PWA schema guard, tests, accessibility E2E harness | DONE, continue review |
| PWA | Installable offline web app and update prompt | DONE |
| Android | Capacitor package, APK release and update flow | DONE, continue device verification |
| XP / RPG system | No full XP ledger, character progression, quests or achievements | TODO |
| Cross-domain life goals | Existing career and finance goals are separate; no complete shared hierarchy | PARTIAL / TODO |
| Adaptive planner | No unified energy-, calendar-, outcome- and behavior-aware planner | TODO |
| AI service/backend | No LLM provider, AI backend or orchestrator | TODO |
| AI memory | No persistent AI memory/retrieval | TODO |
| AI companion | No conversational ASCEND assistant or tool registry | TODO |
| Voice | No voice assistant or voice capture | TODO |
| Calendar integration | No Google/Outlook connection | TODO |
| User cloud accounts/sync | No application-level accounts or general cloud sync | TODO |
| Database encryption at rest/app lock | Live IndexedDB remains unencrypted at rest | TODO |

### 2.2 Important existing engineering behavior to preserve

- App version `0.7.9`; the working tree adds Dexie schema version `6` (Life goals, the first 0.8.0 step).
- Backup encryption uses AES-256-GCM and PBKDF2-SHA-256. The live IndexedDB database is not encrypted at rest.
- Browser data is local to the browser/origin. Android keeps its own local data store. There is no cross-device sync.
- The deployment access gate is not an ASCEND user-account system.
- Money uses integer paise. Investment quantities and unit prices use existing fixed-point precision.
- Soft deletion and Trash restore are part of the data contract.
- PWA and Android update paths are different; retain their existing safety checks.
- Current mission recommendations and journal task extraction are deterministic rules, not AI.

### 2.3 Baseline documentation cleanup

**Required before starting 0.8.0:**

- [ ] Replace or archive stale assumptions in `docs/DEVELOPMENT-PLAN-REVIEW.md` that describe version 0.6.0 or 0.9.0 as the current code baseline.
- [ ] Add this PRD and roadmap under `docs/` in the repository.
- [ ] Add a feature status matrix that links requirements to source files and tests.
- [ ] Ensure `README.md`, `CHANGELOG.md`, `docs/DEPLOYMENT.md`, `docs/ANDROID.md` and release notes agree on the current behavior.
- [ ] Explicitly document that encrypted backups do not mean the live IndexedDB is encrypted.

---

## 3. Release sequence overview

| Target version | Release theme | Main outcome |
|---|---|---|
| `0.8.0` | Cohesive life system | Goals, projects, skills and missions connect into one traceable execution model. |
| `0.9.0` | RPG progression and adaptive planning | Meaningful XP, quests, achievements and a capacity-aware daily planner. |
| `0.10.0` | AI infrastructure and memory | Secure AI gateway, provider abstraction, consent, memory and typed tools. |
| `0.11.0` | ASCEND Copilot | Context-aware chat, approved actions, AI planning, journal intelligence and weekly review. |
| `0.12.0` | Proactive Jarvis | Notifications, calendar-aware planning, briefings and voice interaction. |
| `1.0.0` | Stable personal operating system | Security, app lock/at-rest strategy, recovery, sync foundation, UX polish and public-release readiness. |
| `1.1.0+` | Expansion and monetization | Mature multi-device experience, integrations, paid AI capacity and broader audience workflows. |

The version order is intentional. A reliable goal/mission data model comes before AI planning; a permissioned AI foundation comes before autonomous/proactive behavior; trust and recovery come before public multi-user expansion.

---

# 4. Version 0.8.0 — Cohesive Life System

**Theme:** Connect the existing trackers into one coherent goal-to-action model.  
**Primary release promise:** Every important mission can be understood in relation to a user's goals, skills, projects or life responsibilities.

## 4.1 Product and architecture foundation

### V080-001 — Refresh project documentation (P0)

- [x] Record `0.7.9` and schema version `5` as the baseline.
- [x] Add `docs/ASCEND-PRD.md` and `docs/DEVELOPMENT-ROADMAP.md`.
- [x] Replace old version references in the development review.
- [ ] Add a current architecture map and feature-to-file inventory.
- [ ] Record current known limitations and tests.

**Done when:** a new coding agent can understand what exists without relying on stale review notes or conversation history.

### V080-002 — Domain relationship audit (P0)

- [ ] Map every existing relationship: career goal, quarter, milestone, skill, assessment, project, project task, resource, mission, financial goal and journal entry.
- [ ] Identify data structures that exist but have incomplete UI or workflows.
- [ ] Define delete/restore behavior for parent-child relationships.
- [ ] Identify duplicate or overlapping goal concepts before adding new tables.
- [ ] Document which relationships are required versus optional.

**Done when:** the relationship matrix and migration proposal are reviewed before code changes.

### V080-003 — Add a unified strategic-goal layer (P0)

- [x] Introduce a top-level user-defined goal/objective concept across life domains.
- [x] Preserve existing `CareerGoal` and `FinancialGoal` records; do not migrate destructively into a replacement table.
- [x] Add relationships from strategic goals to existing career and financial goals (mission, milestone and project links follow in V080-004).
- [x] Support title, description, domain, priority/importance, target date, status and measurable success criteria.
- [x] Support a user-created goal hierarchy without forcing every goal to use every level.
- [x] Add schema migration, fixture, backup-forward migration, validation and Trash behavior.

**Done when:** a user can create a broad goal and connect existing career or financial goals without losing their existing data.

### V080-004 — Connect goals, milestones, projects and missions (P0)

- [x] Link milestones to a life goal; Quarter detail picks the goal and shows "Why".
- [x] Link projects to a life goal; the project board picks the goal and shows "Why".
- [x] Link projects to milestones and skills; a project detail view shows the life goal, milestones and skills.
- [x] Link project tasks to a life goal; the project detail page lists tasks (add, check off, Trash) and **Convert to mission** makes a planned mission for today with the task title and life goal (the task's goal, or the project goal when the task has none).
- [x] Link skills to a life goal; the Skills screen picks the goal and shows "Why".
- [x] Link missions to a life goal; Add mission picks the goal and Today, Upcoming and History show "Why".
- [x] Keep existing mission skill linkage compatible.
- [x] Add relationship chips/summary panels to the detail screens: the life goal page (`/career/goals/:goalId`) shows linked goals, sub-goals, projects, milestones, missions, tasks and skills, each as a chip that opens the record; the mission page (`/missions/mission/:missionId`) shows its life goal, skill, category and study sessions. "Why" lines link to the life goal page.
- [x] Prevent broken references and define soft-delete handling: a life goal with live sub-goals, missions, milestones, projects, tasks or skills cannot move to Trash; trashed records do not block it.

**Done when:** user can open a goal and trace it down to projects and individual missions; user can open a mission and see why it exists.

### V080-005 — Complete missing career/project relationship UX (P1)

- [x] Audit project-skill linking and milestone-skill linking UI. Project–skill linking already had a selector and a list on the project detail page. Milestone–skill linking had a table and soft-delete cascade but no screen.
- [x] Implement missing selectors and relationship display where absent. Each milestone in Quarter detail has **Link skills** (checklist saved with `setMilestoneSkills` in `src/services/skillActions.ts`) and shows its linked skills as chips. The Skills screen shows chips for the live projects and milestones that use each skill.
- [x] Add project tasks CRUD if not fully surfaced. The project detail page lists tasks, adds a task with an optional life goal, ticks it done, edits its title and life goal, converts it to a mission, and moves it to Trash.
- [x] Add completion date/evidence support where useful. A ticked project task stores `completedAt` (schema 10) and shows “Done <date>”. Skill evidence already stores a date, score and text.
- [x] Recompute job-readiness indicators when evidence is changed or deleted. Removing skill evidence (`removeSkillEvidence`) lowers a Job-ready skill (level 6) to level 5 and in progress when no live practical evidence is left. Undo puts the evidence and the level back.

**Done when:** skills, projects, milestones and practical tasks have complete, tested workflows.

## 4.2 Personal context and onboarding

### V080-006 — Guided onboarding (P0)

- [x] Add optional onboarding after first launch. `/setup` (`src/features/onboarding/SetupPage.tsx`) opens on a new install: the dashboard sends a user without `setupDone` to it. An install from before this version is marked set up in `bootstrap`, so an update never opens setup on its own.
- [x] Ask the user's name and preferred timezone (reuse current settings). Step 1 writes the existing `displayName` and `timezone` settings and rejects an unknown timezone.
- [x] Let users select life domains to enable or hide. Step 2 stores `enabledDomains`. Life goals in hidden domains leave the Career → Life goals list, with a note and a link back to setup; the goals stay saved.
- [x] Let users add one or more current goals. Step 3 creates life goals (`strategicGoals`) with title, domain and priority. Blank rows are ignored.
- [x] Ask for usual available time windows and preferred mission durations. Step 4 stores `availableWindows` (start and end local times) and `preferredDurations`. Missions → Today adds the preferred durations to the “I have” chips and starts on the shortest one.
- [x] Let the user skip any question and return to setup later. Each step has **Skip this step**; **Skip setup** leaves without writing answers. Settings → Profile → **Guided setup** opens `/setup` again.
- [x] Create no sample finance transactions or fake achievements. Setup writes only settings and the goals the user typed. `saveOnboarding` and `skipOnboarding` live in `src/services/onboarding.ts`.

**Done when:** a new user can reach a useful personalized dashboard without filling a long mandatory questionnaire.

### V080-007 — Personal planning preferences (P0)

- [x] Add preferred planning style and mission size. Settings → Profile → **Planning preferences** (`src/features/settings/PlanningPreferences.tsx`) sets the style (Balanced, Quick wins, Deep focus) and mission size (15, 30 or 60 minutes). The style changes the order of Today suggestions: quick wins are shortest first, deep focus takes the longest missions that fit first, and balanced stays highest priority then oldest. Mission size sets the default estimate in the Add mission dialog.
- [x] Add optional daily energy/capacity check-in. Today has **Low**, **Normal** and **High** chips and a **Skip check-in** button. The check-in is stored with its local date and counts only for that day. Low energy puts the shortest missions first; normal and high change nothing.
- [x] Add working/study availability and quiet hours. Working/study hours and quiet hours are optional `HH:MM` ranges; quiet hours may wrap past midnight. Inside working hours the Today “I have” minutes are capped to the time left (rounded down to 5 minutes). During quiet hours suggestions are shortest first. Both ranges can be saved again or cleared at any time.
- [x] Add user-editable priority areas. A checklist of life domains in Settings → Profile. Missions linked to a life goal in a chosen area come first in Today suggestions.
- [x] Store explicit consent/preferences separately from inferred behavior. Only the preferences screen and the energy check-in write the new settings keys (`planningStyle`, `missionSize`, `workingHours`, `quietHours`, `priorityAreas`, `energyCheckIn`); loaders, onboarding and the planner never write them. The screen says so. All keys are `settings` rows, so backups carry them with no schema change. Logic lives in `src/services/planning.ts`.

**Done when:** preferences influence planning and can be changed at any time.

### V080-008 — Personal context record (P1)

- [x] Add a structured, user-editable context profile for ambitions, constraints, strengths and current responsibilities. Schema 11 adds the `contextItems` table (kind, title, detail, confirmed, source, confirmedAt). Settings → Profile → **Personal context** (`src/features/settings/PersonalContext.tsx`) lists items by kind, with **Add item** and a confirm option.
- [x] Distinguish user-confirmed information from generated inferences. A user-typed item is saved as `source: 'user'` and `confirmed: true`. A suggestion is not saved until the user adds it; then it is `source: 'inferred'` and `confirmed: false` with a “Inferred · not confirmed” badge, and it shows **Confirmed** only after **Confirm**. Suggestions come only from active life goals (ambitions) and skills at level 4 or higher (strengths); repeated titles are left out.
- [x] Add created/confirmed date and source. Every item keeps `createdAt` (base record) and `confirmedAt` (set when a user adds or confirms it), shows its source (“You added this” or “Suggested by ASCEND”) and its added and confirmed dates. The shared logic is `src/services/contextProfile.ts`.
- [x] Add inspect/edit/delete controls. Each item shows its kind, title, detail, badge and dates; it can be edited (kind, title, detail without changing source or confirmation), confirmed, or moved to Trash with Undo. Trash restores it; command palette search finds live items under “Context”.
- [x] Do not store sensitive journal or financial detail in this profile by default. `suggestContextItems` takes only life goals and skills, never journal entries, notes or finance rows. The screen says this, and a test seeds journal and finance records to confirm they do not appear in suggestions.

Schema 11 is append-only: it only adds the `contextItems` table, the 10 → 11 backup migration is the identity, and `tests/fixtures/schema/v11.json` joins the upgrade matrix. Soft delete is allowed with no child rows.

**Done when:** ASCEND can use a controlled profile later without treating assumptions as facts.

## 4.3 Mission and dashboard cohesion

### V080-009 — Goal-aware mission details (P0)

- [x] Show linked goal, milestone, project and skill on mission detail. `/missions/mission/:missionId` (`src/features/missions/MissionDetail.tsx`) shows the life goal, skill and category as chips, plus the live projects and milestones that link to the same life goal. Each project and milestone chip opens its page. A mission has no direct milestone or project field; those records are reached through the shared life goal.
- [x] Add a lightweight relationship selection in mission create/edit. The Add mission dialog (`QuickAddDialog.tsx`) keeps the optional **Skill** and **Life goal** selects. The mission detail page adds **Edit links** with the same two optional selects, saved by `updateMissionLinks` in `src/services/missionActions.ts`. The edit changes only `strategicGoalId` and `skillId`, so date, recurrence template, status and estimate stay as they were.
- [x] Add a "why this matters" note or computed explanation. **Why this matters** on mission detail uses `explainMissionWhy` in `src/services/calculations/missions.ts`: it names the linked life goal (and its parent goal), the skill and its level target, and any projects or milestones that share the goal. It says when a linked record is in Trash.
- [x] Preserve mission creation from Journal and recurrence. No creation path changed: Journal extraction, project task conversion and recurring mission instances still create missions the same way, and tests cover recurrence generation before and after a link edit and the reschedule copy that keeps its goal.
- [x] Avoid forcing a goal link on every small administrative task. Both links stay optional in create and edit, the dialog says so, and a mission with no goal explains that this is fine for small administrative tasks. No schema change was needed.

### V080-010 — Goal progress dashboard (P0)

- [x] Add active-goal progress cards. The Command Centre has a **Goal progress** card (`GoalsCard` in `src/features/dashboard/cards.tsx`, logic in `src/services/calculations/goalDashboard.ts`). Each active life goal gets a card with domain, priority, target date, linked mission progress and a link to its goal page. Paused, achieved, dropped and trashed goals are left out.
- [x] Show milestone progress and recent evidence. Each card shows “x of y milestones done” and up to two of the newest evidence items: completed linked missions (by local completion day) and skill assessments for live skills linked to the goal (with the evidence text). Deleted, unlinked or trashed records are ignored.
- [x] Show goals without recent activity as attention items. A goal with no live evidence yet, or with its newest evidence 14 or more days old, gets a **Needs attention** marker, moves to the top of the card list and appears in a “Needs attention” box with “No activity yet” or “No activity for N days”.
- [x] Make the next actionable milestone available from the dashboard. Each card names the earliest open milestone (by due date, then title) with a link to its quarter; it says when all milestones are done, or links to the roadmap to add one.
- [x] Keep user-customizable cards. **Goal progress** is a normal card in `layout.ts`: it can be reordered or hidden with **Customise**, and `normalizeLayout` adds it to layouts saved before this version without losing their order. No schema change.

### V080-011 — Daily plan confirmation (P1)

- [x] Add a daily plan summary based on existing deterministic suggestions. Today has a **Daily plan** card built from `suggestMissions` with the user's planning preferences. It shows counts and minutes for committed and suggested work, the estimated total workload, and how many missions are completed today. Logic lives in `src/services/dailyPlan.ts`.
- [x] Let users accept, edit or skip suggested missions. Each suggested mission has **Accept** (moves it into committed work), **Edit** (change title, estimate or priority through a small dialog; the total workload updates) and **Skip** (calls `skipMission`, so it leaves the plan and stays in History). **Confirm plan** accepts every suggestion at once, and **Reopen plan** clears today's accepted list.
- [x] Distinguish planned work from work already committed. Missions in progress and accepted missions count as **Committed work** and show a Committed or In progress badge. Unaccepted suggestions sit in a separate **Suggested · waiting for your decision** list and carry a Suggested badge in the To do list until accepted.
- [x] Show the estimated total workload. The summary line shows committed minutes, suggested minutes and the estimated total workload in minutes, using each mission's estimate or the 25-minute default when it has none. Completed missions are counted separately and are not part of the workload.

The accepted ids are stored in the `dailyPlan` setting with the local date, so the confirmation counts only for that day and a new day starts fresh. No schema change.

## 4.4 Quality and release gate

### V080-012 — Quality and release gate (P0)

- [x] Add migration matrix tests for every supported schema fixture. `tests/integration/migration-matrix.test.ts` upgrades and restores a fixture for each schema version 1 to 11, the current version.
- [x] Add backup restore tests for all new records and relations. `tests/integration/goal-release-gate.test.ts` backs up and restores life goals, goal links, linked missions, milestones, projects, project tasks with a completion date, project and milestone links, skills, assessments and context items, including soft-deleted rows. Per-feature backup tests already exist for onboarding, planning, daily plan and context.
- [x] Add soft-delete and restore tests for every new relationship. Existing tests cover life-goal links, parent goals, missions, milestones, projects, project tasks, project and milestone links, milestone skills and context items. `goal-release-gate.test.ts` adds the case where a goal's children are already in Trash: the goal can then move to Trash, and restoring the goal and its project restores the task and project links.
- [x] Add E2E tests for creating a goal, linking a project, creating a mission and viewing progress. `tests/e2e/goals.spec.ts` creates a life goal, a project linked to it, a mission linked to it, completes the mission, checks the Goal progress card and opens the goal page to see the project and mission chips.
- [x] Test empty data, imported data and existing user data. `goals.spec.ts` checks the empty Goal progress card and the empty Life goals list on a fresh profile. `goal-release-gate.test.ts` restores an empty backup and a schema 5 backup from before 0.8.0; old rows stay intact and the new tables start empty.
- [x] Test timezone boundaries for daily/weekly goals and reports. `tests/unit/goal-dashboard.test.ts` checks the evidence day and idle days for one completion timestamp in UTC and in Asia/Kolkata. `tests/unit/analytics.test.ts` checks that study time on the UTC month boundary lands in the month of the configured timezone.
- [x] Run `pnpm check`, `pnpm build` and relevant Android build/smoke checks. The release workflow runs the checks, the production build, the signed Android build and the emulator smoke test before it publishes.

**0.8.0 exit criteria:** A user can trace a strategic goal through outcomes, milestones, projects, skills and missions. Existing finance, journal, learning, backup and offline workflows still pass without data loss.

---

# 5. Version 0.9.0 — RPG Progression and Adaptive Planning

**Theme:** Make progress visible and make daily plans realistic.  
**Primary release promise:** ASCEND becomes a personal progression game where the game mechanics reinforce real-world outcomes.

## 5.1 Game data foundation

### V090-001 — XP ledger (P0)

- [x] Create an append-only XP event/ledger model. Schema 12 adds the `xpEvents` table (`XpEvent` in `src/database/schema.ts`). Rows are created only through `src/services/xpLedger.ts`; the repository refuses edits (`update` throws), and a correction is a new row that points at the original.
- [x] Store amount, reason/type, source record, rule version, timestamp and reversal/correction reference. Each event keeps `amount`, `reason`, `ruleVersion`, `sourceType`, `sourceId`, `occurredAt`, `reversalOf`, `note` and `dedupeKey`.
- [x] Derive current XP totals from ledger data; do not make an editable total the source of truth. `xpTotal` sums the live rows; there is no stored total. `xpLedger` lists the rows oldest first, and `xpForSource` finds the events for one source record.
- [x] Define duplicate-event protection. A unique index on `dedupeKey` and a check before insert mean the same reason and source return the existing event with `duplicate: true` and adds no XP, even under a race or with a different rule version. Automatic awards derive the key from the source alone, so no caller can override it. Reversing the same event twice is blocked the same way.
- [x] Add schema and backup migrations. The 11 → 12 backup migration is the identity, `tests/fixtures/schema/v12.json` joins the upgrade matrix, and `tests/integration/xp-ledger.test.ts` checks backup round-trip and a schema 11 backup restore. Deleting a source record keeps its XP rows; soft delete and restore of a ledger row are symmetrical. No screen shows XP yet (task V090-002).

**Done when:** every XP award is explainable and duplicate completion cannot grant duplicate XP.

### V090-002 — Character level progression (P0)

- [x] Define a transparent level curve. Each 100 XP advances one level.
- [x] Show current level, XP earned and XP required for next level.
- [ ] Add meaningful level-up feedback.
- [ ] Avoid arbitrary maximum-level pressure or expiration of earned progress.
- [ ] Test boundary conditions and historical recalculation.

### V090-003 — XP awarding rules (P0)

- [ ] Define awards for mission completion, focused practice, assessments, project milestones and habit consistency.
- [ ] Weight by meaningful effort, difficulty and evidence rather than raw clicks.
- [ ] Untimed activity logs earn no XP in Studio. Still to do — cap repeated trivial activity and detect duplicate/farmed completion.
- [ ] Do not grant XP for merely creating large numbers of tasks.
- [x] Allow manual correction with a required audit reason. Dashboard → XP journal shows earned entries, source missions, and corrections without editing the ledger.

### V090-004 — Skill progression and skill tree (P1)

- [ ] Display existing career skill level separately from character level.
- [ ] Create skill branches and prerequisites.
- [ ] Link skill nodes to resources, lessons, projects and assessments.
- [ ] Unlock suggested next steps based on evidence.
- [ ] Avoid claiming mastery from lesson completion alone.

### V090-005 — Quests and achievements (P1)

- [ ] Represent a project or milestone as a multi-step quest.
- [ ] Add achievement definitions and unlock records.
- [ ] Add achievement history and evidence.
- [ ] Support optional personal challenges.
- [ ] Add undo/correction rules when underlying evidence is removed.

### V090-006 — Streaks, recovery and rewards (P1)

- [ ] Add optional consistency indicators.
- [ ] Add grace days or recovery mechanisms.
- [ ] Avoid destroying lifetime progress after a missed day.
- [ ] Add user-defined symbolic rewards.
- [ ] Keep symbolic currency separate from real finance records.

## 5.2 Adaptive planner v1 (deterministic)

### V090-007 — Mission capacity and energy model (P0)

- [ ] Add optional energy/difficulty requirement to missions.
- [ ] Add user daily/weekly capacity settings.
- [ ] Model fixed commitments and flexible work.
- [ ] Support low-energy, normal and high-focus mission suggestions.
- [ ] Allow users to skip the energy check-in and use defaults.

### V090-008 — Prioritization engine (P0)

- [ ] Score candidates using goal relevance, priority, deadline, dependencies, effort, available capacity and time since last action.
- [ ] Keep scoring rules deterministic and unit tested.
- [ ] Explain ranking factors in user-facing language.
- [ ] Do not let XP value become the only ranking signal.

### V090-009 — Estimate learning (P0)

- [ ] Compare estimated minutes with actual duration.
- [ ] Learn per-user typical duration by mission type/category/skill where enough data exists.
- [ ] Use conservative estimates with confidence/sample size.
- [ ] Avoid overfitting from one or two sessions.

### V090-010 — Daily adaptive plan (P0)

- [ ] Generate a primary mission and a small number of secondary/optional missions.
- [ ] Fit estimated work to available capacity.
- [ ] Provide a fallback mission for low time or low energy.
- [ ] Show the goal supported by each important mission.
- [ ] Let user accept, edit or reject the plan.

### V090-011 — Replanning and recovery (P0)

- [ ] When a mission is missed or rescheduled, offer a reason and revised plan.
- [ ] Detect repeated overcommitment.
- [ ] Suggest breaking large work into smaller missions.
- [ ] Preserve user-selected deadlines and fixed commitments.
- [ ] Never silently discard important tasks.

### V090-012 — Calendar view and plan review (P1)

- [ ] Add day/week calendar views for ASCEND missions and milestones.
- [ ] Add a weekly workload review.
- [ ] Add drag/reorder only if accessibility and mobile interactions are reliable; otherwise retain explicit move controls.

## 5.3 UX and validation

- [ ] Add a game profile/progression surface without replacing the Command Centre.
- [ ] Keep XP feedback subtle outside level-ups/achievements.
- [ ] Add onboarding explanation of what XP does and does not mean.
- [ ] Test whether game mechanics increase completed meaningful work rather than trivial task creation.
- [ ] Add feature toggles if gamification needs staged rollout.

**0.9.0 exit criteria:** XP is auditable and tied to meaningful work; skill progression remains evidence-based; the planner produces realistic recommendations and helps users recover from missed plans. All core functionality remains usable without AI.

---

# 6. Version 0.10.0 — AI Infrastructure and Personal Memory

**Theme:** Build the secure foundations before exposing a powerful AI assistant.  
**Primary release promise:** ASCEND can safely communicate with AI providers using user-approved context, and can remember useful information under user control.

## 6.1 Architecture decisions and backend

### V0100-001 — AI architecture decision record (P0)

- [ ] Compare backend deployment options and choose one compatible with the existing Vite/PWA/Capacitor client.
- [ ] Decide how authentication works for personal and multi-user use.
- [ ] Define local-only versus account/synced mode.
- [ ] Define where data is stored, processed and logged.
- [ ] Define provider retention/data processing requirements.
- [ ] Record expected cost, rate limits and fallback behavior.

### V0100-002 — Secure AI gateway (P0)

- [ ] Create a server-side AI request endpoint.
- [ ] Keep provider keys only in server-side secrets.
- [ ] Validate authenticated user and request permissions.
- [ ] Add request size, timeout and rate limits.
- [ ] Add usage/cost logging without storing unnecessary sensitive prompts.
- [ ] Add environment separation for development and production.

### V0100-003 — Provider abstraction (P0)

- [ ] Define a provider-agnostic chat/completion interface.
- [ ] Add at least one provider implementation.
- [ ] Normalize structured outputs, tool calls, streaming and error types.
- [ ] Add provider health/error handling.
- [ ] Ensure feature modules do not call provider SDKs directly.

### V0100-004 — User permission and data-sharing controls (P0)

- [ ] Add a clear notice that selected context is sent to an external model provider.
- [ ] Add context scopes: goals, missions, career, learning, finance summaries, journal and profile.
- [ ] Default sensitive domains to restricted until the user opts in.
- [ ] Add a preview of context used for sensitive tasks where practical.
- [ ] Add a global disable-AI control.
- [ ] Record consent changes and honor revocation.

## 6.2 Memory foundation

### V0100-005 — Memory schema and repository (P0)

- [ ] Add memory item model and repository.
- [ ] Support profile, episodic and operational memory categories.
- [ ] Store source/provenance, confidence, timestamps, sensitivity and retention policy.
- [ ] Support user-confirmed and AI-inferred distinctions.
- [ ] Add soft delete, export and migration tests.

### V0100-006 — Memory review interface (P0)

- [ ] Add a Memory page in Settings or Intelligence.
- [ ] Show saved memories by category and source.
- [ ] Let users correct, delete, confirm or disable memory.
- [ ] Let users inspect what the assistant is allowed to remember.
- [ ] Make conversation retention separate from extracted memory retention.

### V0100-007 — Memory extraction policy (P0)

- [ ] Define when a memory can be suggested or saved.
- [ ] Avoid automatically saving every statement.
- [ ] Ask user confirmation for sensitive or consequential profile memories.
- [ ] Detect contradictions and stale information.
- [ ] Add tests with ambiguous, incorrect and conflicting input.

### V0100-008 — Retrieval v1 (P1)

- [ ] Implement deterministic/keyword retrieval first.
- [ ] Add semantic retrieval only after data volume and quality justify it.
- [ ] Apply user permissions before memory retrieval.
- [ ] Return memory/source references to the orchestrator.
- [ ] Measure relevance and retrieval errors.

## 6.3 Typed tools and audit

### V0100-009 — Tool registry (P0)

- [ ] Define tool schema, permission scope, read/write classification, validation and side effects.
- [ ] Add read-only tools for goals, missions, skills, learning progress and finance aggregates.
- [ ] Add dry-run/proposal tools for mission creation and plan changes.
- [ ] Route all writes through existing domain services/repositories.
- [ ] Never permit raw SQL/Dexie access from model output.

### V0100-010 — AI action audit log (P0)

- [ ] Record action proposal, payload summary, user approval, execution result, resulting record ID and errors.
- [ ] Add action status: proposed, approved, executed, rejected, failed or reversed.
- [ ] Avoid retaining raw sensitive payloads longer than necessary.
- [ ] Add undo metadata for reversible actions.

### V0100-011 — Context builder and prompt-injection defense (P0)

- [ ] Build minimal context for each task.
- [ ] Treat imported files, journal content and external pages as untrusted data.
- [ ] Separate policy/instructions from retrieved data.
- [ ] Enforce tool permissions outside the model prompt.
- [ ] Validate all structured model outputs.
- [ ] Add adversarial tests that attempt to make retrieved content override system rules.

## 6.4 Quality gates

- [ ] Unit tests for provider adapter and structured response validation.
- [ ] Integration tests for auth and per-user isolation.
- [ ] Tests for revoked consent and restricted context.
- [ ] Tests for provider outage, timeout, rate limit and malformed output.
- [ ] Verify no API key is present in generated web/Android bundles.
- [ ] Document AI data flows and retention.

**0.10.0 exit criteria:** A secure AI gateway exists; secrets remain server-side; users control which context is shared; memory is inspectable and editable; tools are typed, permissioned and audited. No autonomous high-impact action is enabled yet.

---

# 7. Version 0.11.0 — ASCEND Copilot

**Theme:** Make the AI companion useful across the existing product.  
**Primary release promise:** The user can ask ASCEND questions about their real data, receive contextual recommendations and approve useful actions.

## 7.1 Conversational assistant

### V0110-001 — Global assistant UI (P0)

- [ ] Add assistant access from the app shell and Command Centre.
- [ ] Support conversation history with retention controls.
- [ ] Support page-aware context when explicitly invoked from Career, Missions, Finance, Journal or Knowledge.
- [ ] Show loading, offline, error and provider-limit states.
- [ ] Keep conversation drafts on failure.
- [ ] Add a way to inspect which data sources contributed to a response.

### V0110-002 — Context-aware Q&A (P0)

- [ ] Answer questions about current goals, progress, missions and skills from database records.
- [ ] Summarize time spent and completed work.
- [ ] Answer finance questions only from validated summaries and deterministic calculations.
- [ ] Say when data is absent or incomplete.
- [ ] Link claims to relevant in-app records when possible.

### V0110-003 — Memory-aware conversations (P0)

- [ ] Retrieve approved relevant memories.
- [ ] Apply memory permissions and sensitivity rules.
- [ ] Identify when remembered data may be stale.
- [ ] Offer memory corrections when user provides updated information.

## 7.2 Approved AI actions

### V0110-004 — Mission creation and editing proposals (P0)

- [ ] Interpret natural language into structured mission drafts.
- [ ] Resolve relative dates using the user's timezone.
- [ ] Validate title, date, estimate, priority and optional relations.
- [ ] Preview changes before saving.
- [ ] Confirm before creating, editing or rescheduling.

### V0110-005 — Expense and financial capture proposals (P0)

- [ ] Interpret amount, currency, date, category, account and description.
- [ ] Ask for missing account/category information when needed.
- [ ] Preview the exact transaction before saving.
- [ ] Use existing finance services for persistence and calculations.
- [ ] Never claim to have saved a transaction until save succeeds.

### V0110-006 — Journal capture and reflection proposals (P1)

- [ ] Convert dictated or typed reflections into draft journal entries.
- [ ] Offer action items as proposed missions.
- [ ] Preserve the existing rule-based extractor as fallback.
- [ ] Do not send private entries to AI without permission.

### V0110-007 — Goal decomposition proposals (P1)

- [ ] Break a selected goal into measurable outcomes and milestones.
- [ ] Suggest skills, projects and missions.
- [ ] Include assumptions, estimated effort and dependencies.
- [ ] Allow editing before anything is saved.

## 7.3 AI planning and learning

### V0110-008 — AI-assisted daily plan (P0)

- [ ] Feed the deterministic planner's feasible candidates to the model.
- [ ] Ask the model to explain and refine prioritization.
- [ ] Validate time budget and constraints after generation.
- [ ] Show a small, practical plan with optional alternatives.
- [ ] Keep a non-AI deterministic plan when the provider is down.

### V0110-009 — Journal intelligence (P1)

- [ ] Summarize user-selected day/week/month entries.
- [ ] Extract possible wins, blockers, decisions and actions.
- [ ] Link each generated insight to its source entry/date.
- [ ] Show uncertainty and allow corrections.
- [ ] Avoid medical or psychological diagnosis.

### V0110-010 — AI tutor (P1)

- [ ] Explain existing lesson concepts at different levels.
- [ ] Ask questions to detect misunderstanding.
- [ ] Generate practice examples and draft quizzes.
- [ ] Distinguish app-curated lesson content from generated explanations.
- [ ] Do not mark generated answers as verified curriculum without review.

### V0110-011 — Weekly intelligence review (P1)

- [ ] Compile missions, actual time, goals, projects, habits, learning and chosen finance summaries.
- [ ] Compare with the previous period where data exists.
- [ ] Identify one to three meaningful successes and blockers.
- [ ] Propose next week's priorities and schedule changes.
- [ ] Let users edit or reject all proposed changes.
- [ ] Store accepted review outcomes and link to source data.

### V0110-012 — Recommendation feedback loop (P1)

- [ ] Let user rate recommendations as useful/not useful or edit them.
- [ ] Record acceptance, rejection and completion outcomes.
- [ ] Use feedback to improve ranking; do not silently train on unrelated sensitive content.
- [ ] Add regression scenarios for recurring recommendation failures.

## 7.4 Release gate

- [ ] Test factual answers against seeded user records.
- [ ] Test that missing data is reported rather than fabricated.
- [ ] Test tool permission bypass attempts.
- [ ] Test action confirmation and double-submit idempotency.
- [ ] Test offline and provider-failure fallback.
- [ ] Measure response latency and cost per feature.
- [ ] Review AI output quality with real users before broad rollout.

**0.11.0 exit criteria:** ASCEND Copilot can answer contextual questions, generate helpful proposals and create approved records through typed services. Weekly reviews and journal insights are useful and traceable. AI is optional; core application behavior remains available without it.

---

# 8. Version 0.12.0 — Proactive Jarvis

**Theme:** Move from an assistant that waits for questions to one that helps at the right time.  
**Primary release promise:** ASCEND can prepare briefings, respond to schedule changes and support quick voice capture under user-defined permissions.

## 8.1 Notifications and scheduled jobs

### V0120-001 — Notification preference centre (P0)

- [ ] Add per-notification-type preferences.
- [ ] Add quiet hours, timezone awareness, snooze and disable controls.
- [ ] Add delivery history and duplicate suppression.
- [ ] Support local notifications on Android and supported browser notifications.

### V0120-002 — Reminder engine (P0)

- [ ] Add reminders for missions, reviews, milestones, budgets and weekly planning.
- [ ] Use idempotent scheduling and safe cancellation.
- [ ] Avoid excessive reminders and respect quiet hours.
- [ ] Add clear notification permissions and graceful denial handling.

### V0120-003 — Scheduled AI briefing (P1)

- [ ] Add optional morning briefing generation.
- [ ] Include only user-approved data sources.
- [ ] Summarize today's important commitments, priorities and due reviews.
- [ ] Add optional end-of-day and weekly briefings.
- [ ] Do not send push notifications containing sensitive details on lock screens by default.

## 8.2 Calendar integration

### V0120-004 — Calendar provider abstraction (P0)

- [ ] Define provider-independent calendar connection interfaces.
- [ ] Store tokens securely on the backend, never in plain local settings.
- [ ] Add connect/disconnect, permission review and token revocation.
- [ ] Request the minimum calendar scopes required.

### V0120-005 — Read-only calendar availability (P1)

- [ ] Integrate one provider first (Google Calendar or Outlook; select based on user research and available APIs).
- [ ] Read availability and event timing without copying unnecessary event details.
- [ ] Show conflicts with planned missions.
- [ ] Keep calendar reads optional and clearly disclose what is retrieved.

### V0120-006 — Calendar-aware planning (P1)

- [ ] Recalculate available mission capacity around calendar commitments.
- [ ] Suggest focus blocks for flexible missions.
- [ ] Show a preview before creating or moving an event.
- [ ] Detect conflicts and respect fixed events.

### V0120-007 — Calendar write-back (P2)

- [ ] Add approved scheduling of focus blocks.
- [ ] Use idempotency keys to prevent duplicates.
- [ ] Allow cancellation/undo where provider APIs permit.
- [ ] Record external event IDs and sync state.

## 8.3 Voice and conversational capture

### V0120-008 — Push-to-talk interface (P1)

- [ ] Add visible microphone control in the assistant.
- [ ] Request microphone permission only after user action.
- [ ] Show recording state and allow cancel.
- [ ] Support transcription and correction before committing actions.

### V0120-009 — Voice quick capture (P1)

- [ ] Support mission, expense and journal capture.
- [ ] Convert speech to a structured draft.
- [ ] Ask for clarification for ambiguous dates, currency or account.
- [ ] Require confirmation before saving.

### V0120-010 — Text-to-speech response (P1)

- [ ] Add spoken responses with controls for speed, voice and mute.
- [ ] Avoid automatically speaking sensitive content in public environments.
- [ ] Keep text transcripts available.

### V0120-011 — Wake word / always listening evaluation (P2)

- [ ] Do a separate privacy, battery, platform and security feasibility study.
- [ ] Do not implement always-listening as a default behavior.
- [ ] Require explicit opt-in and a clear visible indicator if ever implemented.

## 8.4 Proactive behavior policy

- [ ] Define which events may trigger a suggestion.
- [ ] Separate reminders from AI-generated recommendations.
- [ ] Add frequency caps and do-not-disturb behavior.
- [ ] Require confirmation for plan changes and external actions.
- [ ] Log why a proactive suggestion was generated.
- [ ] Provide pause/disable controls for proactive assistance.

**0.12.0 exit criteria:** Notifications are reliable and controllable; at least one calendar provider supports safe availability-aware planning; push-to-talk capture works on supported platforms; external changes require explicit approval.

---

# 9. Version 1.0.0 — Stable Personal Operating System

**Theme:** Make ASCEND dependable, secure and ready for a broader set of users.  
**Primary release promise:** ASCEND is a reliable personal system users can trust with important records over time.

This release is a quality and trust milestone, not a requirement to ship every future integration.

## 9.1 Security and personal data protection

### V100-001 — Security and threat-model review (P0)

- [ ] Update data-flow diagrams for local records, backend, AI providers and integrations.
- [ ] Review auth/session security and per-user authorization.
- [ ] Review prompt injection, tool authorization, data leakage and tenant separation.
- [ ] Review dependency vulnerabilities and release signing.
- [ ] Document incident response and data retention.

### V100-002 — App lock (P0)

- [ ] Add an optional app lock with clear behavior on browser and Android.
- [ ] Use platform-appropriate secure storage for secrets/keys where available.
- [ ] Set idle timeout and background lock behavior.
- [ ] Add recovery instructions and a clear warning about forgotten credentials.
- [ ] Do not market a PIN gate as encryption.

### V100-003 — Local database at-rest encryption strategy (P0)

- [ ] Evaluate browser and Android storage constraints separately.
- [ ] Define key creation, storage, rotation, unlock, recovery and backup restore.
- [ ] Consider database-level encryption or an encrypted local data layer before implementation.
- [ ] Explain trade-offs for browser profiles where secure hardware key storage may not be available.
- [ ] Migrate existing plaintext records without data loss, using a recoverable process.
- [ ] Test interrupted encryption/migration and backup recovery.

**Important:** Encrypted backups are already supported in 0.7.9. This task is about the live database and app-level protection, which are separate.

### V100-004 — Data export, deletion and retention controls (P0)

- [ ] Provide complete user-data export.
- [ ] Provide account/data deletion and confirmation process where accounts exist.
- [ ] Define AI conversation and memory retention.
- [ ] Provide connected integration revocation.
- [ ] Verify backups and deletions are described accurately.

## 9.2 Sync and multi-device readiness

### V100-005 — Sync architecture and conflict policy (P0 if sync is included in 1.0; otherwise gate for 1.1)

- [ ] Define source of truth per record and behavior while offline.
- [ ] Define ID generation and sync metadata.
- [ ] Define conflict handling for concurrent edits and soft deletes.
- [ ] Define schema compatibility and account migration.
- [ ] Add change queue, retry/backoff and sync status.
- [ ] Add conflict review or deterministic merge rules.
- [ ] Test duplicate, out-of-order and partially delivered changes.

### V100-006 — Multi-device sync rollout (P1; can move to 1.1)

- [ ] Synchronize user-approved local records to the authenticated account.
- [ ] Keep an offline local copy.
- [ ] Show last successful sync and pending changes.
- [ ] Provide conflict recovery and full backup export.
- [ ] Roll out behind a feature flag before general availability.

Do not claim cross-device sync until a real two-device test confirms it.

## 9.3 Automated backup and recovery

### V100-007 — Automated backup strategy (P0)

- [ ] Add scheduled local backup where supported.
- [ ] Add optional encrypted remote backup only with explicit opt-in and clear key recovery model.
- [ ] Notify users when backups fail.
- [ ] Test restore on a clean device/profile.
- [ ] Maintain compatibility with old backup schema versions.

### V100-008 — Recovery drills (P0)

- [ ] Test loss of browser storage.
- [ ] Test lost device and reinstall.
- [ ] Test wrong password and damaged backup.
- [ ] Test restore after several schema migrations.
- [ ] Document how to recover when a password is forgotten.

## 9.4 UX, performance and accessibility

### V100-009 — Full responsive/device audit (P0)

- [ ] Verify all routes on narrow Android screens, tablets and desktop.
- [ ] Review keyboard, touch, Android back and dialogs.
- [ ] Verify forms, charts, tables and long content.
- [ ] Verify reduced motion and screen-reader labels.

### V100-010 — Performance budget (P1)

- [ ] Measure initial bundle and feature chunks.
- [ ] Lazy-load large AI/voice/reader features.
- [ ] Paginate/virtualize large lists.
- [ ] Measure dashboard query performance with realistic test data.
- [ ] Add a CI or release performance check where practical.

### V100-011 — Product onboarding and help (P1)

- [ ] Add setup checklist and example flow without fake personal data.
- [ ] Explain local-only vs cloud-connected features.
- [ ] Explain memory, AI permissions and gamification.
- [ ] Add contextual help and data safety warnings.

## 9.5 Public release readiness

- [ ] Confirm privacy policy and terms are appropriate for actual data flows and launch geography.
- [ ] Confirm AI provider disclosures and data-processing terms.
- [ ] Add support and feedback paths.
- [ ] Add consented product telemetry only if needed; keep personal journal/finance contents out of telemetry.
- [ ] Test upgrade path from prior supported versions.
- [ ] Test Android release and update path on real devices.
- [ ] Complete backup restore drill.
- [ ] Complete accessibility and security reviews.
- [ ] Publish a precise feature/limitation list.

**1.0.0 exit criteria:** Users can trust ASCEND with long-term personal records; security limits are honestly communicated; restore and upgrade are tested; core local workflows work offline; AI is permissioned and can be disabled; release support and documentation are ready.

---

# 10. Version 1.1.0 and later — Product expansion

These features should not delay a dependable 1.0.0 unless user validation makes them essential.

## 10.1 1.1.0 — Multi-device and integrations maturity

- [ ] Complete general-availability sync if not included in 1.0.0.
- [ ] Improve conflict-resolution UI.
- [ ] Add additional calendar providers based on demand.
- [ ] Add email/task integrations only when a repeated user workflow justifies them.
- [ ] Improve voice capture across browser and Android.
- [ ] Add import/export adapters for common productivity tools.
- [ ] Add optional cross-device notifications and preference sync.

## 10.2 1.2.0 — Personalization and learning intelligence

- [ ] Improve skill graph and learning-path recommendations.
- [ ] Add user-approved import of learning materials.
- [ ] Add AI-generated practice tasks with source and validation policy.
- [ ] Improve personalized time estimates and schedule recommendations.
- [ ] Add richer goal scenario planning.
- [ ] Evaluate whether local models or private inference options are practical.

## 10.3 1.3.0 — Commercial platform foundations

- [ ] Add transparent plan and subscription management.
- [ ] Add AI usage quotas and cost visibility.
- [ ] Add feature entitlements without blocking export of user data.
- [ ] Add support tools that do not expose private journal or financial content by default.
- [ ] Add privacy-respecting onboarding and product analytics.
- [ ] Add billing failure and cancellation flows.

## 10.4 1.4.0+ — Community and ecosystem experiments

Only pursue after individual user retention is demonstrated:

- [ ] Optional accountability partners.
- [ ] Shareable achievement/portfolio summaries that exclude private records by default.
- [ ] Curated learning paths and templates.
- [ ] Creator/mentor content partnerships.
- [ ] Public API or extension system with strict permissions.
- [ ] Organization or education use cases if validated separately.

Avoid public leaderboards or social features until there is clear evidence they improve outcomes without harming user motivation or privacy.

---

## 11. Cross-version engineering workstreams

These tasks span multiple releases and must not be forgotten between feature milestones.

### 11.1 Database and data safety

- [ ] Maintain a schema migration fixture for every released schema version.
- [ ] Test backup migration from every supported previous schema.
- [ ] Define referential integrity for every relation and soft-delete path.
- [ ] Keep financial calculations in pure, deterministic services.
- [ ] Test timezone-sensitive logic in at least Asia/Kolkata and America/Los_Angeles.
- [ ] Keep data import idempotent and explain skipped/rejected rows.
- [ ] Add sync metadata only after conflict rules are defined.

### 11.2 Testing and quality

- [ ] Unit tests for calculations, planners, recurrence, XP and parsing.
- [ ] Integration tests for repository behavior, migrations, backups and AI tools.
- [ ] E2E tests for critical workflows on desktop and mobile widths.
- [ ] Accessibility checks on every route and important dialogs.
- [ ] Test network-offline, provider timeout, malformed AI responses and quota failures.
- [ ] Test two-account isolation before multi-user release.
- [ ] Test real Android native permissions and update flows.

### 11.3 Observability and support

- [ ] Add privacy-conscious crash/error reporting only with a documented consent/data policy.
- [ ] Add non-sensitive diagnostic export.
- [ ] Track background-job and notification delivery failures.
- [ ] Track AI cost/latency without retaining unnecessary private prompts.
- [ ] Provide a way for users to report a bad recommendation with its explanation/context ID.

### 11.4 Documentation

- [ ] Update `CHANGELOG.md` for every release.
- [ ] Update architecture and data-flow docs when adding server services.
- [ ] Update `docs/SECURITY.md` for all trust-boundary changes.
- [ ] Update `docs/DEPLOYMENT.md` when runtime network behavior changes.
- [ ] Update `docs/ANDROID.md` for native permissions and packaging changes.
- [ ] Update backup/migration docs for every schema change.
- [ ] Keep this roadmap current by checking off shipped work and moving deferred tasks deliberately.

---

## 12. Release acceptance checklist

Use this checklist for every feature release.

### Product

- [ ] Feature solves a documented user problem.
- [ ] Feature is connected to the ASCEND loop and does not become an isolated screen.
- [ ] Empty, loading, success, failure and offline states exist.
- [ ] User can understand and control automated behavior.

### Data

- [ ] Migration is append-only.
- [ ] Old records remain valid.
- [ ] Backup export/restore includes the new data.
- [ ] Soft delete, restore and permanent deletion behavior are defined.
- [ ] Import and sync operations cannot silently duplicate or destroy data.

### Security and privacy

- [ ] Permissions are enforced outside the LLM prompt.
- [ ] Secrets do not appear in client bundles.
- [ ] Sensitive data sharing is explicit.
- [ ] Audit logs do not unnecessarily store raw private content.
- [ ] User can revoke permissions and remove stored memory/data.

### Engineering

- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Relevant E2E tests pass.
- [ ] Accessibility checks pass.
- [ ] `pnpm check` passes.
- [ ] `pnpm build` passes.
- [ ] Android build/smoke verification passes when native code or permissions change.
- [ ] Changelog, README and relevant docs are updated.

### Release

- [ ] Release notes accurately state what shipped and what did not.
- [ ] Migration/upgrade path is tested.
- [ ] Backup and recovery path is tested.
- [ ] No unfinished capability is described as complete.
- [ ] Feature flags and rollback plan exist for risky server or AI changes.

---

## 13. Recommended immediate task order

Do not start by coding the AI chatbot. The highest-leverage sequence from the 0.7.9 baseline is:

1. **Refresh documentation and map existing relationships** (`V080-001`, `V080-002`).
2. **Design the shared goal model without replacing career/financial goals** (`V080-003`).
3. **Connect milestones, projects, skills and missions** (`V080-004`, `V080-005`).
4. **Add lightweight onboarding and personal planning preferences** (`V080-006` to `V080-008`).
5. **Make the Command Centre goal-aware and add daily plan confirmation** (`V080-009` to `V080-011`).
6. **Only after 0.8.0 is stable, build auditable XP and the deterministic adaptive planner** (`0.9.0`).
7. **Then introduce the secure AI gateway, memory and tool permissions** (`0.10.0`).
8. **Ship the Copilot and weekly intelligence loop** (`0.11.0`).
9. **Add proactive scheduling, calendar and voice** (`0.12.0`).
10. **Complete security, data protection, recovery and broader release readiness** (`1.0.0`).

### Why this sequence matters

If the AI layer is built before goals, milestones, projects and missions have clear relationships, the model will have to guess how the user's data fits together. If gamification is built before meaningful progress is defined, users will optimize points instead of outcomes. If proactive agents are built before permissions and audit logs, the product will be difficult to trust.

**The correct order is: coherent data → reliable planning → progression → secure intelligence → useful copilot → proactive assistance → stable product.**
