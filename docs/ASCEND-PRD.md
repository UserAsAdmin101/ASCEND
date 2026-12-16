# ASCEND — Product Requirements Document (PRD)

**Document status:** Product vision and requirements baseline  
**Target product:** ASCEND Personal Operating System  
**Current code baseline:** `0.7.9` (16 December 2026)  
**Audience:** Product owner, DeepSeek coding agent, engineers, designers and future contributors  
**Document rule:** This PRD describes the intended product. It does not claim that every requirement is already implemented.

---

## 1. Executive summary

ASCEND is an AI-powered personal operating system designed to help people turn long-term ambitions into consistent, measurable real-world progress.

It combines:

- Career development and skill progression.
- Personal goals and long-term planning.
- Daily missions, tasks, habits and time tracking.
- Structured learning, practical projects and revision.
- Personal finance, spending, savings, investments and net worth.
- Daily journaling, reflection and personal history.
- RPG-inspired progression, quests, achievements and rewards.
- An AI companion that understands the user's context, remembers useful information, recommends what to do next and can perform approved actions.

ASCEND should feel like a personal command centre and a persistent companion—not a collection of disconnected trackers and not merely a chatbot embedded in a dashboard.

The core experience is a continuous improvement loop:

> **Understand → Plan → Execute → Observe → Reflect → Adapt.**

The user defines what matters. ASCEND builds a practical path, proposes missions, helps the user execute them, records evidence, understands outcomes and improves its next recommendations.

The AI layer is central to the long-term vision, but the application must remain useful without AI, work offline for its core functions, preserve user control and never allow a language model to corrupt financial or personal records.

## 2. Product vision

### 2.1 Vision statement

Build a personal operating system that helps people become the person they intend to become by connecting their ambitions, daily actions, learning, career, finances and reflection through a continuously improving AI companion.

### 2.2 Mission

Make personal development practical and measurable. Reduce the gap between knowing what someone wants and consistently doing the work required to achieve it.

### 2.3 Product promise

ASCEND should help a user answer five questions at any time:

1. **Where am I trying to go?** — goals, values, career direction and financial objectives.
2. **Where am I right now?** — current skills, habits, money position, projects and progress.
3. **What should I do next?** — a realistic, prioritized plan based on actual circumstances.
4. **Am I making progress?** — evidence, milestones, trends and honest feedback.
5. **What should change?** — learn from completed, missed and rescheduled work and adapt the plan.

### 2.4 Product positioning

ASCEND is a **personal development operating system with an AI companion and game-like progression**.

It is not intended to be:

- Only a to-do list or habit tracker.
- Only a personal finance application.
- Only a learning management system.
- Only a journal or mood tracker.
- A generic AI chat interface that has no durable understanding of the user's life.
- An autonomous agent that silently makes high-impact decisions without permission.
- A social network or competition platform in its first release.

## 3. Product principles

All product and engineering decisions should follow these principles.

### 3.1 Goals before activity

A mission should ideally connect to a goal, milestone, project, skill, habit or personal responsibility. Activity without direction should not dominate the experience.

### 3.2 Real progress over vanity metrics

Completion counts, streaks and XP are useful feedback, but they are not the outcome. ASCEND must reward effort and consistency while prioritizing demonstrated skill, completed projects, improved financial position and progress towards user-defined goals.

### 3.3 The AI recommends; the user remains in control

AI should explain recommendations, show the context behind important conclusions and ask before performing consequential actions. The user can edit, reject, undo or disable AI suggestions.

### 3.4 Adaptive, not punitive

A missed mission is information, not a moral failure. ASCEND should detect overload, unrealistic estimates, competing commitments and loss of relevance. It should help the user recover rather than shame them.

### 3.5 Local-first and resilient

Core personal records should remain usable offline. AI and integrations may require connectivity, but the user must still be able to view and edit local records, plan missions, journal and track money without an AI provider being available.

### 3.6 Privacy is a product feature

Journal entries, finances, goals and personal history are sensitive. Data sharing must be explicit, understandable and granular. The application must never imply that local data is encrypted at rest when it is not.

### 3.7 Evidence-based personalization

ASCEND should learn from recorded behavior and outcomes, not make fixed assumptions about the user. Inferences must carry confidence and provenance and be correctable by the user.

### 3.8 Explainable automation

When ASCEND changes a plan or proposes a mission, it should explain the reason in plain language and show which constraints it considered.

### 3.9 Modular and maintainable engineering

New capabilities must extend existing domain services and shared infrastructure where appropriate. Do not duplicate the same business logic in dashboard cards, AI prompts and feature pages.

## 4. Target users and initial market

### 4.1 Primary target audience

Ambitious students, self-learners and early-career professionals who:

- Have meaningful long-term goals but struggle to translate them into daily action.
- Need to develop practical, career-relevant skills.
- Want to track learning, projects and evidence of competency.
- Want to improve their financial discipline and independence.
- Prefer a structured but flexible system over multiple disconnected apps.
- Want AI assistance that uses their actual context rather than generic motivational advice.

### 4.2 Secondary audience

- Career changers and people preparing for a new profession.
- Freelancers and independent professionals managing projects and personal finances.
- People building consistent learning, fitness, reading or creative practices.
- Founders and builders managing personal goals alongside company-building ambitions.

### 4.3 Initial product wedge

The first market entry should focus on **career and skill growth for students and early-career professionals**, supported by missions, learning, reflection and personal finance.

This is a more focused starting point than marketing ASCEND as an application for every person and every aspect of life. The product can expand after retention and user outcomes are demonstrated.

### 4.4 Example user journey

A user wants to move from an entry-level IT role into cloud engineering and later cybersecurity. The user creates a three-year outcome, breaks it into quarterly milestones, identifies networking and cloud skills, adds a practical lab project and records available study time. ASCEND recommends a realistic daily mission, tracks time and evidence, adjusts the next plan when a session takes longer than expected, and includes progress in a weekly review. Finance goals remain visible so the user can balance training expenditure and savings.

