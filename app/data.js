"use strict";
/* StudyPilot static content: JEE Class 11 syllabus, SBTE Semester IV units,
   6-month plan, timetable template, free resources. All curated from the
   user's PW batch screenshots, the official SBTE Bihar 2024-25 curriculum
   PDF and verified free sources (NTA Exam Prep Karo, launched 4 Dec 2026). */

const JEE_CHAPTERS = {
  Physics: [
    "Units, Dimensions & Error Analysis", "Vectors", "Basic Mathematics",
    "Motion in a Straight Line", "Motion in a Plane", "Laws of Motion & Friction",
    "Work, Energy & Power", "Circular Motion", "Centre of Mass & Collisions",
    "Rotational Motion", "Gravitation", "Properties of Solids",
    "Mechanical Properties of Fluids", "Thermal Properties of Matter",
    "Kinetic Theory of Gases", "Thermodynamics", "Oscillations", "Waves"
  ],
  Chemistry: [
    "Mole Concept", "Atomic Structure", "Periodic Table",
    "Chemical Bonding", "States of Matter", "Chemical Thermodynamics",
    "Chemical & Ionic Equilibrium", "Redox Reactions", "Hydrogen & s-Block",
    "p-Block Elements", "Organic Chemistry Basics (IUPAC, GOC)",
    "Isomerism", "Hydrocarbons", "Environmental Chemistry"
  ],
  Mathematics: [
    "Basic Algebra & Logarithms", "Quadratic Equations", "Sequences & Series",
    "Trigonometry", "Straight Lines", "Circle", "Conic Sections",
    "Permutations & Combinations", "Binomial Theorem",
    "Limits, Continuity & Differentiability", "Applications of Derivatives",
    "Statistics & Probability", "Mathematical Reasoning"
  ]
};

const CHAPTER_STEPS = ["Lecture (PW)", "Notes", "DPP / Module", "PYQ", "Revision-1"];

const JEE_PLAN = [
  { month: "Dec 2026", window: "20–31 Dec", focus: "Baseline + habit setup",
    physics: "Basic Math, Vectors, Units & Errors", chemistry: "Mole Concept, Atomic Structure",
    maths: "Basic Algebra, Quadratic Equations", minHours: 15,
    extra: "Register, timetable fixed, PW batch opened, 1 chapter test/week" },
  { month: "Jan 2027", window: "1–31 Jan", focus: "First-pass begins at full speed",
    physics: "Motion in Straight Line, Motion in Plane, NLM & Friction",
    chemistry: "Periodic Table, Chemical Bonding", maths: "Sequences & Series, Trigonometry",
    minHours: 20, extra: "Daily 1 DPP · 1 full mock (NTA) on last Sunday" },
  { month: "Feb 2027", window: "1–28 Feb", focus: "Mechanics core + bonding",
    physics: "Work Energy Power, Circular Motion, Centre of Mass",
    chemistry: "States of Matter, Chemical Thermodynamics, Ionic Equilibrium",
    maths: "P&C, Binomial Theorem", minHours: 22,
    extra: "Weekly Sunday full mock begins · chapter tests after each chapter" },
  { month: "Mar 2027", window: "1–31 Mar", focus: "Heavyweight chapters",
    physics: "Rotational Motion, Gravitation", chemistry: "Equilibrium mix-up + Redox, s-Block",
    maths: "Straight Lines, Circle", minHours: 22,
    extra: "Error notebook every day · 2 mocks/month" },
  { month: "Apr 2027", window: "1–30 Apr", focus: "Thermal + organic base + conics",
    physics: "Properties of Solids, Fluids, Thermal Properties, KTG",
    chemistry: "p-Block, GOC, Isomerism", maths: "Conic Sections start",
    minHours: 22, extra: "College practical/assignment deadlines first priority" },
  { month: "May 2027", window: "1–15 May", focus: "Finish first pass",
    physics: "Thermodynamics, Oscillations, Waves", chemistry: "Hydrocarbons, Environmental",
    maths: "Conics finish, Limits & Derivatives, Stats & Probability",
    minHours: 20, extra: "15 May: Class 11 first pass COMPLETE target" },
  { month: "May–Jun 2027", window: "16 May – 30 Jun", focus: "Consolidation + Semester IV exams",
    physics: "Revision round-1 + PYQ", chemistry: "Revision round-1 + PYQ",
    maths: "Revision round-1 + PYQ", minHours: 12,
    extra: "June = Semester IV theory exams — college first, JEE on maintenance mode" },
  { month: "Jul 2027 onward", window: "from 1 Jul", focus: "Class 12 transition",
    physics: "Class 12 chapters + Class 11 backlog buffer", chemistry: "Class 12 + backlog",
    maths: "Class 12 + backlog", minHours: 24,
    extra: "Target: JEE Main 2028 (tentative Jan 2028) with full Class 11+12 revision" }
];

