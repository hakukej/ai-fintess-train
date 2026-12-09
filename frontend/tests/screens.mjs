import { pathToFileURL } from "url";

// Прогоняет экраны выбранной роли (ROLE=athlete|trainer|admin) со стабами DOM и fetch.
const ROLE = process.env.ROLE || "athlete";
const root = new URL("../", import.meta.url).pathname;

const els = new Map();
const el = id => { if (!els.has(id)) els.set(id, { id, innerHTML: "", textContent: "", style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, value: "", hidden: false, disabled: false, className: "", getContext: () => ctx(), width: 640, height: 480, videoWidth: 0, readyState: 0, scrollTop: 0, scrollHeight: 0, clientHeight: 0, addEventListener() {}, focus() {} }); return els.get(id); };
const ctx = () => new Proxy({}, { get: (t, k) => (typeof k === "string" && /^(measureText)$/.test(k) ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { getElementById: id => el(id), addEventListener() {}, querySelectorAll: () => [], createElement: () => el("tmp"), body: { dataset: {}, appendChild() {} }, documentElement: { dataset: {}, style: {} }, hidden: false };
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.window = { matchMedia: () => ({ matches: false }), isSecureContext: false };
globalThis.alert = () => {}; globalThis.confirm = () => true;
globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
globalThis.performance = { now: () => Date.now() };

const user = { id: 1, name: "Test User", email: "t@x.kz", role: ROLE, language: "ru", goal: "", weight: 70 };
const responses = {
  "/auth/me": user,
  "/stats": { sessions: 2, avg_score: 70, total_reps: 10, by_exercise: [] },
  "/sessions": [{ id: 1, date: "2026-12-08", exercise: { en: "Squat", ru: "Приседания", kk: "x" }, exercise_code: "squat", reps: 5, score: 80, hold_s: 0, feedback: "good" }],
  "/exercises": [{ id: 1, name: { en: "Squat", ru: "Приседания", kk: "x" }, category: "Legs", muscle_group: "Quadriceps", code: "squat" }],
  "/plans": [{ id: 3, title: "Week A", athlete_id: 1, trainer_id: 2, items: [{ exercise_id: 1, exercise_name: { en: "Squat", ru: "Приседания", kk: "x" }, sets_reps: "3x12" }] }],
  "/coach": [{ id: 2, name: "Trainer" }],
  "/trainers": [{ id: 2, name: "Trainer", status: null }],
  "/requests": [],
  "/athletes": [{ id: 1, name: "Test User" }],
  "/notifications": [],
  "/messages/unread": { count: 0 },
  "/admin/overview": { users: 3, by_role: { athlete: 1, trainer: 1, admin: 1 }, sessions: 0, cv_sessions: 0, plans: 0, exercises: 1, recent: [] },
  "/admin/users": [{ id: 1, name: "A", email: "a@x", role: "admin" }],
  "/admin/exercises": [],
  "/admin/audit": [],
  "/health": { ok: true },
  "/search": { exercises: [], users: [], plans: [], trainers: [] },
};
globalThis.fetch = async (url) => {
  const path = url.replace(/^\/api/, "").split("?")[0];
  if (path === "/auth/me") return { ok: true, status: 200, json: async () => user };
  const body = responses[path] ?? [];
  return { ok: true, status: 200, json: async () => body };
};

const errors = [];
process.on("unhandledRejection", e => errors.push("unhandled: " + (e && e.message)));

const core = await import(pathToFileURL(root + "core.js"));
await import(pathToFileURL(root + "app.js"));
await new Promise(r => setTimeout(r, 50));

const views = {
  athlete: ["dash", "analyze", "coach", "search", "notif", "profile"],
  trainer: ["dash", "athletes", "plans", "messages", "search", "notif", "profile"],
  admin: ["dash", "admin", "search", "notif", "profile"],
}[ROLE];

let bad = 0;
for (const v of views) {
  core.state.view = v;
  core.nav.go(v);
  await new Promise(r => setTimeout(r, 30));
  const html = el("v").innerHTML || "";
  const ok = html.length > 0 && !html.includes('class="err"');
  if (!ok) { bad++; console.log("FAIL", ROLE, v, html.slice(0, 160)); } else console.log("ok  ", ROLE, v, html.length);
}
console.log(errors.length ? errors.join("\n") : "no runtime errors");
process.exit(bad || errors.length ? 1 : 0);