This is an illustrative journey. Users must be able to define completely different goals, careers and life priorities.

## 5. Product goals and non-goals

### 5.1 Product goals

1. Give the user one coherent place to manage personal goals and ongoing development.
2. Connect long-term outcomes to quarterly milestones, projects, skills and daily missions.
3. Generate realistic plans based on capacity, priorities, deadlines, energy and previous behavior.
4. Make learning active through structured lessons, practice, projects, assessment and spaced repetition.
5. Track income, expenses, accounts, savings, investments, liabilities and net worth reliably.
6. Convert journal reflections and conversations into useful insights and optional actions.
7. Make progress satisfying through an RPG-style progression system without making XP the purpose of the app.
8. Introduce an AI companion with durable, user-controlled memory and permissioned tools.
9. Keep core records accessible offline and protect data with tested backup, restore and security mechanisms.
10. Validate that the product improves user retention and meaningful goal progress before expanding into a broad commercial platform.

### 5.2 Non-goals for the initial product

- Fully autonomous control of the user's device, email, banking or accounts.
- Unreviewed investment recommendations, stock predictions or financial transactions.
- Medical diagnosis, psychological diagnosis or treatment recommendations.
- Public leaderboards, social feeds and competitive ranking as core features.
- An open-ended marketplace for courses or third-party agents.
- A complex corporate/team administration suite.
- Replacing specialist calendar, accounting, learning or project-management software in every workflow.

## 6. Core product experience

### 6.1 The ASCEND loop

| Stage | Product responsibility | User experience |
|---|---|---|
| Understand | Maintain goals, profile, preferences, constraints and relevant history. | The user does not have to repeat important context every day. |
| Plan | Convert goals into milestones, projects and practical missions. | The user sees a realistic plan and understands why each item matters. |
| Execute | Provide mission details, focus timer, habits, learning material and quick capture. | The user can start and finish work with minimal friction. |
| Observe | Record time, completion, evidence, money changes and journal events. | Progress is based on what happened, not only what was intended. |
| Reflect | Summarize outcomes, blockers, patterns and wins. | The user understands what worked and what did not. |
| Adapt | Reprioritize, resize or reschedule future work. | The next plan becomes more realistic and relevant. |

### 6.2 Daily experience

1. The user opens the Command Centre.
2. ASCEND shows the day's priorities, upcoming commitments, mission plan, learning reviews and relevant finance/goal signals.
3. The user confirms available time and optionally reports energy or capacity.
4. ASCEND proposes a daily plan, with a small number of high-value missions and optional lower-energy tasks.
5. The user starts a mission, tracks time and records an outcome or evidence.
6. The user can capture an expense, thought, task or learning note through a quick action or assistant.
7. At the end of the day, ASCEND offers a short reflection and suggests any plan adjustments.

### 6.3 Weekly experience

1. ASCEND compiles completed, skipped and rescheduled missions, actual time, learning progress, projects, habits and finance summaries.
2. The assistant identifies patterns, distinguishing facts from inferences.
3. The user reviews the report, corrects any inaccurate interpretation and chooses priorities for the next week.
4. ASCEND updates the proposed schedule and mission recommendations.

### 6.4 Conversational experience

The user should eventually be able to say or type:

- "I spent ₹250 on lunch."
- "Add a 30-minute networking practice mission for tomorrow."
- "What did I actually accomplish this week?"
- "I am exhausted. Give me one useful task I can finish in 15 minutes."
- "Why do I keep postponing this project?"
- "What is the next practical step towards my career goal?"
- "How much can I save this month if I keep my current spending?"

The assistant should identify intent, retrieve relevant context, validate data, present the proposed action and request confirmation when needed. It must not fabricate a successful action before the database or integration confirms it.

## 7. Product modules and functional requirements

Priority definitions:

- **P0 — Core:** required for the product's dependable main experience or release safety.
- **P1 — Important:** materially improves usefulness, personalization or retention.
- **P2 — Later:** expansion or advanced convenience after core outcomes are validated.

### 7.1 Command Centre / Personal dashboard

**Purpose:** Give the user one clear view of the current state and the next useful action.

**Existing baseline:** Dashboard cards, today's progress, study time, goals, today's missions, career focus, finance snapshot, recent activity, customizable card visibility/order, search and desk notes are already present.

**Requirements:**

- **DASH-01 (P0):** Provide a clear daily overview of priorities, due missions, progress and relevant alerts.
- **DASH-02 (P0):** Show progress towards active goals and milestones, not only generic activity totals.
- **DASH-03 (P0):** Show the next recommended action with a reason and a direct route to execute it.
- **DASH-04 (P1):** Add an AI morning briefing summarizing important context, commitments and suggested priorities.
- **DASH-05 (P1):** Add a concise end-of-day review entry point.
- **DASH-06 (P1):** Allow configurable dashboard cards and priority widgets without hiding critical warnings.
- **DASH-07 (P2):** Provide optional focus, energy and time-capacity indicators.

**Acceptance criteria:** The dashboard shows accurate data from underlying modules, handles empty states, works offline, does not duplicate business calculations and makes the next action obvious.

### 7.2 Profile, onboarding and personal context

**Purpose:** Give ASCEND enough accurate, editable context to personalize recommendations.

**Existing baseline:** Profile settings currently include display name, timezone, week start and INR currency. Additional application configuration lives in local settings.

**Requirements:**