const WEEKLY_MINIMUMS = [
  "12–15 PW lectures (≈2/day, recorded batch — pause & take notes yourself)",
  "1 DPP / module sheet every single day (25–30 questions)",
  "1 chapter test within 7 days of finishing a chapter",
  "1 full-length mock every Sunday from February (NTA Exam Prep Karo — free)",
  "20-minute spaced revision daily (old notes only, no new material)",
  "3–4 hours of Semester IV work on weekdays + lab records weekly",
  "1 doubt notebook review every Sunday — ask pending doubts in doubt session"
];

const STUDY_SYSTEM = [
  { day: "Day 0 (lecture day)", rule: "Watch PW lecture → make notes the SAME day (max 30 min). No notes = no chapter." },
  { day: "Day 1", rule: "Solve 20–30 questions from PW module/DPP. Mark every wrong question in the error notebook." },
  { day: "Day 7", rule: "Revision-1: 15 min only your notes + 10 PYQ of that chapter. No re-watching lectures." },
  { day: "Day 21", rule: "Chapter test (NTA chapter-wise or PW module test). Score <60% → re-do error notebook before moving on." },
  { day: "Notes rule", rule: "Short formula sheet + 3 solved examples per chapter. Never make notes from videos twice." },
  { day: "Question rule", rule: "Theory chapter → questions next day. Maths → solve daily like brushing. PYQ only after full chapter." }
];

/* SBTE Bihar Semester IV Mechanical — official 2024-25 curriculum PDF */
const COLLEGE_SUBJECTS = [
  { code: "2425401", title: "Engineering Metrology & Instrumentation",
    units: ["Linear & Angular Measurements", "Limits, Fits & Tolerance",
      "Screw Thread & Gear Measurements", "Displacement, Speed & Temperature",
      "Transducers, Strain Gauges, Pressure & Flow"] },
  { code: "2425402", title: "Fluid Mechanics & Hydraulic Machinery",
    units: ["Properties of Fluid & Fluid Pressure", "Fluid Flow", "Flow through Pipes",
      "Hydraulic Turbines", "Pumps"] },
  { code: "2425403", title: "Applied Thermodynamics & HVAC",
    units: ["Thermal Systems", "Power Generation", "Refrigeration Systems",
      "Air Conditioning & Ventilation", "Heat Transfer"] },
  { code: "2425404", title: "Theory of Machines",
    units: ["Planar Mechanisms", "Power Transmission Elements", "Flywheel & Governors",
      "Brakes & Clutches", "Balancing of Rotating Masses"] },
  { code: "2425405", title: "Advanced Manufacturing & Cost Estimation",
    units: ["Advanced Casting, Welding & Forming", "Non-Traditional Machining",
      "Plastic Processing & Powder Metallurgy", "CNC Machining",
      "Special Purpose Machines & Cost Estimation"] }
];
const COLLEGE_UNIT_STEPS = ["Theory", "Problems / Numericals", "Notes + Assignment", "Revision"];

const COLLEGE_PLAN = [
  { month: "Jan 2027", work: "Metrology U1–U2 · FM U1 · continue lab records" },
  { month: "Feb 2027", work: "Metrology U3–U5 · FM U2–U3 · AT U1" },
  { month: "Mar 2027", work: "FM U4–U5 · AT U2–U3 · TOM U1–U2" },
  { month: "Apr 2027", work: "AT U4–U5 · TOM U3–U5 · AME U1–U2 · practical exams" },
  { month: "May 2027", work: "AME U3–U5 · term work finish · revision of all 5 subjects" },
  { month: "Jun 2027", work: "Semester IV theory exams — nothing new, revision only" }
];

