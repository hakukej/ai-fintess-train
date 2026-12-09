import { $, LANGS, api, esc, exName, initials, lang, nav, roleLabel, setLanguage, state, t, tipText, toast } from "./core.js";
import { adminView, delEx, delUser, saveEx, saveUser, sendNotif } from "./admin.js";
import { athletesView, coachView, messagesView, sendMsg, stopChatPoll } from "./coaching.js";
import { isWorkoutRunning, analyzeView, renderDemo, startAnalysis, stopAnalysis, stopDemo } from "./workout.js";

const DEMO = [
  { role: "athlete", email: "athlete@demo.kz", pw: "athlete123" },
  { role: "trainer", email: "trainer@demo.kz", pw: "trainer123" },
  { role: "admin", email: "admin@demo.kz", pw: "admin123" },
];

const NAV = {
  athlete: ["dash", "analyze", "coach", "search", "notif"],
  trainer: ["dash", "athletes", "plans", "messages", "search", "notif"],
  admin: ["dash", "admin", "search", "profile", "notif"],
};

const ICON = { dash: "◔", analyze: "◎", coach: "✉", search: "⌕", notif: "◆" };

let THEME = localStorage.getItem("aft_theme") || (window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark");

let searchTimer = null;


function themeToggle() {
  const next = THEME === "dark" ? "light" : "dark";
  return `<button class="theme" data-act="theme" title="${next}" aria-label="${next}">${THEME === "dark" ? "☀" : "☾"}</button>`;
}


function langSwitch() {
  return `<div class="lang">${LANGS.map(l =>
    `<button class="${l === lang() ? "on" : ""}" data-act="lang" data-lang="${l}">${l.toUpperCase()}</button>`).join("")}</div>`;
}


function badge() { return `<span class="badge" data-badge="msg" hidden></span>`; }


function athleteShell() {
  return `<div class="a-app">
    <header class="a-top">
      <div class="a-brand">AI<span>Fit</span></div>
      <div class="a-right">${themeToggle()}${langSwitch()}
        <button class="a-avatar" data-act="go" data-view="profile" title="${esc(state.user.name)}">${esc(initials(state.user.name))}</button>
      </div>
    </header>
    <main id="v" class="a-main"></main>
    <nav class="a-tabs">${NAV.athlete.map(v =>
      `<button class="${state.view === v ? "on" : ""}" data-act="go" data-view="${v}">
        <i>${ICON[v]}</i><span>${t(v)}</span>${v === "coach" ? badge() : ""}</button>`).join("")}
    </nav></div>`;
}


function trainerShell() {
  return `<div class="t-app">
    <aside class="t-side">
      <div class="t-brand">AI Fitness<small>${t("trainer")} · desk</small></div>
      <nav class="t-nav">${NAV.trainer.map(v =>
        `<button class="${state.view === v ? "on" : ""}" data-act="go" data-view="${v}">${t(v)}${v === "messages" ? badge() : ""}</button>`).join("")}</nav>
      <div class="t-foot">
        <button class="t-me" data-act="go" data-view="profile">${esc(state.user.name)}</button>
        <div class="row">${langSwitch()}${themeToggle()}</div>
        <button class="btn ghost sm" data-act="logout">${t("out")}</button>
      </div>
    </aside>
    <main id="v" class="t-main"></main>
  </div>`;
}


function adminShell() {
  return `<div class="ad-app">
    <header class="ad-top">
      <div class="ad-brand">CONSOLE</div>
      <nav class="ad-nav">${NAV.admin.map(v =>
        `<button class="${state.view === v ? "on" : ""}" data-act="go" data-view="${v}">${t(v)}</button>`).join("")}</nav>
      <div class="ad-right">${themeToggle()}${langSwitch()}<span>${esc(state.user.name)}</span>
        <button class="btn ghost sm" data-act="logout">${t("out")}</button></div>
    </header>
    <main id="v" class="ad-main"></main>
  </div>`;
}


function guestShell() {
  return `<div class="guest">
    <section class="guest-hero">
      <div class="g-brand">AI Fit<span>ness</span> Trainer</div>
      <h1>${t("heroTitle")}</h1>
      <p class="muted">${t("heroText")}</p>
      <ul class="g-points"><li>${t("p1")}</li><li>${t("p2")}</li><li>${t("p3")}</li></ul>
      <div class="row">${langSwitch()}${themeToggle()}</div>
    </section>
    <section class="guest-form">
      ${window.isSecureContext ? "" : `<div class="card warn"><p>${t("insecureHint")}</p></div>`}
      <div class="card">
        <h2>${t("login")}</h2>
        <label>${t("email")}</label><input id="le" type="email" autocomplete="username">
        <label>${t("pw")}</label><input id="lp" type="password" autocomplete="current-password" data-enter="login">
        <p id="lerr" class="err"></p>
        <div class="row mt"><button class="btn" data-act="login">${t("login")}</button></div>
        <hr class="sep">
        <h3>${t("reg")}</h3>
        <label>${t("name")}</label><input id="ln" autocomplete="name">
        <p class="muted small">${t("regNote")}</p>
        <div class="row mt"><button class="btn ghost" data-act="register">${t("reg")}</button></div>
      </div>
      <div class="card"><h3>${t("demo")}</h3>
        ${DEMO.map(d => `<div class="kv"><span>${roleLabel(d.role)}</span>
          <button class="btn ghost sm" data-act="quick" data-email="${d.email}" data-pw="${d.pw}">${d.email}</button></div>`).join("")}
      </div>
    </section></div>`;
}


const SHELL = { athlete: athleteShell, trainer: trainerShell, admin: adminShell, guest: guestShell };


function applyTheme() { document.body.dataset.theme = THEME; }


function render() {
  stopDemo();
  stopChatPoll();
  const role = state.user?.role ?? "guest";
  document.body.dataset.role = role;
  applyTheme();
  $("app").innerHTML = SHELL[role]();
  if (role === "guest") return;
  const allowed = [...NAV[role], "profile"]; // профиль открывается из шапки/бокового меню
  const view = allowed.includes(state.view) ? VIEWS[state.view] : VIEWS.dash;
  view().catch(e => { if ($("v")) $("v").innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  refreshBadge();
}


function refreshView() { (VIEWS[state.view] || VIEWS.dash)().catch(e => toast(e.message, "err")); }


function go(view) {
  if (isWorkoutRunning()) stopAnalysis(false);
  state.view = view;
  render();
}


let badgeAt = 0;

async function refreshBadge(force = false) {
  if (!force && Date.now() - badgeAt < 4000) return;
  badgeAt = Date.now();
  try {
    const { count } = await api("/messages/unread");
    document.querySelectorAll("[data-badge='msg']").forEach(b => {
      b.hidden = !count; b.textContent = count > 9 ? "9+" : String(count);
    });
  } catch { /* не критично */ }
}


function setLang(l) {
  setLanguage(l);
  localStorage.setItem("aft_lang", l);
  document.documentElement.lang = l;
  if (state.user) api("/profile", { method: "PATCH", body: { language: l } }).catch(() => {});
  render();
}


async function boot() {
  document.documentElement.lang = lang();
  try {
    state.user = await api("/auth/me");
    if (state.user.language) { setLanguage(state.user.language); localStorage.setItem("aft_lang", lang()); }
  } catch { state.user = null; }
  render();
}



async function doLogin() {
  $("lerr").textContent = "";
  try {
    state.user = await api("/auth/login", { method: "POST",
      body: { email: $("le").value.trim(), password: $("lp").value } });
    if (state.user.language) { setLanguage(state.user.language); localStorage.setItem("aft_lang", lang()); }
    state.view = "dash";
    render();
  } catch (e) { $("lerr").textContent = e.message === "Too many attempts, try again later" ? e.message : t("bad"); }
}


async function doRegister() {
  $("lerr").textContent = "";
  try {
    state.user = await api("/auth/register", { method: "POST", body: {
      name: $("ln").value.trim(), email: $("le").value.trim(), password: $("lp").value } });
    state.view = "dash";
    render();
  } catch (e) { $("lerr").textContent = e.message; }
}


async function logout() {
  await api("/auth/logout", { method: "POST" }).catch(() => {});
  if (isWorkoutRunning()) stopAnalysis(false);
  state.user = null;
  render();
}



const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;


function greeting() {
  const h = new Date().getHours();
  return h < 12 ? t("greetMorning") : h < 18 ? t("greetDay") : t("greetEvening");
}


function streakInfo(sess) {
  const days = new Set(sess.map(x => x.date));
  const d = new Date();
  let streak = 0;
  if (!days.has(isoLocal(d))) d.setDate(d.getDate() - 1);
  while (days.has(isoLocal(d))) { streak++; d.setDate(d.getDate() - 1); }
  const weekAgo = Date.now() - 7 * 864e5;
  const week = sess.filter(x => new Date(x.date).getTime() >= weekAgo).length;
  return { streak, week };
}


function barsSvg(chart) {
  const bars = chart.map((x, i) => {
    const h = Math.max(4, x.score * 1.6), px = 16 + i * 40;
    return `<rect x="${px}" y="${180 - h}" width="28" height="${h}" rx="6" fill="url(#barg)"/>
            <text x="${px + 14}" y="${174 - h}" text-anchor="middle">${x.score}</text>`;
  }).join("");
  return `<svg viewBox="0 0 440 200" width="100%" role="img" aria-label="${esc(t("score"))}">
    <defs><linearGradient id="barg" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" style="stop-color:var(--accent2)"/><stop offset="1" style="stop-color:var(--accent)"/></linearGradient></defs>
    <line x1="8" y1="180" x2="432" y2="180" stroke="var(--line)"/>${bars}</svg>`;
}


async function dashView() {
  if (state.user.role === "admin") return adminDash();
  if (state.user.role === "trainer") return trainerDash();
  return athleteDash();
}


async function athleteDash() {
  const [st, sess, plans, coaches] = await Promise.all([api("/stats"), api("/sessions?limit=20"),
    api("/plans"), api("/coach")]);
  const chart = sess.slice(0, 12).reverse();
  const plan = plans[0];
  const nores = `<p class="muted">${t("nores")}</p>`;
  const coach = coaches[0];
  const { streak, week } = streakInfo(sess);
  $("v").innerHTML = `
    <section class="hero">
      <div><p class="kicker">${greeting()}</p><h1>${esc(state.user.name)}</h1>
        <p class="kicker">${t("sess")}: <b class="num">${st.sessions}</b> · ${t("totalReps")}: <b class="num">${st.total_reps}</b></p></div>
      <div class="ring" style="--p:${st.avg_score}"><div><b class="num">${st.avg_score}</b><span>${t("avg")}</span></div></div>
    </section>
    <div class="stat-strip">
      <div class="stat"><span class="fire">🔥</span><b class="num">${streak}</b><small>${t("streak")}</small></div>
      <div class="stat"><b class="num">${week}</b><small>${t("thisWeek")}</small></div>
      <div class="stat"><b class="num">${st.total_reps}</b><small>${t("totalReps")}</small></div>
    </div>
    <div class="quick">
      <button class="qcard" data-act="go" data-view="analyze"><b>${t("quickTrain")}</b><span>◎</span></button>
      <button class="qcard" data-act="go" data-view="coach"><b>${t("quickCoach")}</b><span>✉</span></button>
      <button class="qcard" data-act="go" data-view="search"><b>${t("quickSearch")}</b><span>⌕</span></button>
    </div>
    <section class="card">
      <h3>${t("todayPlan")}</h3>
      ${plan ? `<h2>${esc(plan.title)}</h2>
        ${plan.items.map(i => `<button class="row-item planrow" data-act="startPlan" data-id="${i.exercise_id}">
          <span>${esc(exName(i.exercise_name))}</span><span class="muted num">${esc(i.sets_reps)} ›</span></button>`).join("")}
        <div class="mt"><button class="btn" data-act="startPlan" data-id="${plan.items[0].exercise_id}">${t("start")}</button></div>`
        : `<p class="muted">${t("noPlan")}</p>`}
      ${coach ? `<div class="row-item mt"><span>${t("trainerHint")}: <b>${esc(coach.name)}</b></span>
        <button class="btn ghost sm" data-act="go" data-view="coach">${t("chat")}</button></div>` : ""}
    </section>
    <section class="card"><h3>${t("score")}</h3>${chart.length ? barsSvg(chart) : nores}</section>
    <section class="card"><h3>${t("byExercise")}</h3>
      ${st.by_exercise.map(x => `<div class="row-item"><span>${esc(exName(x.name))}</span>
        <span class="muted num">${x.sessions} · ${x.avg_score}</span></div>`).join("") || nores}</section>
    <section class="card"><h3>${t("history")}</h3>
      ${sess.map(s => `<div class="row-item"><div><b>${esc(exName(s.exercise))}</b>
        <div class="muted small">${s.date} · ${esc(tipText(s.feedback))}</div></div>
        <span class="num">${s.exercise_code === "plank" ? s.hold_s + " s" : s.reps} · ${s.score}</span></div>`).join("") || nores}</section>`;
}


async function trainerDash() {
  const [athletes, plans, reqs] = await Promise.all([api("/athletes"), api("/plans"), api("/requests")]);
  const pending = reqs.filter(r => r.status === "pending");
  const count = id => plans.filter(p => p.athlete_id === id).length;
  $("v").innerHTML = `
    <header class="t-head">
      <div><h1>${t("welcome")}, ${esc(state.user.name)}</h1><p class="muted">${t("deskSub")}</p></div>
      <div class="t-kpis">
        <div><b class="num">${athletes.length}</b><span>${t("athletes")}</span></div>
        <div><b class="num">${pending.length}</b><span>${t("incoming")}</span></div>
        <div><b class="num">${plans.length}</b><span>${t("plans")}</span></div>
      </div>
    </header>
    <div class="t-two">
      <section class="card"><h3>${t("myAthletes")}</h3>
        ${athletes.map(a => `<div class="row-item"><b>${esc(a.name)}</b><span class="tag num">${count(a.id)} ${t("plans").toLowerCase()}</span></div>`).join("") || `<p class="muted">${t("noAthletes")}</p>`}
      </section>
      <section class="card"><h3>${t("recentPlans")}</h3>
        ${plans.slice(0, 6).map(p => `<div class="row-item"><div><b>${esc(p.title)}</b>
          <div class="muted small">${p.items.map(i => esc(exName(i.exercise_name))).join(", ")}</div></div></div>`).join("") || `<p class="muted">${t("nores")}</p>`}
        <div class="mt"><button class="btn ghost" data-act="go" data-view="plans">${t("openBoard")}</button></div>
      </section>
    </div>`;
}


async function adminDash() {
  const [ov, health] = await Promise.all([api("/admin/overview"), api("/health").catch(() => ({ ok: false }))]);
  const max = Math.max(1, ...Object.values(ov.by_role));
  $("v").innerHTML = `
    <div class="kpis">
      <div class="kpi"><span>${t("users")}</span><b>${ov.users}</b></div>
      <div class="kpi"><span>${t("sess")}</span><b>${ov.sessions}</b></div>
      <div class="kpi"><span>${t("cvSessions")}</span><b>${ov.cv_sessions}</b></div>
      <div class="kpi"><span>${t("plans")}</span><b>${ov.plans}</b></div>
      <div class="kpi"><span>${t("exs")}</span><b>${ov.exercises}</b></div>
    </div>
    <div class="ad-two">
      <section class="panel"><h3>${t("byRole")}</h3>
        ${["athlete", "trainer", "admin"].map(r => `<div class="bar-row"><span>${roleLabel(r)}</span>
          <div class="bar"><i style="width:${(ov.by_role[r] || 0) / max * 100}%"></i></div>
          <b class="num">${ov.by_role[r] || 0}</b></div>`).join("")}
      </section>
      <section class="panel"><h3>${t("system")}</h3>
        <div class="row-item"><span>API</span><span class="${health.ok ? "ok" : "bad-txt"}">${health.ok ? "OK" : "DOWN"}</span></div>
        <div class="row-item"><span>PostgreSQL</span><span class="${health.ok ? "ok" : "bad-txt"}">${health.ok ? "OK" : "—"}</span></div>
      </section>
    </div>
    <section class="panel"><h3>${t("recentUsers")}</h3><div class="tw"><table>
      <tr><th>ID</th><th>${t("name")}</th><th>${t("email")}</th><th>${t("role")}</th><th>${t("date")}</th></tr>
      ${ov.recent.map(u => `<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
        <td>${roleLabel(u.role)}</td><td>${u.date}</td></tr>`).join("")}
    </table></div></section>`;
}



async function plansView() {
  const [plans, exs, athletes] = await Promise.all([api("/plans"), api("/exercises"), api("/athletes")]);
  const cols = athletes.map(a => {
    const mine = plans.filter(p => p.athlete_id === a.id);
    return `<div class="col">
      <header><b>${esc(a.name)}</b><span class="tag num">${mine.length}</span></header>
      ${mine.map(p => `<article class="pcard"><div><b>${esc(p.title)}</b>
        <div class="muted small">${p.items.map(i => esc(exName(i.exercise_name)) + " " + esc(i.sets_reps)).join(" · ")}</div></div>
        <button class="btn danger sm" data-act="delPlan" data-id="${p.id}">${t("del")}</button></article>`).join("")
        || `<p class="muted small">${t("nores")}</p>`}
    </div>`;
  }).join("");
  if (state.planFor && !athletes.find(a => a.id === state.planFor)) state.planFor = null;
  $("v").innerHTML = `<h1>${t("plans")}</h1>
    ${athletes.length ? `<section class="card"><div class="grid-form">
      <div><label>${t("title")}</label><input id="pt" maxlength="255"></div>
      <div><label>${t("pick")}</label><select id="pa">${athletes.map(a =>
        `<option value="${a.id}" ${a.id === state.planFor ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div>
      <div><label>${t("exercise")}</label><select id="pe">${exs.map(e =>
        `<option value="${e.id}">${esc(exName(e.name))}</option>`).join("")}</select></div>
      <div><label>${t("sets")}</label><input id="ps" value="3x12" maxlength="8"></div>
      <button class="btn" data-act="createPlan">${t("create")}</button>
    </div></section>` : `<p class="muted">${t("noAthletesPlan")}</p>`}
    <div class="board mt">${cols || `<p class="muted">${t("nores")}</p>`}</div>`;
}



async function searchView() {
  $("v").innerHTML = `<h1>${t("search")}</h1>
    <section class="card"><input id="sq" placeholder="${esc(t("searchPh"))}" value="${esc(state.searchQ)}" autocomplete="off">
    <div id="sres" class="mt"></div></section>`;
  await runSearch();
}


async function runSearch() {
  const q = state.searchQ.trim();
  if (!q) { if ($("sres")) $("sres").innerHTML = ""; return; }
  const r = await api("/search?q=" + encodeURIComponent(q));
  const hl = s => {
    const str = esc(s), i = str.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? str : str.slice(0, i) + "<mark>" + str.slice(i, i + q.length) + "</mark>" + str.slice(i + q.length);
  };
  const section = (title, rows) => rows.length
    ? `<section class="card"><h3>${title} · ${rows.length}</h3>${rows.join("")}</section>` : "";
  const trainerBtn = tr => tr.status === "accepted" ? `<span class="status accepted">${t("accepted")}</span>`
    : tr.status === "pending" ? `<span class="status pending">${t("pending")}</span>`
    : `<button class="btn sm" data-act="openReq" data-id="${tr.id}">${t("send_req")}</button>`;
  const html =
    section(t("exs"), r.exercises.map(e => `<div class="row-item"><span>${hl(exName(e.name))}
      <span class="tag">${esc(e.category)}</span></span>
      ${e.code ? `<button class="btn ghost sm" data-act="openEx" data-id="${e.id}">${t("openEx")}</button>` : ""}</div>`)) +
    section(t("trainers"), (r.trainers || []).map(tr => `<div class="row-item"><span>${hl(tr.name)}</span>${trainerBtn(tr)}</div>`)) +
    section(t("users"), r.users.map(u => `<div class="row-item"><span>${hl(u.name)}</span><span class="tag">${roleLabel(u.role)}</span></div>`)) +
    section(t("plans"), r.plans.map(p => `<div class="row-item"><span>${hl(p.title)}</span></div>`));
  if ($("sres")) $("sres").innerHTML = html || `<p class="muted">${t("nores")}</p>`;
}



async function profileView() {
  const u = state.user;
  $("v").innerHTML = `<h1>${t("profile")}</h1>
    <section class="card"><div class="grid-form two">
      <div><label>${t("name")}</label><input id="pn" value="${esc(u.name)}"></div>
      <div><label>${t("email")}</label><input value="${esc(u.email)}" disabled></div>
      <div><label>${t("goal")}</label><input id="pg" value="${esc(u.goal || "")}"></div>
      <div><label>${t("weight")}</label><input id="pw2" type="number" min="0" max="400" value="${u.weight || ""}"></div>
    </div>
    <div class="row mt"><button class="btn" data-act="saveProfile">${t("save")}</button>
      <button class="btn ghost" data-act="logout">${t("out")}</button></div></section>
    <section class="card mt"><h3>${t("changePw")}</h3>
      <div class="grid-form two">
        <div><label>${t("curPw")}</label><input id="cpw" type="password" autocomplete="current-password"></div>
        <div><label>${t("newPw")}</label><input id="npw" type="password" autocomplete="new-password" placeholder="${t("pwMin")}"></div>
      </div>
      <div class="row mt"><button class="btn" data-act="changePassword">${t("save")}</button></div>
    </section>`;
}


async function changePassword() {
  await api("/profile/password", { method: "POST", body: { current: $("cpw").value, new: $("npw").value } });
  toast(t("pwChanged"));
  $("cpw").value = "";
  $("npw").value = "";
}


async function saveProfile() {
  state.user = await api("/profile", { method: "PATCH", body: {
    name: $("pn").value.trim(), goal: $("pg").value.trim(), weight: parseInt($("pw2").value, 10) || 0 } });
  toast(t("saved"));
  render();
}


async function notifView() {
  const rows = await api("/notifications");
  const unread = rows.some(n => !n.is_read);
  $("v").innerHTML = `<h1>${t("notif")}</h1>
    <p><button class="btn ghost sm" data-act="readAll" ${unread ? "" : "disabled"}>${t("markRead")}</button></p>
    <section class="card">${rows.length
      ? rows.map(n => `<div class="msg ${n.is_read ? "" : "un"}">${esc(n.message)} <span class="muted small">${n.date}</span></div>`).join("")
      : `<p class="muted">${t("nores")}</p>`}</section>`;
}



const VIEWS = {
  dash: dashView, analyze: analyzeView, coach: coachView, search: searchView, profile: profileView,
  plans: plansView, athletes: athletesView, messages: messagesView, notif: notifView, admin: adminView,
};


const ACTIONS = {
  lang: d => setLang(d.lang),
  theme: () => { THEME = THEME === "dark" ? "light" : "dark"; localStorage.setItem("aft_theme", THEME); render(); },
  go: d => go(d.view),
  login: () => doLogin(),
  register: () => doRegister(),
  quick: d => { $("le").value = d.email; $("lp").value = d.pw; doLogin(); },
  logout: () => logout(),
  pickEx: d => { if (isWorkoutRunning()) return; state.exId = +d.id; render(); },
  guideTab: d => {
    document.querySelectorAll(".gpanel").forEach(p => { p.hidden = p.dataset.panel !== d.tab; });
    document.querySelectorAll(".tabs-guide button").forEach(b => b.classList.toggle("on", b.dataset.tab === d.tab));
    if (d.tab === "demo") renderDemo(); else stopDemo();
  },
  startAnalysis: () => startAnalysis(),
  stopAnalysis: () => stopAnalysis(true),
  demoToggle: () => {
    state.demoOn = !state.demoOn;
    if ($("demoBtn")) $("demoBtn").textContent = state.demoOn ? t("demoPause") : t("demoPlay");
    renderDemo();
  },
  openEx: d => { state.exId = +d.id; go("analyze"); },
  startPlan: d => { state.exId = +d.id; go("analyze"); },
  planReq: async d => {
    await api("/requests", { method: "POST", body: { trainer_id: +d.coach, kind: "plan", exercise_id: +d.id, message: "" } });
    toast(t("planSent"));
  },
  openReq: d => { state.reqOpen = +d.id; refreshView(); },
  closeReq: () => { state.reqOpen = null; refreshView(); },
  sendReq: async d => {
    await api("/requests", { method: "POST", body: { trainer_id: +d.id, kind: "join", message: $("reqMsg")?.value.trim() || "" } });
    state.reqOpen = null;
    toast(t("requestSent"));
    refreshView();
  },
  respond: async d => {
    await api(`/requests/${d.id}/respond`, { method: "POST", body: { accept: d.accept === "1" } });
    toast(t("respondOk"));
    refreshView();
  },
  chatWith: d => { state.chatWith = +d.id; if (state.view === "athletes") go("messages"); else refreshView(); },
  sendMsg: () => sendMsg(),
  planFor: d => { state.planFor = +d.id; go("plans"); },
  createPlan: async () => {
    const title = $("pt").value.trim();
    if (!title) return toast(t("titleReq"), "err");
    if (!$("pa").value) return toast(t("pickAthleteFirst"), "err");
    await api("/plans", { method: "POST", body: {
      athlete_id: +$("pa").value, title, exercise_id: +$("pe").value, sets_reps: $("ps").value.trim() } });
    toast(t("planCreated"));
    refreshView();
  },
  delPlan: async d => {
    if (!confirm(t("confirmDel"))) return;
    await api("/plans/" + d.id, { method: "DELETE" });
    refreshView();
  },
  saveProfile: () => saveProfile(),
  endCoaching: async d => {
    if (!confirm(t("confirmEnd"))) return;
    await api("/coaching/end", { method: "POST", body: { with_id: +d.id } });
    toast(t("coachingEnded"));
    refreshView();
  },
  cancelRequest: async d => {
    await api(`/requests/${d.id}`, { method: "DELETE" });
    toast(t("requestCancelled"));
    refreshView();
  },
  changePassword: () => changePassword(),
  readAll: async () => { await api("/notifications/read", { method: "POST" }); notifView(); },
  adminTab: d => { state.adminTab = d.tab; state.editId = null; state.exEditId = null; adminView(); },
  editUser: d => { state.editId = +d.id; adminView(); },
  cancelEdit: () => { state.editId = null; adminView(); },
  saveUser: () => saveUser(),
  delUser: d => delUser(d.id),
  editEx: d => { state.exEditId = +d.id; adminView(); },
  cancelExEdit: () => { state.exEditId = null; adminView(); },
  saveEx: () => saveEx(),
  delEx: d => delEx(d.id),
  sendNotif: () => sendNotif(),
};


document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled || !ACTIONS[el.dataset.act]) return;
  try { await ACTIONS[el.dataset.act](el.dataset); }
  catch (err) { toast(err.message, "err"); }
});


document.addEventListener("keydown", e => {
  const name = e.target.dataset?.enter;
  if (e.key === "Enter" && name && ACTIONS[name]) ACTIONS[name]();
});


document.addEventListener("input", e => {
  if (e.target.id !== "sq") return;
  state.searchQ = e.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runSearch().catch(() => {}), 200);
});


Object.assign(nav, { go, render, refreshView, refreshBadge });

boot();

