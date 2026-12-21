# StudyPilot — JEE 2028 (Class 11) + SBTE Mechanical Semester IV

A mobile-first, installable, offline-capable study planner built as an Android-style app (bottom navigation, phone layout, quick-add FAB). It is deliberately **local-first**: profile, timetable, chapter progress, tests, doubts, assignments, attendance, mood check-ins, alarms and rewards are stored **only in the browser on the current device** — no account, no cloud, no personal-data upload.

## Who this is for

A Class 11 student starting JEE prep from zero in December 2026 while simultaneously finishing a 4th-semester SBTE Bihar Mechanical diploma, using a **recorded PW Arjuna JEE batch that expires 31 May 2027**, with semester exams in **June 2027** and a **JEE 2028 attempt**.

## Included in this build

- **Welcome & registration** — a clear first-time explanation of the daily plan, JEE + semester tracking, and on-device privacy, followed by a short profile setup with optional date customization. Multiple local profiles are supported.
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

- No account, login or analytics. The "registered users" list lives in this browser's IndexedDB on this device only.
- Nothing personal is sent to any server. IndexedDB is the primary local database; browser localStorage is used only as a compatibility fallback if IndexedDB is unavailable. No database binding, API endpoint, server-side student table or remote student database schema exists. Hosting serves static files only.
- Clearing app/browser data, uninstalling the APK, or using another browser/device can remove or separate the data — use **Settings → Download backup** regularly. APK and PWA have separate local databases. The database is not encrypted by the app; protect it with your Android screen lock and do not share an unlocked device.

## Install on Android

Two ways — pick either:

**A) APK (recommended):** download the latest **`StudyPilot.apk`** from the site's Download section or GitHub Releases, open the file on the phone, allow "Install from this source" if asked, and install. It opens straight into the phone layout, portrait, fully offline. Package `com.studypilot.app`, Android 5.0+ (minSdk 21), signed v1+v2+v3 (self-signed key in `tools/signing/` — keep it to install updates over existing installs).

**B) PWA:** open the site in Chrome on Android → Menu (⋮) → **Add to Home screen** / **Install app**. Works offline after the first load.

Note: APK and PWA keep data in separate storage — after switching, use **Settings → Download backup** in the old one and **Import** in the new one.

## Theme

The whole UI is recolored to **baby pink** (`#f9e7ec` backgrounds), **light black** (`#1c1b1f` ink/cards) and **deep red** (`#a11228` primary, `#7c0e1f` dark). Mood/test data-viz colors are kept only where distinct hues aid reading charts.

## Hosting / CI

- **GitHub Pages** — `.github/workflows/pages.yml` deploys the repo root on push to `main`. One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
- **Cloudflare Workers** — `.github/workflows/ci.yml` validates JS/syntax on every push and deploys only if `CF_DEPLOY_ENABLED=true` with `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets. Never put credentials in source or chat.

### Rebuilding the APK (no Android SDK needed)

```bash
python3 tools/build_apk.py     # binary AXML manifest + hand-written DEX + assets -> tools/build/
npm install                    # apk_sign_ts (signer)
node tools/sign_apk.mjs        # v1+v2+v3 sign -> StudyPilot.apk
```

`tools/build_apk.py` generates `tools/signing/{key,cert}.pem` on first run (committed so future builds sign with the same key). Validated with aapt2 (`dump badging`) and androguard (DEX disassembly).

## Known limitations

- Alarms/notifications are **best-effort**: browsers/Android can suspend background apps, so mirror critical alarms in the phone's Clock app.
- `StudyPilot.apk` is self-signed (not Play Store) — sideload it; Android will ask to allow unknown sources. The PWA path remains available for browsers.
- Content is a planner + resource directory, not a video/question-bank host — lectures come from your PW batch and YouTube one-shots.