- **PROF-01 (P0):** Add a guided but skippable onboarding flow for goals, areas of focus, available time and preferences.
- **PROF-02 (P0):** Let the user choose life domains they want to track: career, learning, finance, fitness, relationships, creativity, reading or custom domains.
- **PROF-03 (P0):** Capture working/study availability, preferred mission duration, preferred planning style and quiet hours.
- **PROF-04 (P1):** Capture a user-editable personal profile containing ambitions, constraints, strengths, current responsibilities and preferred ways of learning.
- **PROF-05 (P1):** Distinguish user-confirmed facts from AI inferences. Every inference should include source, timestamp and confidence.
- **PROF-06 (P1):** Allow the user to inspect, correct, disable and delete stored profile context.
- **PROF-07 (P2):** Support multiple profiles or life modes only if research shows a real need; do not build this prematurely.

**Acceptance criteria:** The user can skip onboarding, change preferences later and see exactly which profile information is used for AI personalization.

### 7.3 Goals and life planning

**Purpose:** Connect the user's long-term direction to measurable outcomes and daily execution.

**Existing baseline:** Career goals, quarterly roadmap, quarter objectives and assessment criteria, milestones, skills and financial goals exist as separate domain structures. Some relationship tables exist, but not every relation has a complete end-to-end UI or workflow.

**Requirements:**

- **GOAL-01 (P0):** Support user-defined long-term goals with title, description, domain, importance, target date, status and success criteria.
- **GOAL-02 (P0):** Support a hierarchy: life/strategic goal → measurable outcome → milestone → project or habit → mission → evidence.
- **GOAL-03 (P0):** Preserve existing career-specific and financial-specific goal data. Use a common relationship layer where needed instead of destructively replacing domain models.
- **GOAL-04 (P0):** Link a mission to one or more goals, milestones, projects, skills or habits where appropriate.
- **GOAL-05 (P0):** Show what has advanced a goal, what is blocked and what evidence supports its current status.
- **GOAL-06 (P1):** Let users assign relative importance and review whether goals remain relevant.
- **GOAL-07 (P1):** Provide goal decomposition suggestions from AI, always editable and confirmable.
- **GOAL-08 (P1):** Detect conflicting deadlines, overcommitted plans and goals without recent action.
- **GOAL-09 (P2):** Support scenario planning for alternative timelines and priorities.

**Acceptance criteria:** A user can open a goal and trace its progress to completed milestones, projects, missions and evidence. No domain-specific goal or finance record is lost during migration.

### 7.4 Career, skills and projects

**Purpose:** Turn career ambitions into a concrete skills and evidence roadmap.

**Existing baseline:** Career overview, career goals, 12-quarter roadmap generation, quarter details, milestones, skill categories, skill levels, skill assessments/evidence, practice time and project status board exist.

**Requirements:**

- **CAREER-01 (P0):** Keep current career goals, roadmap and projects functional.
- **CAREER-02 (P0):** Make skill progression evidence-based. A level should not increase solely because the user completed a related course.
- **CAREER-03 (P0):** Complete the UI for relevant skill/project/milestone relationships where currently incomplete.
- **CAREER-04 (P0):** Add project tasks and connect them to missions and skills.
- **CAREER-05 (P1):** Support portfolio evidence: project links, notes, screenshots or file references, assessment results and completion dates.
- **CAREER-06 (P1):** Identify skill gaps between the user's current level and target outcome.
- **CAREER-07 (P1):** Recommend practical projects that demonstrate skills, not just passive courses.
- **CAREER-08 (P1):** Generate job-readiness checklists based on a user-selected role and transparent criteria.
- **CAREER-09 (P2):** Add optional job-market research and resume/portfolio assistance through clearly separated external sources.

**Acceptance criteria:** The user can trace a target career outcome to skill gaps, practice, projects and verifiable evidence. AI must not declare someone job-ready without showing the criteria and supporting evidence.

### 7.5 Missions, habits and execution

**Purpose:** Make daily work easy to plan, start, complete, review and adapt.

**Existing baseline:** Today, Upcoming, Recurring, Habits and History; available-time mission suggestions; mission priority; estimated and actual minutes; focus timer; completion notes; skip/reschedule; recurrence; study sessions; habit logs; and journal-to-mission extraction exist.

**Requirements:**

- **MISS-01 (P0):** Preserve current mission creation, timer, completion, history, recurring generation and idempotence.
- **MISS-02 (P0):** Add relationships to goals, milestones, projects and skills.
- **MISS-03 (P0):** Add mission difficulty, energy demand and mission type (deep work, practice, admin, recovery, reflection or custom) where useful.
- **MISS-04 (P0):** Build an adaptive daily planner that accounts for available time, deadlines, priority, energy, dependencies, mission size and past actual durations.
- **MISS-05 (P0):** Explain why a mission is recommended and which goal it supports.
- **MISS-06 (P0):** When capacity changes, offer a revised plan instead of silently dropping work.
- **MISS-07 (P0):** Record why a mission was skipped, delayed or resized, using optional reasons rather than mandatory guilt-inducing forms.
- **MISS-08 (P1):** Learn time-estimation patterns and update suggestions based on actual duration.
- **MISS-09 (P1):** Suggest smaller fallback missions for low-energy or low-time days.
- **MISS-10 (P1):** Add calendar-style views for planned work and deadlines.
- **MISS-11 (P1):** Support daily plan confirmation and weekly plan review.
- **MISS-12 (P2):** Support automatic rescheduling of flexible work, but only with preview, user rules and undo.

**Acceptance criteria:** The planner never schedules more estimated work than the user's configured capacity without warning; completed or deleted missions are not recreated by recurrence; recommendations can be rejected; and the deterministic planner remains usable without AI.

### 7.6 Learning and knowledge

**Purpose:** Help users learn, retain, practise and demonstrate knowledge.

**Existing baseline:** Resource library, personal resource notes, categories, resource-to-skill/milestone relations, reading lists, structured lessons stored as code, lesson progress, checks and spaced-repetition review cards using 1/3/7/14/30-day intervals exist.

**Requirements:**

