# Learning knowledge base — design

Status: **phase 1 built on 15 December 2026** (Guitar is the first subject).
Written on 15 December 2026, after 0.7.6. This document fixes the shape of a lesson
and its review cards before anyone writes a migration. Once a migration ships it
cannot be edited, so the shape is decided here first. Section 13 lists what the
built code does; a small change to the plan is noted wherever the code differs.

> **Updated the same day:** the 2 MB APK target is dropped. Speed and efficiency
> are now the top priority. Content stays out of the database for speed, not for
> size. Section 9 has the speed targets and section 10 covers the free database
> question.

## 1. What this is, and what it is not

The Knowledge page today holds **links and notes about outside material**. A
resource is a book, a video or a web page that you own. You track its status,
progress and notes.

This plan adds **lessons** that the app itself holds. A lesson is short text with
a few check questions. You read it, answer the checks, and the app schedules
reviews of the checks you got wrong or that you have not seen for a while.

The plan adds:

- a **Subject**, for example Guitar or Mathematics;
- a **Course** inside a subject, for example "Open chords" or "Fractions";
- a **Lesson** inside a course;
- **Check questions** inside a lesson;
- **personal records** for your progress and your review cards.

It does **not** add:

- an AI tutor, a model, any network call or any account;
- audio or video files;
- a way to edit content inside the app;
- a new sign-in, sync or analytics.

The app stays offline. The content ships with the app and arrives with a normal
web-bundle update (docs/UPDATES.md).

## 2. The main split: content and personal data

This is the first rule of the design. **Lesson content never goes into
IndexedDB and never goes into a backup.**

| | Content | Personal data |
| --- | --- | --- |
| Holds | Subject, Course, Lesson, Check | lessonProgress, reviewCards |
| Examples | "Guitar", "Open chords", the C major lesson | "Lesson guitar/open-chords/c-major: done on 18 Dec", "card c-major/q2: step 2, due 24 Dec" |
| Lives in | files in the repo, loaded as modules | Dexie tables, backed up |
| Changes when | you write and publish a release | you study |
| Restores | never restored, always comes from the app | restored by every backup |
| Weight at runtime | about 0.4 MB per 100 lessons, loaded only when a subject is opened | a few small rows, read on backup and by the screens that need them |

Why this matters:

- **Backups and lists stay fast.** A backup with 300 lessons would add about 1 MB
  of text to every JSON file, and to every encrypted backup. Progress and cards
  add only a few kilobytes. Size is not the reason for this split; speed is.
- **No database work to show a lesson.** A lesson comes from a module the app
  already has, not from a table the app must read.
- **Restore cannot lose content or overwrite your edits.** Restoring an old
  backup brings back your old progress. It never removes a subject or a lesson.
- **Content updates cleanly.** Fixing a typo in a lesson is a normal release. You
  do not need a migration, and the fix reaches every phone.

The one link between the two sides is an **id**. Personal rows point at
`lessonId` and `checkId`. Content ids are stable strings (section 4), so a row
keeps working when the content is reordered or a typo is fixed.

## 3. Content types

Content is plain TypeScript, checked by the compiler and by the unit tests. It is
not written by the user. All fields are required unless marked optional.

### Subject

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Stable slug. `guitar`, `maths`, `physics`, `chemistry`, `biology`, `philosophy`, `psychology`, `computing`, `singing`. |
| `title` | string | Display name. |
| `summary` | string | One or two sentences. |
| `order` | number | Position in the subject list. |
| `courses` | Course[] | The courses in this subject. |

### Course

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Stable slug, unique inside the subject. `open-chords`. |
| `title` | string | Display name. |
| `summary` | string | One or two sentences. |
| `level` | `'beginner' \| 'intermediate' \| 'advanced'` | Same three levels as resources. |
| `order` | number | Position inside the subject. |
| `lessons` | Lesson[] | The lessons in this course. |

### Lesson

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Stable slug, unique inside the course. `c-major`. Full id is `subject/course/lesson`, for example `guitar/open-chords/c-major`. |
| `title` | string | Display name. |
| `summary` | string | One sentence: what you will be able to do. |
| `minutes` | number | Time to read and answer the checks, 3 to 10. |
| `body` | string | The text. A small Markdown subset: paragraphs, bold, lists, one-line code and headings. No HTML. |
| `sources` | `{ title: string; url: string }[]` | Where the facts come from. At least one for science subjects. |
| `checkedOn` | string | Date `YYYY-MM-DD` when you last checked a fact or a source. |
| `checks` | Check[] | 3 to 5 questions. May be empty for a lesson that is only a reference. |
| `practice` | not in the type yet | Generated practice. See section 12. |

