# StudyPilot — JEE 2028 + SBTE Semester IV

Offline-first installable PWA. Profile, checklists and progress stay in this browser on this phone. Export a JSON backup regularly; clearing browser storage or uninstalling can erase local data.

Class 11 first-pass target: 20 Dec 2026 to 15 May 2027 (146 days). Consolidation and PYQs: 16 May to 30 June 2027. Class 12 transition: July 2027 after the Semester IV exam window.

SBTE Bihar official 2024-25 Semester IV syllabus seed:
1. Engineering Metrology and Instrumentation (2425401)
2. Fluid Mechanics & Hydraulic Machinery (2425402)
3. Applied Thermodynamics and HVAC (2425403)
4. Theory of Machines (2425404)
5. Advanced Manufacturing Engineering and Cost Estimation (2425405)
Verify against the 2026-27 SBTE notice and college-issued exam schedule.

D1 stores public app/curriculum metadata only. Student names, phone numbers, email addresses, notes and progress are not transmitted. There is intentionally no central user directory. A central list would require sending personal information to a server with explicit consent.

Cloudflare Workers Static Assets deployment uses Wrangler. GitHub Actions validates pushes. To enable deploy, add repository secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, set repository variable CF_DEPLOY_ENABLED=true, then run workflow.
