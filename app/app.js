"use strict";
(async function bootStudyPilot(){
await window.StudyPilotStorage.ready;
/* StudyPilot v3 — local-first study planner (JEE 2028 Class 11 + SBTE Sem IV) */

const USERS_KEY = "studypilot-users";
const ACTIVE_KEY = "studypilot-active";
const dataKey = id => "studypilot-data-" + id;
const LEGACY_KEY = "studypilot-v2";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const localDate = (d = new Date()) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const dayDiff = (a, b) => Math.round((new Date(a + "T00:00:00") - new Date(b + "T00:00:00")) / 86400000);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/* ---------------- storage ---------------- */
function blankDb(profile) {
  return {
    version: 3, profile, steps: {}, unitSteps: {}, subjectTasks: {},
    daily: {}, timetable: TIMETABLE_TEMPLATE.map(s => ({ ...s, id: uid() })),
    tasks: [], tests: [], doubts: [], attendance: [], focus: [],
    mood: {}, alarms: [
      { id: uid(), time: "05:50", label: "Wake up → JEE morning block", days: [0, 1, 2, 3, 4, 5, 6], enabled: true },
      { id: uid(), time: "21:30", label: "20-min revision + doubt write-up", days: [1, 2, 3, 4, 5], enabled: true }
    ], createdAt: new Date().toISOString()
  };
}
function loadUsers() {
  try { const u = JSON.parse(StudyPilotStorage.getItem(USERS_KEY)); return Array.isArray(u) ? u : []; } catch { return []; }
}
function saveUsers(u) { StudyPilotStorage.setItem(USERS_KEY, JSON.stringify(u)); }
function loadDb(id) {
  try {
    const x = JSON.parse(StudyPilotStorage.getItem(dataKey(id)));
    if (!x || typeof x !== "object") return null;
    const base = blankDb(x.profile || null);
    return { ...base, ...x, profile: x.profile || null };
  } catch { return null; }
}
function saveDb() {
  if (!db || !activeId) return;
  try { StudyPilotStorage.setItem(dataKey(activeId), JSON.stringify(db)); }
  catch (e) { toast("Storage full — export a backup from Settings."); console.error(e); }
}

let users = loadUsers();
let activeId = StudyPilotStorage.getItem(ACTIVE_KEY) || null;
let db = activeId ? loadDb(activeId) : null;
if (activeId && !db) { activeId = null; StudyPilotStorage.removeItem(ACTIVE_KEY); }

/* migrate legacy v2 data once */
function migrateLegacy() {
  if (users.length || activeId) return;
  let old = null;
  try { old = JSON.parse(StudyPilotStorage.getItem(LEGACY_KEY)); } catch { /* ignore */ }
  if (!old || !old.profile) return;
  const id = uid();
  const p = blankDb({
    name: old.profile.name || "Student", college: "",
    jeeHours: old.profile.jeeHours || 4, collegeHours: old.profile.collegeHours || 2,
    startDate: old.profile.startDate || localDate(),
    pwExpiry: "2027-05-31", semExam: "2027-06-01", jeeExam: "2028-01-20"
  });
  p.steps = old.chapterSteps || {};
  p.daily = old.daily || {}; p.tasks = old.tasks || []; p.doubts = old.doubts || [];
  p.attendance = old.attendance || []; p.focus = old.focus || [];
  if (old.reminder) p.alarms.push({ id: uid(), time: old.reminder.time, label: old.reminder.message || "Study reminder", days: [0, 1, 2, 3, 4, 5, 6], enabled: true });
  StudyPilotStorage.setItem(dataKey(id), JSON.stringify(p));
  saveUsers([{ id, name: p.profile.name, createdAt: new Date().toISOString() }]);
  activeId = id; StudyPilotStorage.setItem(ACTIVE_KEY, id); db = p;
}
migrateLegacy();

/* ---------------- helpers ---------------- */
let toastTimer = null;
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, .28, .56].forEach(o => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = 880;
      g.gain.setValueAtTime(.001, ctx.currentTime + o);
      g.gain.exponentialRampToValueAtTime(.35, ctx.currentTime + o + .02);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + o + .22);
      osc.connect(g).connect(ctx.destination);
      osc.start(ctx.currentTime + o); osc.stop(ctx.currentTime + o + .25);
    });
  } catch { /* audio unavailable */ }
}
function notify(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification(title, { body, icon: "./icon-192.png" }); } catch { /* ignore */ }
  }
}
function dueText(date) {
  if (!date) return "No deadline";
  const d = dayDiff(date, localDate());
  if (d === 0) return "Due today";
  if (d < 0) return Math.abs(d) + "d overdue";
  return d + "d left";
}
const VIEW_TITLES = {
  register: "StudyPilot", today: "Today", jee: "JEE roadmap", college: "Semester IV",
  more: "Topics", timetable: "Timetable & alarms", tests: "Test lab", doubts: "Doubt notebook",
  tasks: "Tasks", mood: "Mood room", rewards: "Rewards", analytics: "Analytics",
  resources: "Resources", settings: "Settings"
};
const PARENT_VIEW = {
  timetable: "more", tests: "more", doubts: "more", tasks: "more",
  mood: "more", rewards: "more", analytics: "more", resources: "more", settings: "more"
};
let activeView = "today";
let setupStarted = false;

