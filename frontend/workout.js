import { $, api, esc, exName, lang, nav, state, t, tipText, toast } from "./core.js";
import { getGuide, MUSCLE_NAME } from "./guide.js";
import { FRAME_ASPECT, Tracker } from "./pose/tracker.js";
import { drawFigure, referencePose } from "./pose/figure.js";
import { loadModel, openCamera, stopStream } from "./pose/camera.js";

const JOINT = { squat: [24, 26, 28], lunge: [24, 26, 28], pushup: [12, 14, 16], plank: [12, 24, 28] };

const COUNTDOWN_MS = 3000;



let CV = null;

let landmarkerPromise = null;

const SIL = `<circle cx="60" cy="22" r="14" class="sil"/>
  <rect x="46" y="56" width="28" height="92" rx="12" class="sil"/>
  <rect x="14" y="58" width="14" height="112" rx="7" class="sil"/>
  <rect x="92" y="58" width="14" height="112" rx="7" class="sil"/>
  <rect x="40" y="140" width="18" height="112" rx="8" class="sil"/>
  <rect x="62" y="140" width="18" height="112" rx="8" class="sil"/>`;

const FRONT = [
  ["shoulders", `<ellipse cx="33" cy="62" rx="11" ry="9"/><ellipse cx="87" cy="62" rx="11" ry="9"/>`],
  ["chest", `<ellipse cx="60" cy="84" rx="23" ry="12"/>`],
  ["triceps", `<rect x="14" y="74" width="14" height="46" rx="6"/><rect x="92" y="74" width="14" height="46" rx="6"/>`],
  ["abs", `<rect x="50" y="100" width="20" height="36" rx="6"/>`],
  ["quads", `<rect x="42" y="142" width="16" height="52" rx="7"/><rect x="62" y="142" width="16" height="52" rx="7"/>`],
  ["calves", `<rect x="43" y="200" width="13" height="42" rx="6"/><rect x="64" y="200" width="13" height="42" rx="6"/>`],
];

const BACK = [
  ["shoulders", `<ellipse cx="33" cy="62" rx="11" ry="9"/><ellipse cx="87" cy="62" rx="11" ry="9"/>`],
  ["triceps", `<rect x="14" y="74" width="14" height="46" rx="6"/><rect x="92" y="74" width="14" height="46" rx="6"/>`],
  ["lowerback", `<rect x="52" y="110" width="16" height="24" rx="6"/>`],
  ["glutes", `<ellipse cx="60" cy="148" rx="22" ry="12"/>`],
  ["hamstrings", `<rect x="42" y="162" width="16" height="44" rx="7"/><rect x="62" y="162" width="16" height="44" rx="7"/>`],
  ["calves", `<rect x="43" y="200" width="13" height="42" rx="6"/><rect x="64" y="200" width="13" height="42" rx="6"/>`],
];


function bodySvg(view, prim, sec) {
  const cls = m => (prim.includes(m) ? "m p" : sec.includes(m) ? "m s" : "m");
  const regions = view === "front" ? FRONT : BACK;
  return `<svg class="figure" viewBox="0 0 120 260" role="img" aria-label="${view}">${SIL}
    ${regions.map(([m, shapes]) => `<g class="${cls(m)}" data-m="${m}">${shapes}</g>`).join("")}</svg>`;
}