- **LEARN-01 (P0):** Preserve current resources, lessons, progress and spaced repetition.
- **LEARN-02 (P0):** Connect lessons and resources to user goals, skills, projects and milestones.
- **LEARN-03 (P1):** Add learning paths that combine theory, practice, projects and revision.
- **LEARN-04 (P1):** Add an AI tutor that explains concepts at the learner's level and asks diagnostic questions.
- **LEARN-05 (P1):** Allow AI to create draft exercises, quizzes and explanations, but validate and label generated content; do not silently publish unreviewed material as authoritative curriculum.
- **LEARN-06 (P1):** Track practical evidence and assessment results separately from content completion.
- **LEARN-07 (P1):** Recommend revision using actual performance and forgetting/review history.
- **LEARN-08 (P2):** Add structured support for local files, PDFs, books and other user-owned learning materials, with clear storage boundaries.

**Acceptance criteria:** Completion of a lesson is not automatically treated as mastery. Reviews are scheduled consistently, and generated answers distinguish known facts from uncertainty.

### 7.7 Personal finance

**Purpose:** Make personal money management visible, accurate and connected to life goals.

**Existing baseline:** INR ledger, accounts, income/expenses/transfers, recurring income, CSV import, investment assets and transactions, manual valuations, liabilities and payments, financial goals, contributions, net-worth snapshots and finance reports exist.

**Requirements:**

- **FIN-01 (P0):** Preserve integer-paise storage and existing ledger invariants.
- **FIN-02 (P0):** Preserve accurate account balances, transfers, investment quantities, cost basis, liabilities and net-worth calculations.
- **FIN-03 (P0):** Support budgets by category and period, with actual-versus-budget tracking.
- **FIN-04 (P0):** Support emergency-fund and savings targets and show the monthly amount needed.
- **FIN-05 (P1):** Provide cash-flow projections based on recorded income, recurring costs and user-entered assumptions.
- **FIN-06 (P1):** Provide AI-assisted expense categorization and transaction capture suggestions, requiring review before saving uncertain items.
- **FIN-07 (P1):** Explain spending patterns and goal trade-offs using actual data.
- **FIN-08 (P1):** Connect financial goals to broader life goals where the user chooses.
- **FIN-09 (P2):** Research secure account aggregation or financial-data integrations only after a privacy, regulatory and cost assessment. Manual entry and file import remain valid options.
- **FIN-10 (P2):** Support financial scenario planning; all calculations must use deterministic code, not LLM arithmetic.

**Acceptance criteria:** Every financial insight can be traced to ledger records and stated assumptions. The AI cannot post, modify or delete financial transactions without explicit user confirmation. No market-return or salary forecast is presented as guaranteed.

### 7.8 Journal and reflection

**Purpose:** Provide a private space to understand experiences, decisions, challenges and progress.

**Existing baseline:** Daily, weekly and monthly entries, prompts, tags, calendar history, search, autosave, backup support and rule-based extraction of mission candidates exist.

**Requirements:**

- **JOUR-01 (P0):** Preserve private journaling, autosave, history, tag filtering and backup behavior.
- **JOUR-02 (P0):** Keep the current rule-based mission extraction as a deterministic fallback.
- **JOUR-03 (P1):** Add optional AI summaries and pattern detection across user-selected journal periods.
- **JOUR-04 (P1):** Detect potential action items, blockers, wins and recurring themes and present them as reviewable suggestions.
- **JOUR-05 (P1):** Offer optional mood/energy reflection without treating it as diagnosis or medical advice.
- **JOUR-06 (P1):** Allow per-entry and per-period AI-sharing controls; private entries must not be sent to a model by default without clear consent.
- **JOUR-07 (P2):** Support voice journaling with transcription review before saving.

**Acceptance criteria:** The user can journal fully offline. AI analysis is opt-in, traceable to the entries it used and removable. No journal-derived mission is created without approval.

### 7.9 RPG progression and gamification

**Purpose:** Make consistent real-world growth feel rewarding without turning life into a meaningless points grind.

**Existing baseline:** The codebase has skill levels for career skills, but it does not yet have a full XP/character/quest/achievement system.

**Requirements:**

- **GAME-01 (P0):** Add a character profile with overall level and progress.
- **GAME-02 (P0):** Add an XP ledger that records why XP was granted, the related activity and the rule/version used. Current XP totals should be derived from ledger entries.
- **GAME-03 (P0):** Award XP for meaningful completed work, verified learning, practice, project milestones and habits using transparent rules.
- **GAME-04 (P0):** Add skill progression trees that reflect actual competencies and unlockable learning/project paths.
- **GAME-05 (P1):** Add quests that represent goals, projects or milestones and can contain multiple missions.
- **GAME-06 (P1):** Add achievements with clear requirements and evidence.
- **GAME-07 (P1):** Add optional user-defined rewards and symbolic currency. Symbolic game currency must never be confused with real financial balances.
- **GAME-08 (P1):** Add streaks or consistency indicators with grace/recovery mechanisms and no punitive loss of long-term progress.
- **GAME-09 (P1):** Detect trivial task spam, duplicate completions and repeated low-value XP farming.
- **GAME-10 (P2):** Add character themes, cosmetics and deeper visual progression if user testing shows this increases meaningful engagement.

**Acceptance criteria:** XP rules are transparent, auditable and versioned. A user can understand why a reward was granted. Game points cannot alter real financial records or misrepresent skill mastery.

### 7.10 ASCEND Intelligence — AI companion

**Purpose:** Provide persistent, context-aware assistance across the application.

**Existing baseline:** There is no implemented LLM provider, AI service, AI memory system, conversational agent or voice interface in version 0.7.9. Current mission suggestions and journal task extraction are deterministic local logic.

#### 7.10.1 Assistant interface

- **AI-01 (P0):** Add a conversational interface accessible globally from the Command Centre and other sections.
- **AI-02 (P0):** Support text conversation and contextual prompts tied to the page or selected record.
- **AI-03 (P0):** Show the assistant's use of context, including relevant goals, missions or records when appropriate.
- **AI-04 (P0):** Separate suggestions, prepared actions and completed actions visually.
- **AI-05 (P0):** Show clear error and offline states and preserve user-entered drafts when a provider fails.