### Check

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Stable slug, unique inside the lesson. `q1`, `q2`. |
| `prompt` | string | The question. |
| `kind` | `'choice' \| 'text'` | Two kinds only, for now. |
| `options` | string[] | Required for `choice`, 2 to 5 options. Ignored for `text`. |
| `answer` | string | For `choice`: the exact text of the right option. For `text`: the expected short answer. |
| `accept` | string[] | Only for `text`. Other answers that also count as right. |
| `explain` | string | One or two sentences shown after the answer. |

Example lesson (`content/guitar/open-chords/c-major.ts`):

```ts
import type { Lesson } from '../../../src/content/types'

export const lesson: Lesson = {
  id: 'guitar/open-chords/c-major',
  title: 'The C major chord',
  summary: 'Put three fingers on the first three frets and play four strings.',
  minutes: 4,
  body: `A **major chord** has three notes: the root, the third and the fifth. ...`,
  sources: [{ title: '...', url: 'https://...' }],
  checkedOn: '2026-12-15',
  checks: [
    {
      id: 'q1',
      prompt: 'Which strings do you play in an open C major chord?',
      kind: 'choice',
      options: ['Strings 6 to 1', 'Strings 5 to 1', 'Strings 4 to 1'],
      answer: 'Strings 5 to 1',
      explain: 'The C chord leaves string 6 out.',
    },
    {
      id: 'q2',
      prompt: 'Which note is the root of C major?',
      kind: 'text',
      answer: 'C',
      accept: ['c', 'note c'],
      explain: 'The chord takes its name from its root.',
    },
  ],
}
```

Rules for writing content:

- **Write the text in your own words.** Do not copy a book or a course. Add the
  source link and the date you checked it.
- **One idea per lesson.** Short text, 3 to 5 checks.
- **Each check has one clear right answer.** `text` answers are compared after
  trimming spaces, ignoring case and a trailing full stop, the same way
  `titleKey` treats journal lines.
- **Ids never change after release.** Rename a title freely. To split a lesson,
  keep the old id for the first half and give the second half a new id. If you
  replace the meaning of a question, give it a new id: old cards keep the old id,
  so the old review state stays separate.
- **A removed lesson or check is hidden, not deleted.** See section 7.

## 4. Where content lives and how it loads

    content/
      guitar/
        index.ts        # exports the Guitar subject
        open-chords/
          c-major.ts
          g-major.ts
          standard-tuning.ts
    src/content/
      types.ts          # Subject, Course, Lesson, Check
      index.ts          # subject list, lazy loader, lookup helpers
      validate.ts       # content rules, run by the unit tests
      render.tsx        # turns the Markdown subset into React nodes
    src/services/
      calculations/learning.ts   # answer matching, step table, due cards (pure)
      learning.ts                # view, finish, rate, resolve due cards

- **Subjects are loaded on demand.** The Knowledge page imports only the list of
  subject titles. Opening a subject loads its lessons. That keeps the first
  screen fast; section 9 has the targets.
- **The tests validate all content.** One unit test loads every subject and
  fails on a missing field, a duplicate id, a `choice` check whose `answer` is
  not one of its `options`, a lesson with no checks, a malformed id, or a `text`
  check where `accept` is missing the answer. A second test fails when two
  subjects use the same id.
- **No HTML is rendered.** `render.tsx` parses the body into React elements and
  never uses `dangerouslySetInnerHTML`. Links in the body are not allowed; use
  `sources` for links.

## 5. Personal data types (Dexie schema 5)

Two new tables. A backup from schema 4 restores as an empty learning section;
the backup migration step is the identity function, like 1→2, 2→3 and 3→4.

### `lessonProgress`

One row per lesson you have touched. **The row id is the lesson id.** That makes
a second row for the same lesson impossible: `table.add` refuses a duplicate
key. `softDelete` and `restore` work by id as for every other table.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | The full lesson id, `guitar/open-chords/c-major`. |
| `status` | `'in_progress' \| 'done'` | No row means "not started". |
| `firstViewedAt` | string | UTC timestamp. |
| `completedAt` | string \| null | Set when the checks are first answered. |
| `createdAt`, `updatedAt`, `deletedAt` | standard | Base record fields. |

Index: `lessonProgress: 'id, status, completedAt'`.

