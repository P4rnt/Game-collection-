# StudyPilot — JEE 2028 + SBTE Mechanical Semester IV

A mobile-first, installable, offline-capable study planner. The app is deliberately local-first: profile, chapter completion, daily checklists, assignments, practical tasks, attendance, doubts, focus logs and settings are stored in the browser on the current device.

## Included in this build

- Local profile with daily JEE and college study-hour targets.
- Daily checklist, Pomodoro focus timer and focus-time logging.\n- Reward points based on completed study blocks, tasks, focus sessions and chapter steps.
- Class 11 starter chapter tracker for Physics, Chemistry and Mathematics. Each chapter has lecture, notes, DPP/module, PYQ and revision steps.
- Semester IV Mechanical subject trackers with syllabus review, unit-wise theory, problem practice, term work, practical record, viva and revision checkpoints.
- Assignment, practical, viva, CAD/drawing, test and doubt-session task manager with priority and due dates.
- Attendance log.
- Doubt notebook with subject, topic, resolution state and personal solution notes.
- Analytics for focus time, task completion, attendance and last-seven-day activity.
- Browser reminder permission and one daily reminder. Notifications are best-effort: browsers/Android may suspend background timers, so this is not a guaranteed alarm-clock replacement.
- JSON export/import, offline app-shell caching and responsive mobile layout.

## Study roadmap

- Class 11 first-pass target: 20 Dec 2026 to 15 May 2027.
- Consolidation, PYQs, tests and backlog repair: 16 May to 30 June 2027.
- Class 12 transition: from July 2027, after the Semester IV exam window.

The chapter list is a starter checklist, not a verified official NTA 2028 syllabus export. Match it with the current NTA information bulletin and your PW batch/module before treating it as exhaustive.

## SBTE curriculum basis

The five Semester IV Mechanical subject names currently seeded in the app are from the 2024–25 SBTE Bihar syllabus basis:
1. Engineering Metrology and Instrumentation (2425401)
2. Fluid Mechanics & Hydraulic Machinery (2425402)
3. Applied Thermodynamics and HVAC (2425403)
4. Theory of Machines (2425404)
5. Advanced Manufacturing Engineering and Cost Estimation (2425405)

The 2026–27 session's official syllabus, unit distribution and college exam timetable still need verification from the latest SBTE/college notices. Do not infer exact unit names or exam dates from this starter tracker.

## Privacy and data safety

- No account or login is required.
- The app does not send student profile or progress to the server.
- D1 is reserved for public catalogue/curriculum metadata only; it does not store personal study records.
- Data is stored in this browser on this device. Clearing browser storage, using a different browser/device or uninstalling may remove it.
- Use **Settings & backup → Download backup** regularly. Restore a JSON backup to migrate devices.

A central user directory or cross-device sync would require explicit opt-in and a server-side privacy design; it is intentionally not enabled.

## Hosting

GitHub Pages workflow: `.github/workflows/pages.yml`. One-time setup is required: open **Repository → Settings → Pages → Build and deployment**, select **GitHub Actions** as the source, and save. The workflow then deploys the repository root after a push to `main`.

Cloudflare Workers Static Assets workflow: `.github/workflows/ci.yml`. Cloudflare deployment remains opt-in and requires repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and repository variable `CF_DEPLOY_ENABLED=true`. Never put credentials in source code or chat.

## Known limitations / next QA

- Browser notifications are not guaranteed when the app is fully closed or Android suspends it. A native Android alarm/reminder service would be required for reliable scheduled alarms.
- This is a PWA, not a signed Android APK.
- Current content is a tracker, not a full lesson/question-bank/video library.
- Real-device testing on multiple Android browsers and complete syllabus validation are still required.