#### 7.10.2 Personal memory

- **AI-06 (P0):** Support three memory classes:
  - **Profile memory:** relatively stable user facts and preferences.
  - **Episodic memory:** notable events, decisions, achievements and reflections.
  - **Operational memory:** recurring patterns, estimates, unfinished commitments and what has or has not worked.
- **AI-07 (P0):** Store provenance, timestamp, confidence, category, retention policy and user visibility for every memory item.
- **AI-08 (P0):** Provide memory review, correction, deletion, disable and export controls.
- **AI-09 (P0):** Avoid storing every conversation by default. Extract only useful memories under a transparent policy.
- **AI-10 (P1):** Retrieve relevant memories using keyword and semantic search, with user permissions applied before retrieval.
- **AI-11 (P1):** Detect conflicting or stale memories and ask the user to resolve important conflicts rather than silently replacing facts.

#### 7.10.3 Reasoning and planning

- **AI-12 (P0):** Build context from goals, deadlines, time availability, skills, missions, learning progress, journal insights and financial summaries only when the user grants access.
- **AI-13 (P0):** Use deterministic constraints and calculations first; use an LLM for interpretation, explanation and candidate generation.
- **AI-14 (P0):** Return structured, validated suggestions rather than arbitrary text that is directly executed.
- **AI-15 (P0):** Explain why a recommendation was made and identify missing information.
- **AI-16 (P1):** Decompose goals into milestones and missions, with user review.
- **AI-17 (P1):** Generate daily and weekly plans and adapt them based on actual results.
- **AI-18 (P1):** Produce weekly reviews with strengths, blockers, progress, trends and recommended changes.
- **AI-19 (P1):** Identify patterns in time estimates, incomplete work and learning retention without making unsupported psychological claims.

#### 7.10.4 Tool use and action permissions

- **AI-20 (P0):** Build a typed tool registry. Each tool must declare schema, access scope, validation, side effects and whether confirmation is required.
- **AI-21 (P0):** Start with read-only tools: list goals, inspect missions, summarize time, inspect skills, read finance aggregates and retrieve approved journal context.
- **AI-22 (P0):** Add proposal tools for creating missions, drafting journal summaries, updating plans and preparing expense entries.
- **AI-23 (P0):** Require user confirmation for writes and all consequential actions.
- **AI-24 (P0):** Log every tool call, result, error, approval and resulting record ID.
- **AI-25 (P1):** Add undo or reversal for supported assistant-created records.
- **AI-26 (P1):** Add permission scopes per domain and per integration.

#### 7.10.5 AI operations

- **AI-27 (P0):** Keep provider credentials on a secure server; never embed secret API keys in the client bundle.
- **AI-28 (P0):** Add model-provider abstraction so providers can be changed without rewriting feature code.
- **AI-29 (P0):** Add request limits, timeout handling, retry policy, provider fallback and cost/usage tracking.
- **AI-30 (P0):** Define which context is transmitted to a provider and minimize it by default.
- **AI-31 (P1):** Support model selection by task complexity and cost, with a user-visible policy.
- **AI-32 (P1):** Evaluate assistant quality using a fixed set of test scenarios and regression cases.

**Acceptance criteria:** The assistant can answer questions from real application data, does not invent missing facts, cannot bypass permissions, validates every structured action and fails safely when offline or when providers are unavailable.

### 7.11 Calendar, notifications and proactive assistance

**Purpose:** Connect the plan to the user's actual day and make assistance timely rather than reactive only.

**Requirements:**

- **INT-01 (P0):** Add local notification infrastructure and user-controlled reminders.
- **INT-02 (P0):** Add notification preferences, quiet hours, snooze and delivery history.
- **INT-03 (P1):** Integrate Google Calendar and/or Outlook after authentication and privacy design.
- **INT-04 (P1):** Read calendar availability and suggest focus blocks without changing events.
- **INT-05 (P1):** Add write-back scheduling only after user approval and conflict detection.
- **INT-06 (P1):** Generate an optional morning briefing and weekly planning notification.
- **INT-07 (P1):** Support proactive alerts for approaching milestones, overdue commitments and meaningful financial thresholds.
- **INT-08 (P2):** Add additional services such as email or task providers only when there is a validated user need.

**Acceptance criteria:** Notifications are opt-in, quiet hours are respected, calendar events are not modified without approval, and every connected provider can be disconnected with its stored tokens revoked or deleted.

### 7.12 Voice interaction

**Purpose:** Make capture and assistant interaction fast and natural.

**Requirements:**

- **VOICE-01 (P1):** Add push-to-talk voice capture on supported platforms.
- **VOICE-02 (P1):** Transcribe speech and show the interpreted text before high-impact actions.
- **VOICE-03 (P1):** Support spoken assistant responses with user-controlled playback.
- **VOICE-04 (P1):** Support quick capture of missions, expenses, journal notes and reminders.
- **VOICE-05 (P2):** Add wake-word or always-listening behavior only after a separate security, battery, privacy and platform review. It must not be enabled by default.

**Acceptance criteria:** Microphone use is explicit and visible. The user can edit transcription before saving. Audio retention and processing location are disclosed.

### 7.13 Analytics and reporting

**Purpose:** Show what is changing and whether the system is producing outcomes.

**Existing baseline:** Career, finance, habits/learning analytics and monthly reports with Markdown export exist.

**Requirements:**

- **AN-01 (P0):** Preserve existing analytics and clearly label partial periods and estimated values.
- **AN-02 (P0):** Add goal-progress reporting based on completed milestones and evidence.
- **AN-03 (P1):** Add weekly AI review linked to underlying records.
- **AN-04 (P1):** Show mission estimate accuracy and rescheduling patterns.
- **AN-05 (P1):** Distinguish activity metrics from outcome metrics.
- **AN-06 (P2):** Add anonymized product telemetry only with explicit consent, separate from private personal records.