/* Mon=0 … Sun=6. Editable in the Timetable view. */
const TIMETABLE_TEMPLATE = [
  { day: 1, start: "06:00", end: "08:00", title: "JEE — PW lecture + notes", type: "jee" },
  { day: 1, start: "16:00", end: "18:00", title: "College assignment / practical", type: "college" },
  { day: 1, start: "19:30", end: "21:30", title: "JEE — DPP + Maths practice", type: "jee" },
  { day: 1, start: "21:30", end: "22:00", title: "20-min revision + doubt write-up", type: "revision" },
  { day: 2, start: "06:00", end: "08:00", title: "JEE — PW lecture + notes", type: "jee" },
  { day: 2, start: "16:00", end: "18:00", title: "College assignment / practical", type: "college" },
  { day: 2, start: "19:30", end: "21:30", title: "JEE — DPP + Physics practice", type: "jee" },
  { day: 2, start: "21:30", end: "22:00", title: "20-min revision + doubt write-up", type: "revision" },
  { day: 3, start: "06:00", end: "08:00", title: "JEE — PW lecture + notes", type: "jee" },
  { day: 3, start: "16:00", end: "18:00", title: "College assignment / practical", type: "college" },
  { day: 3, start: "19:30", end: "21:30", title: "JEE — DPP + Chemistry practice", type: "jee" },
  { day: 3, start: "21:30", end: "22:00", title: "20-min revision + doubt write-up", type: "revision" },
  { day: 4, start: "06:00", end: "08:00", title: "JEE — PW lecture + notes", type: "jee" },
  { day: 4, start: "16:00", end: "18:00", title: "College assignment / practical", type: "college" },
  { day: 4, start: "19:30", end: "21:30", title: "JEE — backlog + error notebook", type: "jee" },
  { day: 4, start: "21:30", end: "22:00", title: "20-min revision + doubt write-up", type: "revision" },
  { day: 5, start: "06:00", end: "08:00", title: "JEE — PW lecture + notes", type: "jee" },
  { day: 5, start: "16:00", end: "18:00", title: "Weekly assignment submission", type: "college" },
  { day: 5, start: "19:30", end: "21:30", title: "JEE — week's weak topics", type: "jee" },
  { day: 5, start: "21:30", end: "22:00", title: "Week review + next week plan", type: "revision" },
  { day: 6, start: "07:00", end: "09:00", title: "JEE — lecture backlog", type: "jee" },
  { day: 6, start: "09:00", end: "14:00", title: "College classes / lab", type: "college" },
  { day: 6, start: "15:00", end: "18:00", title: "JEE — full chapter practice", type: "jee" },
  { day: 0, start: "09:00", end: "12:00", title: "FULL MOCK TEST (NTA app) — from Feb", type: "test" },
  { day: 0, start: "13:00", end: "14:30", title: "Mock analysis + error notebook", type: "revision" },
  { day: 0, start: "15:00", end: "18:00", title: "Backlog clearing (JEE)", type: "jee" },
  { day: 0, start: "19:00", end: "20:00", title: "Doubt session — ask all pending doubts", type: "doubt" },
  { day: 0, start: "20:00", end: "21:00", title: "College notes + next week plan", type: "college" }
];

const TEST_SOURCES = [
  { name: "NTA Exam Prep Karo", cost: "Free", note: "Official NTA app (launched 4 Dec 2026, replaces Abhyas). Full-length, subject & chapter tests in the real exam interface, offline downloads, detailed analysis.", url: "https://examprepkaro.nta.gov.in" },
  { name: "NTA Mock Test portal", cost: "Free", note: "Official NTA practice papers on the exam-hall screen, no payment.", url: "https://www.nta.ac.in" },
  { name: "PW app tests", cost: "Free with your batch", note: "Arjuna batch DPPs, module tests and batch-level tests inside the Physics Wallah app." },
  { name: "Vedantu free mocks", cost: "Free (login)", note: "5 full-length mocks + subject/chapter mock pages with solutions." },
  { name: "PYQ as mock", cost: "Free", note: "Old NTA papers timed in Exam Prep Karo — best difficulty signal after Feb." },
  { name: "College PTA / internal tests", cost: "Free", note: "Progressive Theory Assessments in college — log them here with marks." }
];