export async function analyzeView() {
  if (!state.exercises) state.exercises = (await api("/exercises")).filter(e => e.code);
  const exs = state.exercises;
  if (!exs.length) { $("v").innerHTML = `<p class="muted">${t("noCv")}</p>`; return; }
  if (!exs.find(e => e.id === state.exId)) state.exId = exs[0].id;
  const ex = exs.find(e => e.id === state.exId);
  const g = getGuide(ex.code, lang());
  const lock = CV ? "disabled" : "";

  const [plans, coaches] = await Promise.all([api("/plans").catch(() => []), api("/coach").catch(() => [])]);
  const item = plans.flatMap(p => p.items).find(i => i.exercise_id === ex.id);
  if (item) {
    const [sets, reps] = item.sets_reps.split("x").map(Number);
    state.goal = { exId: ex.id, total: sets * reps, text: `${sets} × ${reps}${ex.code === "plank" ? " s" : ""}` };
  } else state.goal = null;

  $("v").innerHTML = `
    <div class="chips mt">${exs.map(e => `<button class="chip ${e.id === ex.id ? "on" : ""}" ${lock}
      data-act="pickEx" data-id="${e.id}">${esc(exName(e.name))}</button>`).join("")}</div>
    <section class="card guide mt">
      <div class="guide-title"><h2>${esc(exName(ex.name))}</h2>
        ${state.goal?.exId === ex.id ? `<span class="tag p">${t("goal")}: ${esc(state.goal.text)}</span>` : ""}</div>
      <p class="purpose">${esc(g.purpose)}</p>
      <div class="seg tabs-guide">
        <button class="on" data-act="guideTab" data-tab="how">${t("tabHow")}</button>
        <button data-act="guideTab" data-tab="muscles">${t("tabMuscles")}</button>
        <button data-act="guideTab" data-tab="demo">${t("tabDemo")}</button>
      </div>
      <div class="gpanel mt" data-panel="how">
        <ol class="steps">${g.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
        <h3 class="mt">${t("mistakes")}</h3>
        <ul class="mistakes">${g.mistakes.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
      </div>
      <div class="gpanel mt" data-panel="muscles" hidden>
        <div class="figs">${bodySvg("front", g.primary, g.secondary)}${bodySvg("back", g.primary, g.secondary)}</div>
        <div class="legend"><span class="lg p"></span>${t("primary")} <span class="lg s"></span>${t("secondary")}</div>
        <div class="muscle-tags">
          ${g.primary.map(m => `<span class="tag p">${esc(MUSCLE_NAME[m][lang()])}</span>`).join("")}
          ${g.secondary.map(m => `<span class="tag s">${esc(MUSCLE_NAME[m][lang()])}</span>`).join("")}
        </div>
      </div>
      <div class="gpanel demo-box mt" data-panel="demo" hidden id="demoWrap">
        <div class="demo-head"><h3>${t("demoLabel")}</h3>
          <button class="btn ghost sm" id="demoBtn" data-act="demoToggle">${state.demoOn ? t("demoPause") : t("demoPlay")}</button></div>
        <canvas id="demo" width="640" height="480"></canvas>
      </div>
      ${coaches.length ? `<div class="row mt"><button class="btn ghost sm" data-act="planReq" data-id="${ex.id}" data-coach="${coaches[0].id}">${t("askPlan")}</button></div>` : ""}
    </section>
    <section class="card mt session">
      <div class="stage" id="stage">
        <video id="vid" playsinline muted></video>
        <canvas id="cv" width="640" height="480"></canvas>
        <div class="placeholder" id="ph">${t("ready")}</div>
      </div>
      <div class="progress mt"><i id="progBar"></i></div>
      <p id="astatus" class="muted small mt">${t("camNote")}</p>
      <div class="metrics">
        <div><span>${t("angle")}</span><b id="mAngle">—</b></div>
        <div><span id="lblCount">${ex.code === "plank" ? t("seconds") : t("reps")}</span><b id="mCount">0</b></div>
        <div><span>${t("score")}</span><b id="mScore">—</b></div>
      </div>
      <div class="rep-chips" id="repChips"></div>
      <div class="fb" id="fb">${t("pressStart")}</div>
      <div class="row mt">
        <button class="btn" id="btnStart" data-act="startAnalysis">${t("start")}</button>
        <button class="btn ghost" id="btnStop" data-act="stopAnalysis" disabled>${t("stop")}</button>
      </div>
    </section>`;
  state.demoCode = ex.code;
  renderDemo();
}


export function renderDemo() {
  stopDemo();
  const c = $("demo");
  if (!c || !state.demoCode) return;
  if (state.demoOn) startDemo(state.demoCode);
  else drawFigure(c, referencePose(state.demoCode, 1600), { tone: "good", joint: JOINT[state.demoCode] });
}


function startDemo(code) {
  stopDemo();
  const t0 = performance.now();
  const loop = ts => {
    const c = $("demo");
    if (!c || !state.demoOn) { state.demoRaf = 0; return; }
    drawFigure(c, referencePose(code, ts - t0), { tone: "good", joint: JOINT[code] });
    state.demoRaf = requestAnimationFrame(loop);
  };
  state.demoRaf = requestAnimationFrame(loop);
}


export function stopDemo() {
  if (state.demoRaf) cancelAnimationFrame(state.demoRaf);
  state.demoRaf = 0;
}


const status = msg => { const el = $("astatus"); if (el) el.textContent = msg; };


function getLandmarker() {
  landmarkerPromise ??= loadModel().catch(e => { landmarkerPromise = null; throw e; });
  return landmarkerPromise;
}


function setButtons(running) {
  if ($("btnStart")) $("btnStart").disabled = running;
  if ($("btnStop")) $("btnStop").disabled = !running;
  if ($("btnStop")) $("btnStop").classList.toggle("ghost", !running);
}