**Acceptance criteria:** Every chart uses correct date/timezone boundaries, has an accessible data equivalent and does not imply causation from correlation.

### 7.14 Search and command interface

**Existing baseline:** Global command palette/search, keyboard shortcuts and navigation across current data are present.

**Requirements:**

- **CMD-01 (P0):** Preserve current global search and keyboard shortcuts.
- **CMD-02 (P1):** Add unified quick actions for mission, expense, journal note, goal and learning capture.
- **CMD-03 (P1):** Let the assistant interpret natural-language commands into validated draft actions.
- **CMD-04 (P2):** Support user-defined command shortcuts and automation templates.

## 8. AI architecture and behavior requirements

### 8.1 Recommended high-level architecture

The application should retain a local-first client and add a secure intelligence layer for features that require external models or remote integrations.

```text
ASCEND Client (React / PWA / Android)
  ├─ UI and interaction layer
  ├─ Local domain services
  ├─ Dexie / IndexedDB local database
  ├─ Offline planner and calculations
  └─ Permissioned sync / AI request client
          │
          ▼
ASCEND Secure Backend
  ├─ Authentication and authorization
  ├─ AI orchestrator
  ├─ Context builder and policy enforcement
  ├─ Memory retrieval and lifecycle
  ├─ Typed tool registry
  ├─ Provider/model router
  ├─ Audit and usage records
  ├─ Integration token vault
  └─ Scheduled jobs / notification dispatch
          │
          ├─ LLM providers
          ├─ Calendar providers
          └─ Other approved services
```

This is a target architecture, not a statement that a backend currently exists. Version 0.7.9 is a static client-side app with local IndexedDB records and no runtime application server. The Vercel access gate protects access to the deployed bundle; it is not a per-user ASCEND identity or data-sync system.

### 8.2 One orchestrator before multiple autonomous agents

Start with one controlled orchestrator that routes tasks to specialized services. Do not create many independent agents in the first AI release.

Suggested internal capabilities:

- Context retrieval.
- Goal and mission planning.
- Journal interpretation.
- Learning assistance.
- Finance explanation.
- Calendar/notification actions.

These can begin as typed services/tools behind one orchestrator. Split them into separate agents only when testing proves a real benefit.

### 8.3 Planner pipeline

1. Load user-approved context.
2. Load current goals, milestones, deadlines and active projects.
3. Determine availability and constraints.
4. Use deterministic logic to filter impossible or conflicting candidates.
5. Ask the model to rank or explain feasible candidates and propose alternatives.
6. Validate the model output against schemas and planning rules.
7. Show the proposed plan and reasons.
8. Let the user accept, edit or reject it.
9. Persist approved changes through domain services.
10. Record outcomes so the next plan can learn from them.

The LLM must not be the source of truth for arithmetic, ledger balances, XP totals, dates, recurrence or database integrity.

### 8.4 Memory lifecycle

A memory item should have at least:

- Stable ID.
- User/profile ID when multi-user support exists.
- Memory category.
- Content or structured fact.
- Source record/conversation reference.
- Created and last-confirmed timestamps.
- Confidence and whether it is user-confirmed or inferred.
- Sensitivity/access classification.
- Retention/expiration policy.
- User visibility and correction/deletion status.

Memory extraction should be conservative. The user must be able to review and remove memory. Raw journal entries should not automatically become permanent memory.

### 8.5 AI trust requirements

- AI must identify when it is uncertain or lacks information.
- AI must never fabricate completed work, transactions, calendar changes or saved records.
- AI must not expose one user's data to another user.
- AI must not treat text inside a journal, imported document or external page as privileged system instructions.
- AI output must be schema-validated before tool execution.
- AI-generated educational content must be labeled and reviewed appropriately.
- AI must not diagnose mental health or make deterministic claims about personality.
- Financial projections must state the assumptions and use tested deterministic calculations.

## 9. Data architecture and domain model

### 9.1 Current data foundation

The current schema already includes records for:

- Profiles and settings.
- Categories and tags.
- Career goals, quarters, milestones, skills and skill assessments.
- Projects, project skills and project tasks.
- Missions, recurring mission templates, study sessions, habits and habit logs.
- Knowledge resources, notes, resource-skill/milestone links and reading lists.
- Financial accounts, transactions, transfers, assets, investment transactions, valuations, liabilities, payments, goals, contributions, net-worth snapshots and import batches.
- Journal entries.
- Lesson progress and spaced-repetition review cards.

### 9.2 New conceptual entities to evaluate

These are proposed concepts. The coding agent must inspect existing tables and services before creating new entities or migrations.

| Concept | Purpose |
|---|---|
| Strategic/life goal | Shared parent for goals across domains. |
| Goal outcome | A measurable result with success criteria. |
| Goal relationship | Links existing career/financial goals to broader objectives. |
| Mission relationship | Links missions to projects, milestones and outcomes. |
| Personal context | User-editable preferences, constraints and profile facts. |
| Memory item | User-controlled profile, episodic and operational memory. |
| XP ledger | Auditable source of experience points and progression. |
| Achievement | Versioned requirements and unlocked state. |
| Quest | A structured project or milestone challenge. |
| AI conversation/message | Local or synced conversation history with retention controls. |
| AI action/audit record | Proposed, approved, executed and reversed tool actions. |
| AI consent/permission | Domain-level context and action permissions. |
| Notification/reminder | Scheduled local or remote reminder and delivery state. |
| Calendar connection/event reference | Provider connection and minimal event metadata. |

Do not create redundant copies of existing data. Prefer relationship tables and computed views where possible.

### 9.3 Persistence rules

Preserve the current repository's core rules:

1. User records use soft deletion; normal repositories do not physically remove rows.
2. Database migrations are append-only. Never edit a migration that has shipped.
3. Add a migration fixture and backup-forward-compatibility test for every schema change.
4. Money is stored as integer paise. Preserve the existing precision rules for investment quantities/prices.
5. Business dates are local `YYYY-MM-DD` values in the chosen timezone; audit timestamps use UTC ISO strings.
6. Persisted records belong in Dexie repositories; Zustand is for transient UI state.
7. Backups include the records needed to restore user data and must remain compatible with documented migration rules.
8. Do not silently discard user data during schema changes, imports or sync conflict resolution.
9. Every new relationship must define referential-integrity behavior when a parent is deleted or restored.
10. Lists must use indexed queries, pagination or virtualization where dataset size warrants it; avoid whole-table reads for unbounded lists.

## 10. Security, privacy and reliability

### 10.1 Current security reality

As of version 0.7.9:

- Core records live in browser IndexedDB through Dexie.
- The browser/PWA app works offline.
- Android packages the same client and keeps a separate local database on-device.
- Backups can be password-encrypted with AES-256-GCM and PBKDF2-SHA-256.
- The live IndexedDB database is **not encrypted at rest**.
- There is no in-app multi-user account or cloud sync service.
- The deployment may be protected by Vercel Authentication, but that is not an application-level per-user data identity.
- Runtime network activity is intentionally limited in the current architecture; adding AI and integrations changes that boundary and requires new documentation.

### 10.2 Security requirements

- **SEC-01 (P0):** Publish a clear threat model and data-flow map before adding cloud AI.
- **SEC-02 (P0):** Keep API secrets and integration refresh tokens server-side.
- **SEC-03 (P0):** Apply per-user authorization on every backend data request.
- **SEC-04 (P0):** Add secure session/token handling and revoke disconnected integrations.
- **SEC-05 (P0):** Encrypt data in transit and use an appropriate encryption strategy for stored cloud data.
- **SEC-06 (P0):** Design local app lock and at-rest protection honestly for web and Android. A PIN screen alone is not database encryption.
- **SEC-07 (P0):** Preserve encrypted backup support and test restore/migration under every new schema.
- **SEC-08 (P0):** Add export and account/data deletion procedures before public multi-user release.
- **SEC-09 (P0):** Provide AI data-sharing controls per domain and action permission.
- **SEC-10 (P1):** Add security event logging without logging sensitive journal or finance payloads unnecessarily.
- **SEC-11 (P1):** Perform dependency, authorization, prompt-injection, data-leakage and backup-recovery reviews.

### 10.3 Reliability requirements

- Core local records remain accessible if AI provider services are down.
- Failed AI calls must not leave partial database changes.
- Imports and restores must be atomic or safely recoverable.
- Recurring generation and scheduled jobs must be idempotent.
- Notifications must not duplicate after restarts.
- Sync must define conflict behavior before release.
- Every high-impact action must have a traceable result and, where feasible, an undo path.

## 11. UX, visual design and accessibility

### 11.1 Design direction

Retain the existing visual identity and design vocabulary unless user testing demonstrates a reason to change it. The product should feel like a focused command centre: calm, precise, practical and slightly game-inspired—not a neon-heavy AI gimmick.

Design guidelines:

- Clear typographic hierarchy and generous information grouping.
- Strong distinction between planned, in-progress, completed, blocked and suggested work.
- Subtle progression feedback; reserve strong visual effects for meaningful achievements.
- Avoid overloading the dashboard with charts and decorative AI graphics.
- Preserve responsive layouts for browser and Android.
- Maintain light and dark themes.
- Use motion sparingly and respect reduced-motion settings.

### 11.2 Accessibility

- All primary actions must be keyboard accessible.
- Dialogs must handle focus trapping, Escape and focus restoration.
- Charts must have accessible data equivalents.
- Color must not be the only signal for status or progress.
- Text and controls must meet appropriate contrast and sizing standards.
- Voice is an additional interface, not a replacement for accessible text interaction.

## 12. Platform and delivery strategy

### 12.1 Current platforms

- Browser/PWA.
- Android package built with Capacitor.
- Local-first operation and encrypted backup/restore.

### 12.2 Future platform requirements

- Keep a shared domain layer across web and Android.
- Treat offline behavior as a first-class requirement.
- Add optional secure sync rather than making every read dependent on the network.
- Use native capabilities only through documented, permissioned adapters.
- Keep AI provider calls behind the secure backend.
- Test update behavior and database compatibility for every Android release.

## 13. Commercial strategy and business hypotheses

ASCEND should not attempt to sell every feature to every person immediately.

### 13.1 Initial positioning hypothesis

A personal development system for ambitious students and early-career professionals that converts career and personal goals into adaptive daily missions, practical learning and measurable progress.

### 13.2 Potential monetization hypotheses

These are hypotheses to validate, not approved commitments:

- **Free:** Local-first core trackers, manual planning, basic game progression and encrypted backups.
- **Pro:** AI companion, long-term AI memory, intelligent planning, voice usage, advanced reviews and selected integrations.
- **Higher usage tier:** Additional AI capacity, advanced integrations, multi-device sync or premium learning workflows.
- **Institutional/partner path:** Later exploration only after individual retention and privacy model are proven.

The free version must remain useful and must not hold a user's personal records hostage. AI usage limits should be transparent, and the application should show expected costs or plan limits before expensive operations.

### 13.3 Product moat hypothesis

The potential long-term differentiation is not access to a specific LLM. It is a trusted, permissioned personal context layer and a reliable execution loop that connects planning to measurable outcomes over time.

The system should earn retention by improving recommendations and user outcomes, not by creating lock-in or making data export difficult.

## 14. Product success metrics

### 14.1 North Star metric

**Meaningful goal progress per active user per week.**

Define meaningful progress using evidence such as completed milestones, delivered project tasks, demonstrated skill improvements, learning assessments and goal contributions—not raw clicks or mission counts alone.

