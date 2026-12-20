# StudyPilot — JEE 2028 (Class 11) + SBTE Mechanical Semester IV

A mobile-first, installable, offline-capable study planner built as an Android-style app (bottom navigation, phone layout, quick-add FAB). It is deliberately **local-first**: profile, timetable, chapter progress, tests, doubts, assignments, attendance, mood check-ins, alarms and rewards are stored **only in the browser on the current device** — no account, no cloud, no personal-data upload.

## Who this is for

A Class 11 student starting JEE prep from zero in December 2026 while simultaneously finishing a 4th-semester SBTE Bihar Mechanical diploma, using a **recorded PW Arjuna JEE batch that expires 31 May 2027**, with semester exams in **June 2027** and a **JEE 2028 attempt**.

## Included in this build

- **Registration page** — multiple local profiles ("registered users on this device"); each user's data stays in that browser on that phone.
- **Today** — countdown cards (PW batch expiry, Sem IV exam, JEE 2028), daily checklist generated from the timetable, streak, reward points, Pomodoro focus timer + focus logging, quick doubt capture, deadlines, quick mood check-in.
- **Timetable & alarms** — editable weekly timetable (Mon–Sun slots with type: JEE / college / revision / test / doubt), recommended template, multiple study alarms with day selection and ringing (in-app, best-effort) plus guidance to mirror alarms in the system Clock app.
- **JEE roadmap** — 6-month first-pass plan (20 Dec 2026 → 15 May 2027), month-by-month chapter targets, weekly non-negotiable minimums, Day-0/1/7/21 notes-vs-questions-vs-revision rules, and a 45-chapter Class 11 tracker (Physics/Chemistry/Maths) with 5 steps per chapter: PW lecture, notes, DPP/module, PYQ, revision — plus one-click YouTube one-shot searches per chapter.
- **Semester IV tracker** — the five official SBTE subjects (2425401–2425405) with their **actual unit names from the SBTE Bihar 2024–25 curriculum PDF**, unit-wise steps (theory, problems, notes+assignment, revision), term-work checkboxes (assignment / practical record / viva), monthly plan to June exams, and an attendance log.
- **Test lab** — log every mock/PTA with marks and analysis, SVG score trend, and a curated list of **free test sources**: NTA **Exam Prep Karo** (official NTA app launched 4 Dec 2026, replaces Abhyas), NTA mock portal, PW batch tests, Vedantu free mocks, PYQ-as-mock.
- **Doubt notebook** — 60-second capture during study, subject/topic filters, personal solution notes, "ask in Sunday session" flag, resolution tracking.
- **Tasks** — assignments, practical records, viva, CAD/drawing, JEE and test deadlines with priority and due dates.
- **Mood room (mental health)** — daily mood + stress check-in, monthly mood calendar and summary, 4-7-8 breathing exercise, anti-burnout rules.
- **Rewards** — points from real study work, levels, 10 unlockable badges.
- **Analytics** — 7-day focus bars, subject-wise hours, JEE/semester progress, pending-checklist breakdown and a plain-language "what to fix" insight.
- **Resources** — free legal books (NCERT / Exemplar / ePathshala), the PW module + Irodov already inside the batch, YouTube one-shot channels, free tests and doubt-solving sources.
- **Settings** — profile/targets, registered-users list, notification permission, JSON backup/restore, delete local data.
- JSON export/import, offline app-shell caching (service worker), installable PWA (Add to Home screen → installs like an app on Android).

## Study roadmap (baked into the app)

| Window | Focus |
|---|---|
| 20–31 Dec 2026 | Baseline + habit setup |
| Jan–May 2027 | Class 11 first pass (PW batch, DPPs, weekly mocks from Feb) |
| 16 May – 30 Jun 2027 | Consolidation + **Semester IV exams (June)** |
| From Jul 2027 | Class 12 transition, backlog buffer → **JEE 2028** |

The chapter list is a starter checklist matched to the PW Arjuna Class 11 structure — verify against the current NTA information bulletin before treating it as the official 2028 syllabus.

## SBTE curriculum basis

Unit names come from the uploaded official **SBTE Bihar Diploma in Mechanical Engineering curriculum, Semester IV, Session 2024–25**:

1. Engineering Metrology & Instrumentation (2425401)
2. Fluid Mechanics & Hydraulic Machinery (2425402)
3. Applied Thermodynamics & HVAC (2425403)
4. Theory of Machines (2425404)
5. Advanced Manufacturing Engineering & Cost Estimation (2425405)

Confirm the 2026–27 session notice, unit distribution and college exam timetable with SBTE/your college before relying on dates.

## Privacy and data safety

- No account, login or analytics. The "registered users" list lives in this browser's local storage on this device only.
- Nothing personal is sent to any server. The D1 binding in `wrangler.toml` (if Cloudflare deploy is enabled) is for public catalogue metadata only.
- Clearing browser storage, using another browser/device or uninstalling removes the data — use **Settings → Download backup** regularly.

## Install on Android

1. Open the site in Chrome on Android.
2. Menu (⋮) → **Add to Home screen** / **Install app** → StudyPilot installs with its own icon, splash and full-screen layout.
3. It works offline after the first load; data is kept on the phone.

## Hosting / CI

- **GitHub Pages** — `.github/workflows/pages.yml` deploys the repo root on push to `main`. One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
- **Cloudflare Workers** — `.github/workflows/ci.yml` validates JS/syntax on every push and deploys only if `CF_DEPLOY_ENABLED=true` with `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets. Never put credentials in source or chat.

## Known limitations

- Alarms/notifications are **best-effort**: browsers/Android can suspend background apps, so mirror critical alarms in the phone's Clock app.
- This is an installable PWA, not a signed APK (no Play Store signing here). It behaves like a native app: standalone window, bottom nav, offline shell.
- Content is a planner + resource directory, not a video/question-bank host — lectures come from your PW batch and YouTube one-shots.