function go(view) {
  activeView = view;
  renderAll();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------------- stats ---------------- */
function ensureDay() {
  const key = localDate();
  if (!db.daily[key]) {
    const dow = new Date().getDay();
    const slots = db.timetable.filter(s => s.day === dow).sort((a, b) => a.start.localeCompare(b.start));
    db.daily[key] = (slots.length ? slots : [{ title: "Self-study block (add timetable slots)", start: "", type: "jee" }])
      .map((s, i) => ({ id: "s" + i, title: s.title, start: s.start, type: s.type, done: false }));
    saveDb();
  }
}
function chapterDone(key) {
  const st = db.steps[key]; return Array.isArray(st) && st.length === 5 && st.every(Boolean);
}
function chaptersDone() {
  let n = 0;
  for (const [sub, chs] of Object.entries(JEE_CHAPTERS)) chs.forEach((_, i) => { if (chapterDone(sub + "-" + i)) n++; });
  return n;
}
function totalChapters() { return Object.values(JEE_CHAPTERS).reduce((a, b) => a + b.length, 0); }
function unitDone(si, ui) {
  const st = db.unitSteps[si + "-" + ui]; return Array.isArray(st) && st.length === 4 && st.every(Boolean);
}
function semProgress() {
  let done = 0, total = 0;
  COLLEGE_SUBJECTS.forEach((s, si) => s.units.forEach((_, ui) => { total++; if (unitDone(si, ui)) done++; }));
  return total ? Math.round(done / total * 100) : 0;
}
function jeeProgress() { const t = totalChapters(); return t ? Math.round(chaptersDone() / t * 100) : 0; }
function streakDays() {
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 400; i++) {
    const key = localDate(d);
    const rec = db.daily[key];
    const good = rec && rec.length > 0 && rec.filter(x => x.done).length / rec.length >= 0.6;
    if (good) streak++;
    else if (i === 0) { d.setDate(d.getDate() - 1); continue; } // today not done yet — don't break
    else break;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
function attendancePct() {
  const p = db.attendance.filter(x => x.status === "present").length;
  const a = db.attendance.filter(x => x.status === "absent").length;
  return p + a ? Math.round(p / (p + a) * 100) : 0;
}
function points() {
  const daily = Object.values(db.daily).flat().filter(x => x.done).length;
  const taskDone = db.tasks.filter(x => x.done).length;
  const focusUnits = Math.floor(db.focus.reduce((a, x) => a + x.minutes, 0) / 25);
  let steps = 0;
  Object.values(db.steps).forEach(a => Array.isArray(a) && a.forEach(v => { if (v) steps++; }));
  Object.values(db.unitSteps).forEach(a => Array.isArray(a) && a.forEach(v => { if (v) steps++; }));
  return daily * 5 + taskDone * 10 + focusUnits * 5 + steps * 2 + db.tests.length * 15;
}
function stats() {
  return {
    profile: db.profile, points: points(), streak: streakDays(),
    chaptersDone: chaptersDone(), testsDone: db.tests.length,
    focusHours: Math.round(db.focus.reduce((a, x) => a + x.minutes, 0) / 60),
    doubtsCleared: db.doubts.filter(d => d.resolved).length,
    tasksDone: db.tasks.filter(t => t.done).length,
    attendancePct: attendancePct()
  };
}

/* ---------------- registration ---------------- */
function renderRegister() {
  const hasUsers = users.length > 0;
  $("#welcomeTitle").textContent = hasUsers ? "Welcome back." : "One clear plan for JEE + college.";
  $("#welcomeIntro").textContent = hasUsers
    ? "Choose your study profile to pick up where you left off, or create a new plan."
    : "Know what to study today, keep deadlines in sight, and build progress one small block at a time.";
  $("#welcomeBenefits").hidden = hasUsers;
  $("#startSetup").textContent = hasUsers ? "Create another profile →" : "Make my study plan →";
  $("#registerFormWrap").hidden = hasUsers || !setupStarted;
  $("#userPickerWrap").hidden = !hasUsers;
  if (!$("#regStartDate").value) $("#regStartDate").value = localDate();
  if (!hasUsers) return;
  $("#userList").innerHTML = users.map(u => {
    const d = loadDb(u.id);
    const pts = d ? (() => { const s = db; db = d; const p = points(); db = s; return p; })() : 0;
    return `<button class="user-card" data-user="${esc(u.id)}">
      <span class="u-ava">${esc((u.name || "S").slice(0, 1).toUpperCase())}</span>
      <span><b>${esc(u.name)}</b><small>${pts} pts · started ${esc((u.createdAt || "").slice(0, 10))}</small></span>
    </button>`;
  }).join("");
  $$("#userList [data-user]").forEach(b => b.onclick = () => switchUser(b.dataset.user));
}
function switchUser(id) {
  activeId = id; StudyPilotStorage.setItem(ACTIVE_KEY, id);
  db = loadDb(id);
  if (!db) { db = blankDb({ name: (users.find(u => u.id === id) || {}).name || "Student", college: "", jeeHours: 4, collegeHours: 2, startDate: localDate(), pwExpiry: "2027-05-31", semExam: "2027-06-01", jeeExam: "2028-01-20" }); saveDb(); }
  ensureDay(); go("today"); toast("Welcome, " + db.profile.name + "!");
}
function registerNew(form) {
  const f = new FormData(form);
  const name = String(f.get("name") || "").trim();
  if (!name) return;
  const profile = {
    name, college: String(f.get("college") || "").trim(),
    jeeHours: +f.get("jeeHours") || 4, collegeHours: +f.get("collegeHours") || 2,
    startDate: String(f.get("startDate") || localDate()),
    pwExpiry: String(f.get("pwExpiry") || "2027-05-31"),
    semExam: String(f.get("semExam") || "2027-06-01"),
    jeeExam: String(f.get("jeeExam") || "2028-01-20")
  };
  const id = uid();
  users.push({ id, name, createdAt: new Date().toISOString() });
  saveUsers(users);
  db = blankDb(profile);
  saveDb();
  activeId = id; StudyPilotStorage.setItem(ACTIVE_KEY, id);
  go("today"); toast("Registration complete — all data stays on this phone.");
}

/* ---------------- navigation ---------------- */
function navTo(view) { go(view); }
function renderNav() {
  const parent = PARENT_VIEW[activeView] || activeView;
  $$(".nav-item[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === parent));
}

/* ---------------- Today ---------------- */
function renderToday() {
  ensureDay();
  const now = new Date();
  $("#todayDate").textContent = now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("#greeting").textContent = db.profile.name ? `Namaste, ${db.profile.name}!` : "Let's make today count.";
  const p = db.profile;
  const setCount = (el, dateStr, label) => {
    const d = dayDiff(dateStr, localDate());
    const card = $(el);
    card.querySelector("b").textContent = d < 0 ? "✓" : d + "d";
    card.classList.toggle("urgent", d >= 0 && d <= 14);
    card.classList.toggle("warn", d > 14 && d <= 45);
    card.querySelector("span").textContent = d < 0 ? label + " done" : label;
  };
  setCount("#cdPw", p.pwExpiry, "PW batch left");
  setCount("#cdSem", p.semExam, "Sem IV exam");
  setCount("#cdJee", p.jeeExam, "JEE Main 2028");

  const day = db.daily[localDate()];
  const done = day.filter(x => x.done).length;
  const pct = day.length ? Math.round(done / day.length * 100) : 0;
  $("#dailyPercent").textContent = pct + "%";
  $("#dailyRing").style.setProperty("--p", pct);
  $("#statChapters").textContent = chaptersDone() + "/" + totalChapters();
  $("#statPoints").textContent = points();
  $("#statStreak").textContent = "streak " + streakDays() + " days";
  const mins = db.focus.filter(x => x.date === localDate()).reduce((a, x) => a + x.minutes, 0);
  $("#statMinutes").textContent = mins >= 60 ? (mins / 60).toFixed(1) + "h" : mins + "m";
  $("#statPending").textContent = db.tasks.filter(t => !t.done).length;
  $("#statDoubts").textContent = db.doubts.filter(d => !d.resolved).length;

  $("#dailyTasks").innerHTML = day.map((x, i) => `
    <div class="task-row ${x.done ? "completed" : ""}">
      ${x.start ? `<span class="slot-time">${esc(x.start)}</span>` : ""}
      <input type="checkbox" data-daily="${i}" ${x.done ? "checked" : ""} aria-label="Mark done">
      <div class="task-main"><b>${esc(x.title)}</b><small>${esc(cap(x.type || "block"))} block</small></div>
    </div>`).join("") || `<div class="empty-state">No slots for today — add some in the timetable.</div>`;
  $$("#dailyTasks [data-daily]").forEach(el => el.onchange = () => {
    day[+el.dataset.daily].done = el.checked; saveDb(); renderAll();
    if (el.checked && day.every(x => x.done)) { toast("🎉 Day complete! +points earned."); }
  });

  const upcoming = [
    ...db.tasks.filter(t => !t.done && t.due).map(t => ({ title: t.title, due: t.due, badge: t.category, cls: "badge" })),
    ...db.tests.filter(t => !t.logged).map(t => ({ title: t.name, due: t.date, badge: "Test", cls: "badge test" }))
  ].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  $("#upcomingList").innerHTML = upcoming.length ? upcoming.map(u => `
    <div class="task-row"><div class="task-main"><b>${esc(u.title)}</b>
      <small>${esc(dueText(u.due))} · ${esc(u.due)}</small></div>
      <span class="badge ${u.cls === "badge test" ? "test" : ""}">${esc(u.badge)}</span></div>`).join("")
    : `<div class="empty-state">No deadlines — nice.</div>`;

  $("#moodQuick").innerHTML = MOODS.map(m => `
    <button data-mood="${m.value}" class="${(db.mood[localDate()] || {}).mood === m.value ? "on" : ""}">
      <span class="face">${m.face}</span>${m.label}</button>`).join("");
  $$("#moodQuick [data-mood]").forEach(b => b.onclick = () => {
    const v = +b.dataset.mood;
    db.mood[localDate()] = { ...(db.mood[localDate()] || {}), mood: v, date: localDate() };
    saveDb(); renderAll(); toast("Mood saved: " + MOODS.find(m => m.value === v).label);
  });
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------- JEE ---------------- */
function renderJee() {
  $("#milestones").innerHTML = JEE_PLAN.slice(0, 6).map(p => `
    <article class="milestone"><small>${esc(p.window.toUpperCase())}</small>
      <b>${esc(p.month)} — ${esc(p.focus)}</b><span class="muted">${esc(p.extra)}</span></article>`).join("");
  $("#weeklyMinimums").innerHTML = WEEKLY_MINIMUMS.map((r, i) =>
    `<div class="rule"><b>Min ${i + 1}</b><span>${esc(r)}</span></div>`).join("");
  $("#studySystem").innerHTML = STUDY_SYSTEM.map(r =>
    `<div class="rule"><b>${esc(r.day)}</b><span>${esc(r.rule)}</span></div>`).join("");
  $("#planTable").innerHTML = JEE_PLAN.map(p => `
    <div class="plan-row"><div class="pr-head"><b>${esc(p.month)}</b>
      <span class="hours">≥ ${p.minHours} h/week</span></div>
      <ul>
        <li><b>Physics:</b> ${esc(p.physics)}</li>
        <li><b>Chemistry:</b> ${esc(p.chemistry)}</li>
        <li><b>Maths:</b> ${esc(p.maths)}</li>
        <li>${esc(p.extra)}</li>
      </ul></div>`).join("");

  let html = "";
  for (const [subject, chs] of Object.entries(JEE_CHAPTERS)) {
    const doneN = chs.filter((_, i) => chapterDone(subject + "-" + i)).length;
    html += `<section class="panel subject-group">
      <div class="panel-head"><div><p class="eyebrow">${esc(subject.toUpperCase())}</p>
        <h3>${esc(subject)}</h3></div><span class="badge">${doneN}/${chs.length}</span></div>
      <div class="bar-track" style="margin-bottom:6px"><div class="bar-fill" style="width:${Math.round(doneN / chs.length * 100)}%"></div></div>`;
    chs.forEach((ch, i) => {
      const key = subject + "-" + i;
      const steps = db.steps[key] || [false, false, false, false, false];
      const full = steps.every(Boolean);
      const yt = "https://www.youtube.com/results?search_query=" + encodeURIComponent(ch + " one shot class 11 jee");
      html += `<div class="chapter-row">
        <div class="ch-name"><b>${i + 1}. ${esc(ch)}</b>
          ${full ? '<span class="badge done">✓ done</span>' : ""}</div>
        <div class="ch-links">
          <a href="${yt}" target="_blank" rel="noopener">▶ one-shot</a>
          <button data-chapter="${esc(key)}" data-all="1">${steps.some(Boolean) ? "Complete all" : "Mark lecture done"}</button>
        </div>
        <div class="steps">${CHAPTER_STEPS.map((label, j) => `
          <label class="step-check">${esc(label)}
            <input type="checkbox" data-chapter="${esc(key)}" data-step="${j}" ${steps[j] ? "checked" : ""}>
          </label>`).join("")}</div>
      </div>`;
    });
    html += `</section>`;
  }
  $("#chapterTracker").innerHTML = html;
  $$("#chapterTracker [data-chapter][data-step]").forEach(el => el.onchange = () => {
    const k = el.dataset.chapter;
    db.steps[k] = db.steps[k] || [false, false, false, false, false];
    db.steps[k][+el.dataset.step] = el.checked;
    saveDb(); renderAll();
  });
  $$("#chapterTracker [data-all]").forEach(el => el.onclick = () => {
    const k = el.dataset.chapter;
    db.steps[k] = [true, true, true, true, true];
    saveDb(); renderAll(); toast("Chapter marked complete — nice.");
  });
}

/* ---------------- College ---------------- */
function renderCollege() {
  $("#collegePlan").innerHTML = COLLEGE_PLAN.map(p => `
    <div class="plan-row"><div class="pr-head"><b>${esc(p.month)}</b></div>
      <ul><li>${esc(p.work)}</li></ul></div>`).join("");

  let html = "";
  COLLEGE_SUBJECTS.forEach((s, si) => {
    const doneU = s.units.filter((_, ui) => unitDone(si, ui)).length;
    const extra = db.subjectTasks[si] || [false, false, false];
    html += `<article class="subject-card">
      <span class="code">COURSE ${esc(s.code)}</span>
      <h3>${esc(s.title)}</h3>
      <div class="muted" style="margin:6px 0 8px">${doneU}/${s.units.length} units complete</div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round(doneU / s.units.length * 100)}%"></div></div>`;
    s.units.forEach((u, ui) => {
      const steps = db.unitSteps[si + "-" + ui] || [false, false, false, false];
      html += `<div class="unit-row">
        <div class="u-head"><span>U${ui + 1}. ${esc(u)}</span>
          <span class="badge ${steps.every(Boolean) ? "done" : ""}">${steps.filter(Boolean).length}/4</span></div>
        <div class="steps" style="margin-top:8px">${COLLEGE_UNIT_STEPS.map((label, j) => `
          <label class="step-check">${esc(label)}
            <input type="checkbox" data-unit="${si}-${ui}" data-ustep="${j}" ${steps[j] ? "checked" : ""}>
          </label>`).join("")}</div>
      </div>`;
    });
    html += `<div class="unit-row"><div class="u-head"><span>Term work</span></div>
      <div class="steps" style="margin-top:8px">${["Assignment", "Practical record", "Viva prep"].map((label, j) => `
        <label class="step-check">${esc(label)}
          <input type="checkbox" data-extra="${si}" data-estep="${j}" ${extra[j] ? "checked" : ""}>
        </label>`).join("")}</div></div>`;
    html += `</article>`;
  });
  $("#subjectTracker").innerHTML = html;
  $$("#subjectTracker [data-unit]").forEach(el => el.onchange = () => {
    const k = el.dataset.unit;
    db.unitSteps[k] = db.unitSteps[k] || [false, false, false, false];
    db.unitSteps[k][+el.dataset.ustep] = el.checked;
    saveDb(); renderAll();
  });
  $$("#subjectTracker [data-extra]").forEach(el => el.onchange = () => {
    const k = el.dataset.extra;
    db.subjectTasks[k] = db.subjectTasks[k] || [false, false, false];
    db.subjectTasks[k][+el.dataset.estep] = el.checked;
    saveDb(); renderAll();
  });

  const p = db.attendance.filter(x => x.status === "present").length;
  const a = db.attendance.filter(x => x.status === "absent").length;
  const l = db.attendance.filter(x => x.status === "leave").length;
  const pct = p + a ? Math.round(p / (p + a) * 100) : null;
  $("#attendanceSummary").innerHTML =
    `<p class="muted"><span class="dot present"></span>Present ${p} · <span class="dot absent"></span>Absent ${a} · <span class="dot leave"></span>Leave ${l} · ${pct !== null ? "Attendance " + pct + "%" : "—"}</p>` +
    db.attendance.slice().sort((x, y) => y.date.localeCompare(x.date)).slice(0, 10).map(x =>
      `<div class="attendance-line"><span><span class="dot ${esc(x.status)}"></span>${esc(x.date)}</span>
        <span>${esc(x.status)}${x.note ? " · " + esc(x.note) : ""}</span></div>`).join("");
}

/* ---------------- More tiles ---------------- */
const TILES = [
  { view: "timetable", ico: "📅", name: "Timetable", sub: "Weekly plan + alarms", bg: "#fdeff3" },
  { view: "tests", ico: "🧪", name: "Tests", sub: "Free sources + scores", bg: "#f8d7df" },
  { view: "doubts", ico: "❓", name: "Doubts", sub: "Capture & clear", bg: "#f3d9e1" },
  { view: "tasks", ico: "✅", name: "Tasks", sub: "Assignments & lab", bg: "#fbe7ec" },
  { view: "mood", ico: "🌈", name: "Mood room", sub: "Mental health", bg: "#f9e7ec" },
  { view: "rewards", ico: "🏆", name: "Rewards", sub: "Points & badges", bg: "#f6e0e8" },
  { view: "analytics", ico: "📊", name: "Analytics", sub: "Graphs & gaps", bg: "#fdeff3" },
  { view: "resources", ico: "📚", name: "Resources", sub: "Free books & videos", bg: "#f8d7df" },
  { view: "settings", ico: "⚙️", name: "Settings", sub: "Backup & profile", bg: "#f1e6ea" }
];
function renderMore() {
  $("#moreTiles").innerHTML = TILES.map(t => `
    <button class="tile" data-go="${t.view}">
      <span class="tile-art" style="background:${t.bg}">${t.ico}</span>
      <span class="tile-name">${t.name}</span>
    </button>`).join("") + `
    <button class="tile wide" data-go="analytics" style="background:linear-gradient(120deg,#1c1b1f,#33262b);border:none">
      <span class="tile-art" style="background:#a11228">📈</span>
      <span class="tile-name" style="color:#fff">Today's progress report
        <small style="color:#f8c8d4">JEE ${jeeProgress()}% · Sem IV ${semProgress()}% · streak ${streakDays()} 🔥</small></span>
    </button>`;
}

/* ---------------- Timetable & alarms ---------------- */
function renderTimetable() {
  const order = [1, 2, 3, 4, 5, 6, 0];
  let html = "";
  order.forEach(dow => {
    const slots = db.timetable.filter(s => s.day === dow).sort((a, b) => a.start.localeCompare(b.start));
    html += `<div class="tt-day"><h4>${DAYS_LONG[dow]} <span class="badge">${slots.length} slots</span></h4>`;
    html += slots.length ? slots.map(s => `
      <div class="tt-slot ${esc(s.type)}">
        <span class="t">${esc(s.start)}–${esc(s.end)}</span>
        <span class="ttl">${esc(s.title)}</span>
        <button class="mini-action" data-del-slot="${esc(s.id)}" aria-label="Delete">×</button>
      </div>`).join("") : `<div class="empty-state" style="padding:10px">No slots — rest day or add one.</div>`;
    html += `</div>`;
  });
  $("#timetableList").innerHTML = html;
  $$("#timetableList [data-del-slot]").forEach(b => b.onclick = () => {
    db.timetable = db.timetable.filter(s => s.id !== b.dataset.delSlot); saveDb(); renderAll();
  });

  $("#alarmList").innerHTML = db.alarms.length ? db.alarms.map(a => `
    <div class="alarm-row">
      <span class="at">${esc(a.time)}</span>
      <span class="al">${esc(a.label)}<br><small>${a.days.length === 7 ? "Daily" : a.days.map(d => DAYS_SHORT[d]).join(" ")}</small></span>
      <label class="switch"><input type="checkbox" data-alarm="${esc(a.id)}" ${a.enabled ? "checked" : ""}><span class="slider"></span></label>
      <button class="mini-action" data-del-alarm="${esc(a.id)}">×</button>
    </div>`).join("") : `<div class="empty-state">No alarms yet.</div>`;
  $$("#alarmList [data-alarm]").forEach(el => el.onchange = () => {
    const a = db.alarms.find(x => x.id === el.dataset.alarm);
    if (a) { a.enabled = el.checked; saveDb(); }
  });
  $$("#alarmList [data-del-alarm]").forEach(b => b.onclick = () => {
    db.alarms = db.alarms.filter(a => a.id !== b.dataset.delAlarm); saveDb(); renderAll();
  });
}

/* ---------------- Tests ---------------- */
function renderTests() {
  $("#testSources").innerHTML = TEST_SOURCES.map(s => `
    <div class="res-item"><span>•</span><span><b>${esc(s.name)}</b> <span class="badge">${esc(s.cost)}</span><br>
      <span class="muted">${esc(s.note)}</span>${s.url ? `<br><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>` : ""}</span></div>`).join("");
  $("#testSourceSelect").innerHTML = TEST_SOURCES.map(s => `<option>${esc(s.name)}</option>`).join("");

  const list = db.tests.slice().sort((a, b) => b.date.localeCompare(a.date));
  $("#testList").innerHTML = list.length ? list.map(t => {
    const pct = t.max ? Math.round(t.score / t.max * 100) : 0;
    return `<div class="test-row" style="margin-bottom:10px">
      <div class="t-main"><b>${esc(t.name)}</b>
        <small>${esc(t.date)} · ${esc(t.category)} · ${esc(t.source)}</small>
        ${t.analysis ? `<small style="display:block;margin-top:4px;color:#33383d">📝 ${esc(t.analysis)}</small>` : ""}</div>
      <div style="text-align:right"><span class="score-pill">${t.score}/${t.max}</span>
        <br><small>${pct}%</small>
        <br><button class="mini-action" data-del-test="${esc(t.id)}" style="margin-top:6px">×</button></div>
    </div>`;
  }).join("") : `<div class="empty-state">No tests logged yet. Attempt your first free NTA mock and record it here.</div>`;
  $$("#testList [data-del-test]").forEach(b => b.onclick = () => {
    db.tests = db.tests.filter(t => t.id !== b.dataset.delTest); saveDb(); renderAll();
  });

  const withPct = list.slice().reverse().filter(t => t.max > 0);
  const avg = withPct.length ? Math.round(withPct.reduce((a, t) => a + t.score / t.max * 100, 0) / withPct.length) : null;
  $("#testAvgBadge").textContent = avg === null ? "—" : "avg " + avg + "%";
  $("#testChart").innerHTML = lineChart(withPct.map(t => Math.round(t.score / t.max * 100)));
}
function lineChart(vals) {
  if (vals.length < 2) return `<div class="empty-state">Log 2+ tests to see the trend line.</div>`;
  const w = 320, h = 140, pad = 18;
  const max = 100, min = 0;
  const x = i => pad + i * (w - pad * 2) / (vals.length - 1);
  const y = v => h - pad - (v - min) / (max - min) * (h - pad * 2);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const dots = vals.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="#a11228"/>
    <text x="${x(i).toFixed(1)}" y="${(y(v) - 8).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#1c1b1f">${v}%</text>`).join("");
  return `<svg class="line-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Test score trend">
    <line x1="${pad}" y1="${y(60)}" x2="${w - pad}" y2="${y(60)}" stroke="#1c1b1f" stroke-dasharray="4 4"/>
    <text x="${w - pad}" y="${y(60) - 4}" text-anchor="end" font-size="8" fill="#7c0e1f" font-weight="800">60% target</text>
    <polyline points="${pts}" fill="none" stroke="#a11228" stroke-width="3" stroke-linecap="round"/>
    ${dots}</svg>`;
}

/* ---------------- Doubts ---------------- */
function renderDoubts() {
  const state = $("#doubtFilter").value, subj = $("#doubtSubjectFilter").value;
  $("#openDoubtBadge").textContent = db.doubts.filter(d => !d.resolved).length + " open";
  const list = db.doubts
    .filter(d => (state === "all" || (state === "open" ? !d.resolved : d.resolved)) && (subj === "all" || d.subject === subj))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  $("#doubtList").innerHTML = list.length ? list.map(d => `
    <article class="doubt-card">
      <div class="panel-head" style="margin-bottom:0">
        <span class="badge ${d.resolved ? "done" : "urgent"}">${esc(d.subject)}${d.topic ? " · " + esc(d.topic) : ""}</span>
        <label style="flex-direction:row;align-items:center;gap:6px;font-size:12px;font-weight:800">
          <input type="checkbox" data-doubt="${esc(d.id)}" ${d.resolved ? "checked" : ""}> Resolved</label>
      </div>
      <p>${esc(d.question)}</p>
      <label>My solution / next action
        <textarea rows="2" data-dnote="${esc(d.id)}" placeholder="Explain it in your own words…">${esc(d.note || "")}</textarea></label>
      <div class="pill-row">
        <button class="link-pill soft" data-dsession="${esc(d.id)}">📌 Ask in Sunday session</button>
        <button class="link-pill" style="background:#fbe7ec;color:#a11228" data-ddel="${esc(d.id)}">Delete</button>
      </div>
    </article>`).join("") : `<div class="empty-state">No doubts here. Capture one the moment it appears.</div>`;
  $$("#doubtList [data-doubt]").forEach(el => el.onchange = () => {
    const d = db.doubts.find(x => x.id === el.dataset.doubt);
    if (d) { d.resolved = el.checked; saveDb(); renderAll(); if (el.checked) toast("Doubt resolved! +clarity."); }
  });
  $$("#doubtList [data-dnote]").forEach(el => el.onchange = () => {
    const d = db.doubts.find(x => x.id === el.dataset.dnote); if (d) { d.note = el.value; saveDb(); }
  });
  $$("#doubtList [data-ddel]").forEach(b => b.onclick = () => {
    db.doubts = db.doubts.filter(x => x.id !== b.dataset.ddel); saveDb(); renderAll();
  });
  $$("#doubtList [data-dsession]").forEach(b => b.onclick = () => {
    const d = db.doubts.find(x => x.id === b.dataset.dsession);
    if (d) { d.forSession = true; saveDb(); toast("Marked for Sunday doubt session (19:00)."); }
  });
}

/* ---------------- Tasks ---------------- */
function taskRow(t) {
  return `<div class="task-row ${t.done ? "completed" : ""}">
    <input type="checkbox" data-task="${esc(t.id)}" ${t.done ? "checked" : ""} aria-label="Done">
    <div class="task-main"><b>${esc(t.title)}</b>
      <small>${esc(t.category)}${t.subject ? " · " + esc(t.subject) : ""} · ${esc(dueText(t.due))}
        <span class="badge ${t.priority === "Urgent" ? "urgent" : ""}">${esc(t.priority || "Normal")}</span></small></div>
    <button class="mini-action" data-deltask="${esc(t.id)}" aria-label="Delete">×</button>
  </div>`;
}
function bindTaskRows(root) {
  $$(root + " [data-task]").forEach(el => el.onchange = () => {
    const t = db.tasks.find(x => x.id === el.dataset.task);
    if (t) { t.done = el.checked; t.updatedAt = new Date().toISOString(); saveDb(); renderAll(); }
  });
  $$(root + " [data-deltask]").forEach(b => b.onclick = () => {
    db.tasks = db.tasks.filter(t => t.id !== b.dataset.deltask); saveDb(); renderAll();
  });
}
function renderTasks() {
  const state = $("#taskFilter").value, cat = $("#categoryFilter").value;
  const list = db.tasks
    .filter(t => (state === "all" || (state === "done" ? t.done : !t.done)) && (cat === "all" || t.category === cat))
    .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  $("#allTasks").innerHTML = list.length ? list.map(taskRow).join("") : `<div class="empty-state">Nothing matches this filter.</div>`;
  bindTaskRows("#allTasks");
}

/* ---------------- Mood ---------------- */
let moodMonth = null;
function renderMood() {
  const today = db.mood[localDate()] || {};
  $("#moodPick").innerHTML = MOODS.map(m => `
    <button data-mood="${m.value}" class="${today.mood === m.value ? "on" : ""}">
      <span class="face">${m.face}</span>${m.label}</button>`).join("");
  $$("#moodPick [data-mood]").forEach(b => b.onclick = () => {
    db.mood[localDate()] = { ...(db.mood[localDate()] || {}), mood: +b.dataset.mood, date: localDate() };
    saveDb(); renderAll();
  });
  if (today.stress) $("#stressSelect").value = String(today.stress);
  $("#moodNote").value = today.note || "";

  // mood streak
  let s = 0; const d = new Date();
  for (let i = 0; i < 400; i++) {
    if (db.mood[localDate(d)]) s++;
    else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  $("#moodStreak").textContent = s + "-day streak";

  // summary for displayed month
  if (!moodMonth) moodMonth = new Date();
  const y = moodMonth.getFullYear(), m = moodMonth.getMonth();
  const entries = Object.values(db.mood).filter(x => x.date && +x.date.slice(0, 4) === y && +x.date.slice(5, 7) === m + 1 && x.mood);
  $("#moodCalTitle").textContent = moodMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  if (entries.length) {
    const counts = {}; entries.forEach(e => counts[e.mood] = (counts[e.mood] || 0) + 1);
    const top = +Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    const mObj = MOODS.find(x => x.value === top);
    $("#moodSummaryTitle").textContent = mObj.label + "! " + mObj.face;
    $("#moodSummaryText").textContent = `You felt "${mObj.label}" on ${entries.length} day(s) this month. Stress avg ${(entries.reduce((a, e) => a + (e.stress || 3), 0) / entries.length).toFixed(1)}/5.`;
    $("#moodSummary").querySelector(".blob").textContent = mObj.face;
  } else {
    $("#moodSummaryTitle").textContent = "No data yet";
    $("#moodSummaryText").textContent = "Check in daily to unlock your monthly mood story.";
  }

  // calendar grid
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  let html = DAYS_SHORT.map(d => `<div class="mc-head">${d}</div>`).join("");
  for (let i = 0; i < first; i++) html += `<div class="mood-cell empty"></div>`;
  for (let day = 1; day <= days; day++) {
    const key = `${y}-${pad(m + 1)}-${pad(day)}`;
    const rec = db.mood[key];
    const mo = rec && rec.mood ? MOODS.find(x => x.value === rec.mood) : null;
    html += `<div class="mood-cell" title="${key}${mo ? " — " + mo.label : ""}" style="${mo ? "background:" + mo.color + "22;border-color:" + mo.color : ""}">${mo ? mo.face : day}</div>`;
  }
  $("#moodCalendar").innerHTML = html;
}

/* breath exercise */
let breathTimer = null, breathIdx = 0, breathLeft = 0;
function breathTick() {
  const step = BREATH_STEPS[breathIdx % BREATH_STEPS.length];
  if (breathLeft === 0) {
    breathIdx++;
    const next = BREATH_STEPS[breathIdx % BREATH_STEPS.length];
    breathLeft = next.seconds;
    const blob = $("#breathBlob");
    blob.className = "breath-blob " + next.label.toLowerCase();
    blob.textContent = next.label;
  }
  breathLeft--;
  $("#breathCount").textContent = Math.max(breathLeft, 0) + "s";
}
function breathStart() {
  breathStop();
  breathIdx = 0; breathLeft = 0; breathTick();
  breathTimer = setInterval(breathTick, 1000);
}
function breathStop() {
  if (breathTimer) clearInterval(breathTimer);
  breathTimer = null;
  const blob = $("#breathBlob"); if (blob) { blob.className = "breath-blob"; blob.textContent = "Ready?"; }
  const c = $("#breathCount"); if (c) c.textContent = "—";
}

/* ---------------- Rewards ---------------- */
const LEVELS = [[0, "ROOKIE"], [150, "LEANER"], [400, "GRINDER"], [800, "SOLDIER"], [1500, "TOPPER"], [3000, "LEGEND"]];
function renderRewards() {
  const p = points();
  let lvl = LEVELS[0], idx = 0;
  LEVELS.forEach((l, i) => { if (p >= l[0]) { lvl = l; idx = i; } });
  const next = LEVELS[idx + 1];
  $("#rewardLevel").textContent = `LEVEL ${idx + 1} · ${lvl[1]}`;
  $("#rewardPoints").textContent = p;
  const span = next ? next[0] - lvl[0] : 1;
  const into = next ? p - lvl[0] : span;
  $("#rewardBar").style.width = clamp(Math.round(into / span * 100), 0, 100) + "%";
  $("#rewardNext").textContent = next ? `${next[0] - p} pts to ${next[1]}` : "Max level reached — legend status.";

  const s = stats();
  const earned = BADGES.filter(b => b.test(s));
  $("#badgeCount").textContent = earned.length + "/" + BADGES.length;
  const icons = { first: "🌱", streak7: "🔥", streak30: "⚡", chap10: "📖", chap40: "🎓", test5: "🧪", focus100: "⏱", doubt20: "🧠", assign10: "📌", attend90: "🗓" };
  $("#badgeGrid").innerHTML = BADGES.map(b => `
    <div class="badge-card ${b.test(s) ? "on" : ""}">
      <span class="bico">${icons[b.id] || "🏅"}</span>
      <b>${esc(b.name)}</b><small>${esc(b.desc)}</small>
      ${b.test(s) ? '<span class="badge done" style="margin-top:6px">unlocked</span>' : ""}
    </div>`).join("");
}

/* ---------------- Analytics ---------------- */
function renderAnalytics() {
  const total = db.focus.reduce((a, x) => a + x.minutes, 0);
  $("#totalFocus").textContent = (total / 60).toFixed(1) + "h";
  $("#tasksDone").textContent = db.tasks.filter(t => t.done).length;
  $("#testsCount").textContent = db.tests.length;
  const p = db.attendance.filter(x => x.status === "present").length;
  const a = db.attendance.filter(x => x.status === "absent").length;
  $("#attendanceRate").textContent = p + a ? Math.round(p / (p + a) * 100) + "%" : "—";
  $("#jeeProgressPct").textContent = jeeProgress() + "%";
  $("#semProgressPct").textContent = semProgress() + "%";

  // weekly bars
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = localDate(d);
    days.push({ key, label: DAYS_SHORT[d.getDay()], minutes: db.focus.filter(x => x.date === key).reduce((s, x) => s + x.minutes, 0) });
  }
  const max = Math.max(60, ...days.map(x => x.minutes));
  $("#weeklyChart").innerHTML = days.map(x => `
    <div class="bar-item"><b>${x.minutes}m</b>
      <div class="bar" style="height:${Math.max(3, Math.round(x.minutes / max * 100))}%"></div>
      <small>${x.label}</small></div>`).join("");

  // subject hours
  const buckets = ["JEE Physics", "JEE Chemistry", "JEE Mathematics", "College", "Revision"];
  const vals = buckets.map(n => ({ name: n, minutes: db.focus.filter(x => x.subject === n).reduce((s, x) => s + x.minutes, 0) }));
  const top = Math.max(1, ...vals.map(x => x.minutes));
  $("#subjectHours").innerHTML = vals.map(x => `
    <div class="hours-row"><span>${esc(x.name)}</span>
      <div class="hours-track"><div class="hours-fill" style="width:${Math.round(x.minutes / top * 100)}%"></div></div>
      <b>${x.minutes >= 60 ? (x.minutes / 60).toFixed(1) + "h" : x.minutes + "m"}</b></div>`).join("");

  // chapter bars per subject
  $("#chapterBars").innerHTML = Object.entries(JEE_CHAPTERS).map(([sub, chs]) => {
    const done = chs.filter((_, i) => chapterDone(sub + "-" + i)).length;
    return `<div class="hours-row"><span>${esc(sub)}</span>
      <div class="hours-track"><div class="hours-fill" style="width:${Math.round(done / chs.length * 100)}%;background:var(--green)"></div></div>
      <b>${done}/${chs.length}</b></div>`;
  }).join("");

  // pending checklist
  const openTasks = db.tasks.filter(t => !t.done);
  const openDoubts = db.doubts.filter(d => !d.resolved);
  const undonedDays = Object.entries(db.daily).filter(([, v]) => v.some(x => !x.done)).length;
  const missTests = jeeProgress() >= 10 && db.tests.length === 0;
  $("#pendingSummary").innerHTML = [
    `<div class="rule"><b>Tasks</b><span>${openTasks.length} pending (${openTasks.filter(t => t.priority === "Urgent").length} urgent) — finish urgent first.</span></div>`,
    `<div class="rule"><b>Doubts</b><span>${openDoubts.length} open — clear them in the Sunday 19:00 session.</span></div>`,
    `<div class="rule"><b>Checklist</b><span>${undonedDays} day(s) with unfinished blocks in history.</span></div>`,
    `<div class="rule"><b>Tests</b><span>${missTests ? "⚠ You've started chapters but logged ZERO tests — take a free NTA mock this Sunday." : db.tests.length + " tests logged. Keep the weekly rhythm."}</span></div>`
  ].join("");

  // insight
  const weekMins = days.reduce((s, x) => s + x.minutes, 0);
  const target = (Number(db.profile.jeeHours) + Number(db.profile.collegeHours)) * 7 * 60;
  const weekH = (weekMins / 60).toFixed(1), tgtH = Math.round(target / 60);
  const start = db.profile.startDate || localDate();
  const totalDays = Math.max(1, dayDiff("2027-05-15", start));
  const elapsed = clamp(dayDiff(localDate(), start), 0, totalDays);
  const expected = Math.round(totalChapters() * elapsed / totalDays);
  const actual = chaptersDone();
  const pace = actual >= expected ? "on pace" : `${expected - actual} chapter(s) behind pace`;
  $("#insightBox").textContent =
    `This week: ${weekH}h focus vs ${tgtH}h target (${weekMins >= target ? "✓ over" : (tgtH - weekH).toFixed(1) + "h short"}). ` +
    `Class 11 plan: ${actual}/${totalChapters()} chapters — ${pace}. ` +
    (db.tests.length === 0 ? "No tests yet — free NTA mock is waiting." : `Average test score: ${avgTest()}%.`);
}
function avgTest() {
  if (!db.tests.length) return 0;
  return Math.round(db.tests.reduce((s, t) => s + (t.max ? t.score / t.max * 100 : 0), 0) / db.tests.length);
}

/* ---------------- Resources ---------------- */
function renderResources() {
  $("#bookList").innerHTML = FREE_BOOKS.map(b => `
    <div class="res-item"><span>📘</span><span><b>${esc(b.title)}</b><br>
      <span class="muted">${esc(b.use)}</span>${b.url ? `<br><a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.url)}</a>` : ""}</span></div>`).join("");
  $("#ytList").innerHTML = YOUTUBE_CHANNELS.map(c => `
    <div class="res-item"><span>▶</span><span><b>${esc(c.name)}</b><br><span class="muted">${esc(c.use)}</span></span></div>`).join("");
  // one-shot quick links: first unfinished chapter of each subject
  const links = [];
  for (const [sub, chs] of Object.entries(JEE_CHAPTERS)) {
    const idx = chs.findIndex((_, i) => !chapterDone(sub + "-" + i));
    const ch = chs[idx === -1 ? 0 : idx];
    const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(ch + " one shot class 11 jee");
    links.push(`<a href="${url}" target="_blank" rel="noopener">▶ ${esc(sub)}: ${esc(ch)}</a>`);
  }
  $("#oneShotLinks").innerHTML = links.join("");
  $("#resourceTests").innerHTML = TEST_SOURCES.map(s => `
    <div class="res-item"><span>🧪</span><span><b>${esc(s.name)}</b> <span class="badge">${esc(s.cost)}</span><br>
      <span class="muted">${esc(s.note)}</span>${s.url ? `<br><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>` : ""}</span></div>`).join("");
  $("#doubtSources").innerHTML = DOUBT_SOURCES.map(d => `
    <div class="res-item"><span>❓</span><span><b>${esc(d.name)}</b><br><span class="muted">${esc(d.use)}</span></span></div>`).join("");
}

/* ---------------- Settings ---------------- */
function renderSettings() {
  if (!db.profile) return;
  const f = $("#settingsForm");
  f.elements.name.value = db.profile.name || "";
  f.elements.college.value = db.profile.college || "";
  f.elements.jeeHours.value = String(db.profile.jeeHours || 4);
  f.elements.collegeHours.value = String(db.profile.collegeHours || 2);
  f.elements.pwExpiry.value = db.profile.pwExpiry || "2027-05-31";
  f.elements.semExam.value = db.profile.semExam || "2027-06-01";
  $("#userCountBadge").textContent = users.length;
  $("#settingsUsers").innerHTML = users.map(u => `
    <div class="user-card" style="cursor:default">
      <span class="u-ava" style="background:${u.id === activeId ? "var(--green)" : "#9aa3ad"}">${esc((u.name || "S").slice(0, 1).toUpperCase())}</span>
      <span style="flex:1"><b>${esc(u.name)}</b><small>${u.id === activeId ? "active now" : "tap Switch user to open"}</small></span>
      ${u.id === activeId ? '<span class="badge done">current</span>' : ""}
    </div>`).join("");
  const np = "Notification" in window ? Notification.permission : "unsupported";
  $("#notifyStatus").textContent = np === "granted" ? "Notifications enabled ✓" : np === "denied" ? "Blocked — allow notifications in browser settings." : "Not enabled yet.";
}

/* ---------------- render dispatcher ---------------- */
function renderAll() {
  if (!db || !db.profile) {
    renderRegister();
    $$(".view").forEach(v => v.hidden = v.id !== "view-register");
    $$(".top-shell").forEach(n => n.style.display = "none");
    $("#pageTitle") && ($("#pageTitle").textContent = "StudyPilot");
    return;
  }
  $$(".top-shell").forEach(n => n.style.display = "");
  $$(".view").forEach(v => v.hidden = v.id !== "view-" + activeView);
  renderNav();
  if (db && db.profile) { const dm = $("#deskMeta"); if (dm) dm.textContent = db.profile.name + " · streak " + streakDays() + "🔥 · " + points() + " pts"; }
  switch (activeView) {
    case "today": renderToday(); break;
    case "jee": renderJee(); break;
    case "college": renderCollege(); break;
    case "more": renderMore(); break;
    case "timetable": renderTimetable(); break;
    case "tests": renderTests(); break;
    case "doubts": renderDoubts(); break;
    case "tasks": renderTasks(); break;
    case "mood": renderMood(); break;
    case "rewards": renderRewards(); break;
    case "analytics": renderAnalytics(); break;
    case "resources": renderResources(); break;
    case "settings": renderSettings(); break;
  }
}

/* ---------------- focus timer ---------------- */
let focusTimer = null, timerEnd = 0, timerRemaining = 25 * 60 * 1000, timerRunning = false;
function updateTimer() {
  const display = $("#pomodoroDisplay"); if (!display) return;
  if (timerRunning) timerRemaining = Math.max(0, timerEnd - Date.now());
  const secs = Math.ceil(timerRemaining / 1000);
  display.textContent = pad(Math.floor(secs / 60)) + ":" + pad(secs % 60);
  if (timerRunning && timerRemaining <= 0) {
    timerRunning = false; clearInterval(focusTimer); focusTimer = null;
    $("#timerStatus").textContent = "Session complete! Log your minutes below.";
    beep(); notify("StudyPilot", "Focus session complete — take a 5-min break.");
    toast("⏱ Focus session complete!");
  }
}
function startTimer() {
  if (timerRunning) return;
  timerEnd = Date.now() + timerRemaining; timerRunning = true;
  $("#timerStatus").textContent = "Running — keep the app open.";
  focusTimer = setInterval(updateTimer, 500); updateTimer();
}
function pauseTimer() {
  if (!timerRunning) return;
  timerRemaining = Math.max(0, timerEnd - Date.now());
  timerRunning = false; clearInterval(focusTimer); focusTimer = null;
  updateTimer(); $("#timerStatus").textContent = "Paused.";
}
function resetTimer() {
  pauseTimer();
  timerRemaining = Number($("#timerPreset").value) * 60 * 1000;
  updateTimer(); $("#timerStatus").textContent = "Reset.";
}

/* ---------------- alarms ---------------- */
const firedToday = new Set();
function alarmLoop() {
  if (!db) return;
  const now = new Date();
  const hhmm = pad(now.getHours()) + ":" + pad(now.getMinutes());
  const key = localDate() + " " + hhmm;
  db.alarms.forEach(a => {
    if (!a.enabled || a.time !== hhmm || !a.days.includes(now.getDay())) return;
    if (firedToday.has(a.id + key)) return;
    firedToday.add(a.id + key);
    beep();
    notify("⏰ " + a.label, "StudyPilot alarm · " + a.time);
    toast("⏰ " + a.label);
  });
}

/* ---------------- export / import ---------------- */
function exportData() {
  const payload = { app: "StudyPilot", exportedAt: new Date().toISOString(), user: db.profile, data: db };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "studypilot-backup-" + localDate() + ".json";
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Backup downloaded.");
}
function validBackup(x) { return x && typeof x === "object" && x.data && x.data.profile && typeof x.data.profile.name === "string"; }

/* ---------------- init ---------------- */
function init() {
  // nav
  $$(".nav-item[data-view]").forEach(b => b.onclick = () => navTo(b.dataset.view));
  document.addEventListener("click", e => {
    const goBtn = e.target.closest("[data-go]");
    if (goBtn) { go(goBtn.dataset.go); }
    const closeBtn = e.target.closest("[data-close]");
    if (closeBtn) { const dl = document.getElementById(closeBtn.dataset.close); dl && dl.close(); }
  });

  // register
  $("#registerForm").onsubmit = e => { e.preventDefault(); registerNew(e.target); };
  const openRegisterForm = () => {
    setupStarted = true;
    $("#registerFormWrap").hidden = false;
    $("#userPickerWrap").hidden = true;
    $("#registerFormWrap").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#registerForm").elements.name.focus({ preventScroll: true });
  };
  $("#startSetup").onclick = openRegisterForm;
  $("#showRegister").onclick = openRegisterForm;

  // fab + quick actions
  $("#fabBtn").onclick = () => $("#quickDialog").showModal();
  const dq = $("#deskQuick"); if (dq) dq.onclick = () => $("#quickDialog").showModal();
  $("#openQuick").onclick = () => $("#quickDialog").showModal();
  $$("#quickDialog [data-quick]").forEach(b => b.onclick = () => {
    $("#quickDialog").close();
    const q = b.dataset.quick;
    if (q === "task") $("#taskDialog").showModal();
    else if (q === "doubt") go("doubts");
    else if (q === "test") go("tests");
    else if (q === "mood") go("mood");
    else if (q === "focus") go("today");
    else if (q === "alarm") go("timetable");
  });
  $("#dialogTaskForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const title = String(f.get("title") || "").trim();
    if (!title) return;
    db.tasks.push({ id: uid(), title, category: f.get("category") || "Personal", subject: "", due: String(f.get("due") || ""), priority: "Normal", done: false, createdAt: new Date().toISOString() });
    saveDb(); e.target.reset(); $("#taskDialog").close(); go("tasks"); toast("Task added.");
  };

  // today
  $("#checkAll").onclick = () => {
    const day = db.daily[localDate()];
    day.forEach(x => x.done = true); saveDb(); renderAll(); toast("Day complete! +points.");
  };
  $("#focusForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const minutes = +f.get("minutes");
    if (!Number.isFinite(minutes) || minutes < 5 || minutes > 600) return toast("Enter 5–600 minutes.");
    db.focus.push({ id: uid(), date: localDate(), minutes, subject: f.get("subject"), createdAt: new Date().toISOString() });
    saveDb(); e.target.reset(); renderAll(); toast("Focus logged +5pts per 25 min.");
  };
  $("#quickDoubt").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const q = String(f.get("question") || "").trim();
    if (!q) return;
    db.doubts.push({ id: uid(), question: q, subject: f.get("subject") || "Physics", topic: "", note: "", resolved: false, createdAt: new Date().toISOString() });
    saveDb(); e.target.reset(); renderAll(); toast("Doubt saved — ask it Sunday 19:00.");
  };
  $("#timerStart").onclick = startTimer;
  $("#timerPause").onclick = pauseTimer;
  $("#timerReset").onclick = resetTimer;
  $("#timerPreset").onchange = resetTimer;
  updateTimer();

  // timetable
  $("#slotForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const start = String(f.get("start")), end = String(f.get("end"));
    if (end <= start) return toast("End time must be after start.");
    db.timetable.push({
      id: uid(), day: +f.get("day"), start, end,
      title: String(f.get("title") || "").trim(), type: f.get("type") || "jee"
    });
    saveDb(); renderAll(); toast("Slot added.");
  };
  $("#resetTimetable").onclick = () => {
    if (!confirm("Reset timetable to the recommended template? Today's checklist stays unchanged.")) return;
    db.timetable = TIMETABLE_TEMPLATE.map(s => ({ ...s, id: uid() }));
    saveDb(); renderAll(); toast("Template restored.");
  };
  $("#alarmForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    db.alarms.push({
      id: uid(), time: String(f.get("time")), label: String(f.get("label") || "Study alarm").trim(),
      days: [0, 1, 2, 3, 4, 5, 6], enabled: true
    });
    saveDb(); e.target.reset(); renderAll(); toast("Alarm saved (rings while app is open).");
  };
  $("#notifyBtn2").onclick = askNotify;

  // tests
  $("#testForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const score = +f.get("score"), max = +f.get("max");
    if (!(max > 0) || score < 0) return toast("Enter valid marks.");
    db.tests.push({
      id: uid(), name: String(f.get("name") || "").trim(), category: f.get("category"),
      date: String(f.get("date")), score, max, source: f.get("source"),
      analysis: String(f.get("analysis") || "").trim(), createdAt: new Date().toISOString()
    });
    saveDb(); e.target.reset(); renderAll(); toast("Test logged +15pts.");
  };

  // doubts
  $("#doubtForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const q = String(f.get("question") || "").trim();
    if (!q) return;
    db.doubts.push({
      id: uid(), question: q, subject: f.get("subject"), topic: String(f.get("topic") || ""),
      note: "", resolved: false, createdAt: new Date().toISOString()
    });
    saveDb(); e.target.reset(); renderAll(); toast("Doubt captured.");
  };
  $("#doubtFilter").onchange = renderDoubts;
  $("#doubtSubjectFilter").onchange = renderDoubts;

  // tasks
  $("#taskForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const title = String(f.get("title") || "").trim();
    if (!title) return;
    db.tasks.push({
      id: uid(), title, category: f.get("category"), subject: String(f.get("subject") || ""),
      due: String(f.get("due") || ""), priority: f.get("priority"), done: false,
      createdAt: new Date().toISOString()
    });
    saveDb(); e.target.reset(); renderAll(); toast("Task created.");
  };
  $("#taskFilter").onchange = renderTasks;
  $("#categoryFilter").onchange = renderTasks;

  // mood
  $("#saveMood").onclick = () => {
    const picked = (db.mood[localDate()] || {}).mood;
    if (!picked) return toast("Pick a face first 🙂");
    db.mood[localDate()] = {
      ...(db.mood[localDate()] || {}), date: localDate(), mood: picked,
      stress: +$("#stressSelect").value, note: $("#moodNote").value.trim()
    };
    saveDb(); renderAll(); toast("Check-in saved.");
  };
  $("#moodPrev").onclick = () => { moodMonth = new Date(moodMonth.getFullYear(), moodMonth.getMonth() - 1, 1); renderMood(); };
  $("#moodNext").onclick = () => { moodMonth = new Date(moodMonth.getFullYear(), moodMonth.getMonth() + 1, 1); renderMood(); };
  $("#breathStart").onclick = breathStart;
  $("#breathStop").onclick = breathStop;

  // attendance
  $("#attendanceForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const date = String(f.get("date"));
    db.attendance = db.attendance.filter(x => x.date !== date);
    db.attendance.push({ date, status: f.get("status"), note: String(f.get("note") || "") });
    saveDb(); e.target.reset(); renderAll(); toast("Attendance saved.");
  };

  // settings
  $("#settingsForm").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    db.profile = {
      ...db.profile, name: String(f.get("name")).trim(), college: String(f.get("college") || "").trim(),
      jeeHours: +f.get("jeeHours"), collegeHours: +f.get("collegeHours"),
      pwExpiry: String(f.get("pwExpiry")), semExam: String(f.get("semExam"))
    };
    saveDb(); renderAll(); toast("Settings saved.");
  };
  $("#exportBtn").onclick = exportData;
  $("#importFile").onchange = async e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!validBackup(parsed)) throw new Error("Not a valid StudyPilot backup.");
      if (!confirm("Restore backup? Current local data for this user will be replaced.")) return;
      const id = activeId;
      db = { ...blankDb(parsed.data.profile), ...parsed.data };
      saveDb(); renderAll();
      $("#backupMessage").textContent = "Backup restored ✓";
    } catch (err) { $("#backupMessage").textContent = err.message || "Could not read file."; }
    finally { e.target.value = ""; }
  };
  $("#resetBtn").onclick = () => {
    if (!confirm("Permanently delete this user's data from this browser? Export a backup first.")) return;
    StudyPilotStorage.removeItem(dataKey(activeId));
    users = users.filter(u => u.id !== activeId); saveUsers(users);
    if (users.length) switchUser(users[0].id);
    else { activeId = null; StudyPilotStorage.removeItem(ACTIVE_KEY); db = null; renderAll(); }
  };
  $("#addUserBtn").onclick = () => { activeId = null; db = null; StudyPilotStorage.removeItem(ACTIVE_KEY); renderAll(); };
  $("#switchUserBtn").onclick = () => { $("#userPickerWrap").hidden = false; $("#registerFormWrap").hidden = true; go("register"); };
  $("#notifyBtn").onclick = askNotify;

  // alarm loop
  setInterval(alarmLoop, 15000);

  // boot
  if (db && db.profile) { ensureDay(); go("today"); }
  else renderAll();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
}
async function askNotify() {
  if (!("Notification" in window)) return toast("Notifications not supported here.");
  const p = await Notification.requestPermission();
  toast(p === "granted" ? "Notifications enabled 🔔" : "Permission not granted.");
  if (activeView === "settings") renderSettings();
}

init();
const storageInfo = await StudyPilotStorage.ready;
const storageStatus = document.querySelector("#storageStatus");
if (storageStatus) storageStatus.textContent = storageInfo.mode === "indexeddb" ? "Private on-device database: IndexedDB ✓ · no cloud sync" : "Private on-device compatibility storage · no cloud sync";
await StudyPilotStorage.flush();
})();