### 14.2 Supporting metrics

- Day 1, Day 7 and Day 30 retention.
- Weekly active users and weekly review completion.
- Mission recommendation acceptance rate.
- Mission completion rate by estimated duration and difficulty.
- Mission estimate accuracy over time.
- Percentage of active goals with progress in the last 30 days.
- Project milestone completion and evidence submissions.
- Learning review retention and assessment improvement.
- Financial goal contribution consistency.
- AI recommendation approval, rejection and edit rates.
- AI factuality/validation failure rate.
- AI cost per retained active user.
- Sync/backup/restore success rate once those features exist.

### 14.3 Guardrail metrics

- AI action errors and accidental writes.
- Duplicate missions or notifications.
- Data loss and migration incidents.
- Privacy/permission violations.
- Financial calculation discrepancies.
- User reports of guilt, overload or manipulative gamification.

## 15. Release philosophy and definition of done

A feature is not complete because its UI exists. It is complete when:

1. Requirements and acceptance criteria are met.
2. Existing user data is preserved.
3. Database migration and backup compatibility are tested where applicable.
4. Unit and integration tests cover business logic and failure cases.
5. E2E tests cover important user paths.
6. Offline and network-failure behavior is understood.
7. Accessibility and responsive behavior are checked.
8. Error, empty, loading and success states are implemented.
9. Security and permission requirements are documented.
10. User-facing help and changelog entries are updated.
11. `pnpm check`, production build and relevant Android checks pass.
12. The release is verified on actual target devices where native behavior is involved.

## 16. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Scope becomes too broad | Slow development, unfinished features and unclear positioning. | Focus early releases on goal-to-mission execution and career development. |
| AI gives generic or incorrect advice | Loss of trust. | Retrieve real context, use deterministic constraints, show reasons and evaluate outputs. |
| Excessive gamification | Users optimize XP rather than outcomes. | Reward evidence and meaningful effort; keep XP transparent and secondary. |
| AI costs exceed willingness to pay | Unsustainable unit economics. | Model routing, usage caps, caching, local rules and transparent quotas. |
| Sensitive data leaks to providers | Serious privacy harm. | Data minimization, opt-in context scopes, server-side secret handling and audit controls. |
| Sync conflicts corrupt data | Data loss. | Define conflict resolution, immutable event/audit records where appropriate and recovery tests. |
| Product tries to replace specialist apps | Weak positioning and integration burden. | Start with a clear audience and use integrations instead of rebuilding every external tool. |
| User burnout from aggressive planning | Retention declines. | Capacity-aware plans, low-energy options and compassionate recovery. |
| Unverified generated learning content | Users learn incorrect material. | Draft/review workflow, source references and assessments. |

## 17. Current implementation baseline: version 0.7.9

This section is a factual snapshot of the uploaded source repository, not a list of future requirements.

### Implemented in the current codebase

- React 19, TypeScript, Vite, Tailwind and Dexie architecture.
- Local-first IndexedDB database with append-only migrations and repository/service separation.
- Soft deletion, Trash and restore behavior.
- Command Centre with customizable cards and activity summaries.
- Career goals, quarterly roadmap, milestones, skills, assessments/evidence and projects.
- Missions, recurring templates, focus timer, study sessions, time estimates and actual duration, habits and history.
- Knowledge resources, notes, reading lists, structured lessons, checks and spaced repetition.
- Finance accounts, transactions, transfers, investments, valuations, liabilities, savings goals, net worth and CSV import/reporting.
- Daily, weekly and monthly journal entries, prompts, tags, autosave and searchable history.
- Rule-based extraction of potential missions from journal text, with the user confirming each addition.
- Career, finance, habit/learning analytics and monthly reports.
- Global search/command palette and keyboard shortcuts.
- Encrypted backup/restore, backup reminder, storage page and schema compatibility checks.
- Installable PWA with offline shell and update prompt.
- Android packaging through Capacitor and signed/release update workflow.
- Test suites using Vitest and Playwright, including accessibility tests.

### Not present as a complete capability in 0.7.9

- A shared, end-to-end life-goal hierarchy connecting all domains.
- A full XP/character/quest/achievement progression system.
- An adaptive planner using energy, constraints, goals and observed patterns together.
- An AI model provider integration or AI backend.
- A conversational AI companion.
- Persistent AI memory and retrieval.
- AI-generated daily/weekly plans and AI weekly reviews.
- AI tutor or AI-assisted lesson generation.
- Voice assistant or speech capture.
- Google Calendar/Outlook integration.
- General cloud sync and in-app multi-user accounts.
- Live database encryption at rest/app lock. Existing encrypted backups do not mean the live IndexedDB database is encrypted.
- Fully automated backup and notification system as a complete cross-platform capability.

### Baseline engineering facts

- `package.json` version is `0.7.9`.
- Dexie schema version is `5`.
- Money is stored as integer paise; investment precision uses documented fixed-point units.
- Business dates use local `YYYY-MM-DD` strings in the configured timezone; audit timestamps use UTC ISO strings.
- Existing migrations are append-only.
- The current deployment is a static client-side app. The Vercel access gate is not application-level multi-user authentication.
- `docs/DEVELOPMENT-PLAN-REVIEW.md` contains older version and baseline assumptions. It must be refreshed against 0.7.9 before being used as implementation authority.

## 18. Final product direction

ASCEND must evolve from a set of useful personal trackers into one coherent system that understands a user's goals, plans realistic work, supports execution, records evidence, reflects on outcomes and adapts over time.

The AI companion is not a decorative feature. It is the intelligence layer that connects existing domains. But it must be built on a dependable data model, permission system, deterministic business logic and a product that remains useful without AI.

**The ultimate test:** A user should be able to open ASCEND, explain what they want their life to look like, and receive a realistic next step—then use the application to execute that step, understand the outcome and improve the next plan.