### `reviewCards`

One row per check that you have answered. The row stores **the schedule, not
the question**. The question text stays in content and is read by `lessonId` and
`checkId`, so a fixed typo reaches every card.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | New ULID. |
| `lessonId` | string | Which lesson. |
| `checkId` | string | Which check in that lesson. |
| `step` | number | 0 to 4. The position in the interval table (section 6). |
| `dueDate` | string | Local date `YYYY-MM-DD`, like every business date in the app. |
| `reps` | number | Times answered. |
| `lapses` | number | Times answered "again". |
| `lastResult` | `'again' \| 'hard' \| 'good' \| null` | Last answer in a review. |
| `lastReviewedAt` | string \| null | UTC timestamp. |
| `createdAt`, `updatedAt`, `deletedAt` | standard | Base record fields. |

Index: `reviewCards: 'id, lessonId, dueDate, &[lessonId+checkId]'`.
The `&` is a unique index: one card per check, enforced by the database.

Nothing else is added in phase 1:

- No table for answers given inside a lesson. The result of the first try sets
  the start of the card (section 6) and then it is no longer needed.
- No review log table. `reps` and `lapses` give the counts. If you later want a
  history chart, a new table is the cheapest migration there is.
- No lesson notes table. Notes on a resource exist already; lesson notes can
  come later as a third table, or as a link from a lesson to a resource note.
- No change to `resources`, `categories` or `readingLists`. A lesson is not a
  resource, and a Subject is not a `Category`: categories are user setup,
  subjects are content.

## 6. How a lesson and its reviews work

### Finishing a lesson

1. You open a lesson. The app writes `lessonProgress` with `status:
   'in_progress'` and `firstViewedAt`.
2. You read the text. At the bottom, "Check yourself" shows the checks.
3. You answer each check. A `choice` check is a radio group; a `text` check is a
   short input. You see "Right" or "Not yet" and the `explain` text at once. A
   wrong answer does not block you.
4. "Finish lesson" sets `status: 'done'` and `completedAt`, and creates the
   cards.

**Which cards are created:** one card per check, all on the same day the lesson
is finished.

- First try was wrong, or you skipped the check: new card at `step 0`.
- First try was right: new card at `step 1`.

If the lesson already has a card for that check (for example you re-read it),
the card keeps its current state. Finishing a lesson again never resets reviews.

### The interval table

Five steps, fixed and easy to explain:

| `step` | Wait before the next review |
| --- | --- |
| 0 | 1 day |
| 1 | 3 days |
| 2 | 7 days |
| 3 | 14 days |
| 4 | 30 days |

On a review, you see the check, answer it, then rate how it felt: **Again**,
**Hard** or **Good**.

| Result | New step | Next due date |
| --- | --- | --- |
| Good | `min(4, step + 1)` | today + wait of the new step |
| Hard | `step` (stays) | today + half the wait of the step, rounded down, at least 1 day |
| Again | `0` | today (it comes back at the end of this session) |

If you answer wrong, the card counts as **Again** and the app tells you why. A
fixed table is chosen over a formula with a per-card ease factor because you can
check the dates by hand. If it proves too simple, the step can be replaced in a
later migration because only `step` and `dueDate` are stored.

### Where reviews show up

- Knowledge has a **Learn** area: subject list → course → lesson. A lesson shows
  its status and the date of its next card.
- A **Review** screen lists cards where `dueDate <= today`, oldest first, at most
  20 in one session. When the session ends it shows how many you got right.
- The Command Centre shows "Reviews due: N" only when N is greater than 0. It
  links to the Review screen.
- **Optional, later:** a button that makes a mission for today with the due
  count. It is a button, not an automatic mission, so the mission list never
  fills with rows you did not choose.

## 7. When the content changes

| Change | What happens to personal rows |
| --- | --- |
| Title or body text edited | Nothing. The card reads the new text. |
| Reorder lessons or subjects | Nothing. Order comes from content. |
| Lesson removed from content | Its progress row and cards stay in the database but are hidden. If the lesson comes back, they appear again. |
| Check removed from a lesson | Its card is hidden by the same rule. |
| Check id reused for a different question | Not allowed by the content rules (section 3). A new question gets a new id. |
| **Reset progress** for a lesson (user action) | Soft-deletes the progress row and its cards. Trash can restore them. |
| Backup restored | Replaces the two tables like every other table. Content is not touched. |