export async function startAnalysis() {
  if (CV) return;
  const ex = state.exercises?.find(e => e.id === state.exId);
  if (!ex) return;
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    toast(t("needHttps"), "err");
    return;
  }
  state.demoOn = false;
  stopDemo();
  if ($("demoWrap")) $("demoWrap").style.display = "none";

  const s = {
    code: ex.code, exId: ex.id, tracker: new Tracker(ex.code), raf: 0, stream: null,
    landmarker: null, t0: 0, last: 0,
    goal: state.goal?.exId === ex.id ? state.goal.total : null,
  };
  CV = s;
  setButtons(true);
  if ($("ph")) $("ph").style.display = "none";
  if ($("lblCount")) $("lblCount").textContent = ex.code === "plank" ? t("seconds") : t("reps");

  try {
    status(t("modelLoading"));
    s.landmarker = await getLandmarker();
    if (CV !== s) return;
    s.stream = await openCamera($("vid"));
    if (CV !== s) { stopStream(s.stream); return; }
    $("vid").style.display = "block";
    status(t("camNote"));
  } catch {
    if (CV !== s) return;
    toast(t("camFail"), "err");
    stopAnalysis(false);
    return;
  }

  s.t0 = performance.now() + COUNTDOWN_MS;
  s.raf = requestAnimationFrame(frame);
}


function frame(ts) {
  const s = CV;
  if (!s) return;
  const vid = $("vid"), canvas = $("cv");
  if (!canvas) { stopAnalysis(false); return; }
  if (vid.videoWidth && canvas.width !== vid.videoWidth) {
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    $("stage").style.aspectRatio = `${vid.videoWidth} / ${vid.videoHeight}`;
  }
  const aspect = vid.videoWidth ? vid.videoWidth / vid.videoHeight : FRAME_ASPECT;
  const lm = vid.readyState >= 2 ? s.landmarker.detectForVideo(vid, ts).landmarks?.[0] ?? null : null;
  const dt = s.last ? ts - s.last : 0;
  s.last = ts;

  const left = s.t0 - ts;
  if (left > 0) {
    drawFigure(canvas, lm, { aspect, mirror: true, joint: JOINT[s.code], big: String(Math.ceil(left / 1000)) });
    s.raf = requestAnimationFrame(frame);
    return;
  }

  const snap = lm ? s.tracker.update(lm, dt, aspect) : { ...s.tracker.snapshot(), tip: "notVisible" };
  const tone = !lm ? "neutral" : snap.tip === "good" ? "good" : "bad";
  drawFigure(canvas, lm, {
    aspect, mirror: true, tone, joint: JOINT[s.code],
    top: s.code === "plank" ? `${snap.seconds} s` : `${snap.reps}${s.goal ? " / " + s.goal : ""}`,
    bottom: tipText(snap.tip),
  });
  showMetrics(snap);
  s.raf = requestAnimationFrame(frame);
}


function showMetrics(snap) {
  if (!$("mAngle")) return;
  const plank = CV?.code === "plank";
  const cur = plank ? snap.seconds : snap.reps;
  $("mAngle").textContent = snap.angle ?? "—";
  $("mCount").textContent = cur;
  $("mScore").textContent = snap.score ?? "—";
  const fb = $("fb");
  fb.textContent = tipText(snap.tip);
  fb.className = "fb" + (snap.tip === "good" || snap.tip === undefined ? "" : " bad");
  if (CV?.goal) $("progBar").style.width = Math.min(100, cur / CV.goal * 100) + "%";
  if (CV && !plank) {
    $("repChips").innerHTML = CV.tracker.repScores.slice(-12).map(sc =>
      `<span class="rep-chip ${sc >= 85 ? "g" : sc >= 65 ? "y" : "r"}">${sc}</span>`).join("");
  }
}


export async function stopAnalysis(commit) {
  const s = CV;
  if (!s) return;
  CV = null;
  cancelAnimationFrame(s.raf);
  stopStream(s.stream);
  if ($("vid")) $("vid").style.display = "none";
  setButtons(false);
  const sum = s.tracker.summary();
  const hasResult = sum.reps > 0 || sum.seconds > 0;
  if (!commit || !hasResult) return;
  try {
    await api("/sessions", { method: "POST", body: {
      exercise_id: s.exId, reps: sum.reps, score: Math.round(sum.score),
      feedback: sum.feedback, hold_s: sum.seconds } });
    toast(`${t("saved")}: ${s.code === "plank" ? sum.seconds + " s" : sum.reps + " " + t("reps").toLowerCase()}, ${t("score").toLowerCase()} ${Math.round(sum.score)}`);
  } catch (e) { toast(e.message, "err"); }
  nav.go("dash");
}



export const isWorkoutRunning = () => CV !== null;