const FREE_BOOKS = [
  { title: "NCERT Textbooks (Class 11)", use: "Chemistry base + Maths theory — legally free", url: "https://ncert.nic.in/textbook.php" },
  { title: "NCERT Exemplar Problems", use: "Extra solved problems, free PDFs", url: "https://ncert.nic.in/exemplarproblems.php" },
  { title: "ePathshala (NCERT)", use: "Official app/website for NCERT eBooks in Hindi & English", url: "https://epathshala.nic.in" },
  { title: "PW Arjuna module + DPPs (your batch)", use: "Your main practice book — complete it before batch expiry 31 May 2027" },
  { title: "I.E. Irodov (inside your PW batch)", use: "Physics problem set — do selected problems after Mechanics" },
  { title: "PYQ chapter-wise", use: "Free inside NTA Exam Prep Karo (AIEEE 2002 → now) with solutions" }
];

const YOUTUBE_CHANNELS = [
  { name: "Physics Wallah / PW Foundation", use: "Your batch lectures + one-shots for every Class 11 chapter" },
  { name: "Unacademy JEE", use: "One-shots, marathon sessions, trick videos" },
  { name: "Mohit Tyagi", use: "Maths — deep one-shots and complete free courses" },
  { name: "Physics Galaxy (Ashish Arora)", use: "Physics concepts + advanced problem discussions" },
  { name: "NCERT-based chemistry one-shots", use: "Search 'chapter name + one shot + English/Hindi' inside PW or Unacademy channels" }
];

const DOUBT_SOURCES = [
  { name: "PW in-app doubt engine", use: "Photo doubt inside the Physics Wallah app — fastest for batch modules" },
  { name: "Official batch doubt sessions", use: "Arjuna recorded batch doubt classes — check the batch 'Doubt' tab" },
  { name: "This app's Doubt Notebook", use: "Write the doubt within 60 seconds of getting it; clear it in Sunday doubt session" },
  { name: "Teacher / college faculty", use: "For Semester IV practical and assignment doubts" }
];

const MOODS = [
  { value: 1, face: "😞", label: "Bad", color: "#60a5fa" },
  { value: 2, face: "😕", label: "Low", color: "#fb923c" },
  { value: 3, face: "😐", label: "Okay", color: "#facc15" },
  { value: 4, face: "🙂", label: "Good", color: "#f472b6" },
  { value: 5, face: "😄", label: "Great", color: "#34d399" }
];

const BREATH_STEPS = [
  { label: "Inhale", seconds: 4 },
  { label: "Hold", seconds: 7 },
  { label: "Exhale", seconds: 8 }
];

const BADGES = [
  { id: "first", name: "First Step", desc: "Complete your registration", test: s => s.points >= 0 && !!s.profile },
  { id: "streak7", name: "7-Day Streak", desc: "7 days of completed checklists", test: s => s.streak >= 7 },
  { id: "streak30", name: "30-Day Machine", desc: "30-day streak", test: s => s.streak >= 30 },
  { id: "chap10", name: "Ten Chapters", desc: "10 JEE chapters fully done", test: s => s.chaptersDone >= 10 },
  { id: "chap40", name: "Class 11 Finisher", desc: "40+ JEE chapters fully done", test: s => s.chaptersDone >= 40 },
  { id: "test5", name: "Test Warrior", desc: "5 tests logged with scores", test: s => s.testsDone >= 5 },
  { id: "focus100", name: "Century Hours", desc: "100+ hours of logged focus", test: s => s.focusHours >= 100 },
  { id: "doubt20", name: "Doubt Slayer", desc: "20 doubts resolved", test: s => s.doubtsCleared >= 20 },
  { id: "assign10", name: "Submission Pro", desc: "10 assignments/tasks completed", test: s => s.tasksDone >= 10 },
  { id: "attend90", name: "Regular", desc: "90%+ college attendance", test: s => s.attendancePct >= 90 }
];

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