The "hidden, not deleted" rule means a removed lesson never destroys your review
history. The Review screen counts only cards whose lesson and check exist in the
current content.

## 8. Backup, Trash, search and integrity

- **Backup:** `createBackup` reads every Dexie table, so the two new tables are
  included without new code. A schema 4 backup restores to schema 5 with the two
  tables empty. A schema 5 backup is refused by an older app, as it should be.
- **Trash:** both tables follow the soft-delete rule. A reset lesson can be
  restored from Trash. Restoring a card puts it back with its old due date; if
  that date has passed, it is due at once.
- **Integrity:** there are no new user-side parent/child pairs. A card points at
  content, which cannot be soft-deleted. No new rule in
  `src/database/integrity.ts` is needed.
- **Search:** the Command Palette gets one entry per subject and per course, not
  per lesson, at first. Lesson text search comes later and runs over the loaded
  content, not the database.
- **Counts:** `countRecords` will include the new tables. A fresh install has
  zero rows, so the backup reminder is not affected.

## 9. Speed

The 2 MB APK target is dropped. The target now is: the app opens fast, every tap
answers at once, and nothing extra runs in the background.

Targets, to measure on a mid-range Android phone with 300 lessons installed:

| Action | Target |
| --- | --- |
| Cold start to a usable screen | 1.5 s or less |
| Open a subject for the first time | 100 ms or less |
| Open a lesson | 50 ms or less |
| Answer a check or a review card | no visible wait |
| Backup, restore, database open | same as today; the two tables are tiny |

How the design keeps those targets:

- **Content is code, not rows.** No database read to show a lesson, and no
  parsing of 300 lessons at start.
- **Subjects load on demand.** Opening a subject loads only that subject.
- **No whole-table reads.** Progress and cards are read by index
  (`dueDate <= today`, or `lessonId = ...`), not by `toArray()`.
- **Cards store the schedule, not the text.** A review session reads 20 cards
  and joins them to content in memory.
- **Writes are small.** Finishing a lesson writes one progress row and up to
  five card rows, in one transaction.
- **Install size is a download cost, not a rule.** The release zip is about
  760 KB today. Nine subjects of 30 lessons add about 0.8 MB. Record the measured
  number in each release note instead of capping it at 2 MB.

The APK itself does not change: no native plugin, no new permission, no new
layer. Content rides on the existing web-bundle update, so no content request is
made and the update check stays the only network call.

Record the measured numbers in `docs/PERFORMANCE.md` when the first subject
lands, so the next change can be compared against them.

## 10. A free database: when it helps and when it does not

Should lessons come from a hosted database? For phase 1 the answer is **no**. A
database makes content slower and less reliable when the content changes only
when you write it:

- Every lesson open would wait on the network, or need a local copy and a cache
  layer.
- A network database is a new network call, so the rule "the update check is the
  only network call" and the privacy note in the README would change.
- If a local copy is cached in IndexedDB, it must stay out of backups. That means
  a second store and a second set of rules.
- The content is already on the phone in the bundle. Nothing beats that.

**When a database earns its place:**

1. **Sync of personal data** between the phone and the browser build, or a second
   phone. This is the real missing feature: today your data lives on one device
   plus manual backups.
2. **Content without a release.** A signed JSON file on the releases page,
   fetched like `latest.json`, covers this without a database.

**Free plans** (checked 15 December 2026):

| Service | Free plan | Catch |
| --- | --- | --- |
| Neon | Postgres, 1 GB per project, 100 projects, 5 GB transfer per month | Compute sleeps after 5 minutes idle and wakes on the next query. No pause to clear by hand. |
| Supabase | Postgres, sign-in and file storage, 500 MB database, 2 active projects, 5 GB transfer | A project pauses after 1 week with no activity. |
| Turso | SQLite, 5 GB across 100 databases, 500 M row reads and 10 M row writes per month | Database only, no sign-in. |
| Cloudflare D1 | SQLite, 500 MB per database | Daily read and write caps. |
| Firestore | 1 GiB, 50,000 reads and 20,000 writes per day | Daily caps; Google account and SDK. |

**My pick if sync is built: Supabase.** Sign-in and the database are one
service. The free tier is far above one person's data: a few thousand small rows
is under 1 MB. Row-level security keeps each account to its own rows. Plan for
the 1-week pause: the sync screen must say "wake the project" with a link. If
that pause is not acceptable, Neon is the second pick. It wakes by itself, and a
small function sits in front of it.

Rules if a database is added, for sync or for content:

- **Dexie stays first.** The database is a copy, never the only copy. The app
  works fully offline and syncs when it can.
- **Soft delete syncs.** A deleted row syncs as `deletedAt`, not as a missing
  row.
- **Cached content lives apart.** Content read from the network goes in its own
  IndexedDB database, like file handles in the review (B19), never in Dexie and
  never in a backup.
- **The privacy note changes in the same release,** in the README and
  docs/UPDATES.md.
- **Sync is its own design.** It gets its own document and its own task, after
  the learning base works offline.

Nothing in phase 1 needs a database. The shapes below do not change if a copy
service is added later.

## 11. Screens (small on purpose)

1. **Knowledge page:** a second tab next to Resources, named **Learn**. Subjects
   as a simple list with progress: "Guitar — 4 of 12 lessons done".
2. **Subject page:** courses with lesson counts.
3. **Lesson page:** text, sources with "checked on" date, then the checks, then
   `Finish lesson`. A "Next lesson" link at the end.
4. **Review page:** one card at a time with three buttons. Keyboard: 1, 2, 3.
   Status text is announced to screen readers.
5. **Command Centre:** the "Reviews due" line when there is something to review.

Routes: `/knowledge/learn`, `/knowledge/learn/:subjectId`,
`/knowledge/learn/:subjectId/:courseId/:lessonId` and
`/knowledge/learn/review`. The Knowledge pages share a layout that owns the page
head and the Resources / Learn tabs. The subject page lists its courses with
their lessons, so there is no separate course screen.

The paper-and-ink style stays. No new chart, no streak counter, no badge.

## 12. Not in phase 1

- **Generated practice** for maths and physics, such as new numbers for every
  exercise. A `practice` field can be added to Lesson later without touching
  progress or cards. It needs a generator registry and a seed per attempt, and
  it is its own task.
- **Cloze checks** (fill the gap) and picture or chord-diagram checks.
- **Audio:** ear training with generated tones, a tuner or metronome, and a
  singing pitch check. These need a web audio implementation; the singing check
  also needs the microphone permission, which is a separate decision.
- **Lesson notes** and **AI help** (no model is planned at all).
- **Cloud sync** of personal data (section 10).
- **Full-text search** across lesson bodies.
- **Importing your own lessons.** If you want that later, your lessons are
  personal data and go in Dexie, with the backup size cost that follows.

## 13. Build order

**Built on 15 December 2026:** steps 1 to 6, with Guitar as the first subject
(3 lessons, 3 checks each) and a schema 5 fixture. `pnpm check` passes
(298 tests in 27 files), the production build passes, and the e2e specs cover the
new routes and the lesson-to-review flow.

Each step ends with `pnpm check`.

1. **Types and content loader.** `src/content/types.ts`, `types` test for all
   content rules. No database change.
2. **Schema 5 migration.** `lessonProgress` and `reviewCards`, repositories,
   backup migration 4→5, a fixture test, Trash coverage. No UI.
3. **Pure rules.** `checks.ts`: answer matching, card creation, step and date
   maths. Unit tests with a fixed date.
4. **Learn screens.** Subject list, course list, lesson page with checks, finish
   action. Lazy-loaded.
5. **Review screen** and the Command Centre line.
6. **First subject.** One subject only, written by hand, to test the shape.
7. Then the other subjects, one at a time, in your order.

## 14. Choices taken when work started

1. **First subject:** Guitar, with three lessons in one course (open chords and
   standard tuning).
2. **Checks per lesson:** 3 to 5, as planned.
3. **Reset vs Trash:** soft, like every other delete. Reset moves the progress row
   and its cards to Trash together, and Undo or Trash brings them back.
4. **Content language:** English only for now. A `lang` field can be added to
   Lesson later; nothing in the stored progress depends on it.

## 15. Decisions recorded

- Content is code, not data: no Dexie tables for Subject, Course, Lesson, Check.
- Personal data is two tables: `lessonProgress` keyed by lesson id, `reviewCards`
  with a unique `(lessonId, checkId)` index.
- Cards point at a check; they do not copy it.
- Review uses a fixed five-step table, with Again, Hard and Good.
- Removed content hides personal rows and never deletes them.
- A lesson is not a resource, and a subject is not a category.
- The 2 MB APK target is dropped. Speed is the top priority, and speed targets
  are measured and recorded.
- No hosted database in phase 1. Content is in the bundle because that is the
  fastest path. A free database is considered for sync of personal data
  (Supabase first, Neon second).
