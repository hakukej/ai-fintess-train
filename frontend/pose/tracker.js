export const FRAME_ASPECT = 4 / 3;
const ok = p => !!p && (p.visibility ?? 1) > 0.5;
const RAD = Math.PI / 180;

export function angle(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
  const n = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (!n) return 180;
  return Math.acos(Math.min(1, Math.max(-1, (v1.x * v2.x + v1.y * v2.y) / n))) / RAD;
}

// Координаты MediaPipe нормализованы по сторонам кадра, поэтому переводим их
// в квадратные единицы (x * ширина/высота), иначе углы на кадре 4:3 или 16:9 искажаются.
export function toSquare(lm, aspect) {
  return lm.map(p => ({ x: p.x * aspect, y: p.y, visibility: p.visibility ?? 1 }));
}

function sideAngle(L, [a, b, c], [d, e, f], mode = "avg") {
  const vals = [];
  if (ok(L[a]) && ok(L[b]) && ok(L[c])) vals.push(angle(L[a], L[b], L[c]));
  if (ok(L[d]) && ok(L[e]) && ok(L[f])) vals.push(angle(L[d], L[e], L[f]));
  if (!vals.length) return null;
  return mode === "min" ? Math.min(...vals) : vals.reduce((x, y) => x + y, 0) / vals.length;
}

function torsoLean(L) {
  if (![11, 12, 23, 24].every(i => ok(L[i]))) return null;
  const s = { x: (L[11].x + L[12].x) / 2, y: (L[11].y + L[12].y) / 2 };
  const h = { x: (L[23].x + L[24].x) / 2, y: (L[23].y + L[24].y) / 2 };
  return Math.abs(Math.atan2(s.x - h.x, Math.abs(s.y - h.y))) / RAD;
}

const bodyLine = L => sideAngle(L, [11, 23, 27], [12, 24, 28]);

const MEASURE = {
  squat: L => ({ main: sideAngle(L, [23, 25, 27], [24, 26, 28]), aux: torsoLean(L) }),
  lunge: L => ({ main: sideAngle(L, [23, 25, 27], [24, 26, 28], "min"), aux: null }),
  pushup: L => ({ main: sideAngle(L, [11, 13, 15], [12, 14, 16]), aux: bodyLine(L) }),
  plank: L => ({ main: bodyLine(L), aux: null }),
};

// One Euro фильтр на каждую координату. В покое сильно гасит дрожание,
// при быстром движении почти не добавляет задержки (частота среза растёт со скоростью).
const smoothingAlpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff) / dt);

export class PoseSmoother {
  constructor({ minCutoff = 2.0, beta = 8.0, dCutoff = 1.0 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.state = null;
    this.lastMs = null;
  }

  apply(lm, tMs) {
    const dt = this.lastMs == null ? 1 / 30 : Math.max(1e-3, (tMs - this.lastMs) / 1000);
    this.lastMs = tMs;
    if (!this.state) {
      this.state = lm.map(p => ({ x: p.x, y: p.y, dx: 0, dy: 0, visibility: p.visibility ?? 0 }));
      return lm.map((p, i) => ({ ...p, x: this.state[i].x, y: this.state[i].y }));
    }
    this.state = lm.map((p, i) => {
      const q = this.state[i];
      if ((p.visibility ?? 0) < 0.3) return { ...q, visibility: p.visibility ?? 0 };
      const ad = smoothingAlpha(this.dCutoff, dt);
      const dx = q.dx + ad * ((p.x - q.x) / dt - q.dx);
      const dy = q.dy + ad * ((p.y - q.y) / dt - q.dy);
      const cutoff = this.minCutoff + this.beta * Math.hypot(dx, dy);
      const a = smoothingAlpha(cutoff, dt);
      return { x: q.x + a * (p.x - q.x), y: q.y + a * (p.y - q.y), dx, dy, visibility: p.visibility };
    });
    return this.state.map((q, i) => ({ x: q.x, y: q.y, visibility: lm[i].visibility ?? 1 }));
  }
}

const MIN_DOWN_MS = 250;   // короче — это шум, а не повтор
const HOLD_GRACE_MS = 400; // на планке кратковременный сход с позы не считается ошибкой

const lin = (x, good, bad) => Math.max(0, Math.min(100, 100 * (bad - x) / (bad - good)));

export const DEFS = {
  squat: {
    mode: "reps", down: 100, up: 160,
    score: r => 0.7 * lin(r.min, 90, 130) + 0.3 * lin(r.auxMax, 35, 60),
    tip: r => (r.auxMax > 35 ? "lean" : r.min > 110 ? "deeper" : "good"),
  },
  lunge: {
    mode: "reps", down: 100, up: 160,
    score: r => lin(r.min, 100, 130),
    tip: r => (r.min > 110 ? "deeper" : "good"),
  },
  pushup: {
    mode: "reps", down: 95, up: 155,
    score: r => 0.6 * lin(r.min, 90, 120) + 0.4 * lin(Math.max(180 - r.auxMin, r.auxMax - 180, 0), 10, 30),
    tip: r => (r.auxMin < 165 ? "hips_low" : r.auxMax > 195 ? "hips_high" : r.min > 105 ? "deeper" : "good"),
  },
  plank: { mode: "hold", good: [165, 195] },
};

export class Tracker {
  constructor(code) {
    if (!DEFS[code]) throw new Error("Unknown exercise: " + code);
    this.code = code;
    this.def = DEFS[code];
    this.measure = MEASURE[code];
    this.reps = 0;
    this.phase = "up";
    this.rep = null;
    this.repScores = [];
    this.tips = {};
    this.holdMs = 0;
    this.goodMs = 0;
    this.lastTip = "good";
    this.lastAngle = null;
    this.smoother = new PoseSmoother();
    this.clockMs = 0;
    this.downMs = 0;
    this.badMs = 0;
    this.badActive = false;
  }

  addTip(c) { this.tips[c] = (this.tips[c] || 0) + 1; }

  update(rawLm, dtMs = 0, aspect = FRAME_ASPECT) {
    this.clockMs += dtMs;
    const lm = this.smoother.apply(rawLm, this.clockMs);
    const m = this.measure(toSquare(lm, aspect));
    if (m.main == null) { this.lastTip = "notVisible"; return this.snapshot(); }
    this.lastAngle = m.main;
    const d = this.def;

    if (d.mode === "hold") this.updateHold(m.main, dtMs, d);
    else this.updateReps(m, dtMs, d);
    return this.snapshot();
  }

  updateHold(angleDeg, dtMs, d) {
    const inPos = angleDeg >= d.good[0] && angleDeg <= d.good[1];
    this.holdMs += dtMs;
    if (inPos) {
      this.goodMs += dtMs;
      this.badMs = 0;
      this.badActive = false;
      this.lastTip = "good";
      return;
    }
    this.badMs += dtMs;
    if (this.badMs < HOLD_GRACE_MS) return;
    this.lastTip = angleDeg < d.good[0] ? "hips_low" : "hips_high";
    if (!this.badActive) {
      this.addTip(this.lastTip);
      this.badActive = true;
    }
  }

  updateReps(m, dtMs, d) {
    if (this.phase === "up") {
      if (m.main < d.down) {
        this.phase = "down";
        this.downMs = 0;
        this.rep = { min: m.main, auxMin: m.aux ?? 180, auxMax: m.aux ?? 0 };
      }
      return;
    }

    this.downMs += dtMs;
    this.rep.min = Math.min(this.rep.min, m.main);
    if (m.aux != null) {
      this.rep.auxMin = Math.min(this.rep.auxMin, m.aux);
      this.rep.auxMax = Math.max(this.rep.auxMax, m.aux);
    }
    if (m.main <= d.up) return;

    this.phase = "up";
    const rep = this.rep;
    this.rep = null;
    if (this.downMs < MIN_DOWN_MS) return;
    this.reps++;
    this.repScores.push(Math.round(d.score(rep)));
    this.lastTip = d.tip(rep);
    this.addTip(this.lastTip);
  }

  snapshot() {
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    let score = null;
    if (this.def.mode === "hold") score = this.holdMs ? Math.round(100 * this.goodMs / this.holdMs) : null;
    else if (this.repScores.length) score = Math.round(avg(this.repScores));
    return {
      reps: this.reps,
      seconds: Math.round(this.holdMs / 1000),
      angle: this.lastAngle == null ? null : Math.round(this.lastAngle),
      tip: this.lastTip,
      score,
    };
  }

  summary() {
    const s = this.snapshot();
    const top = Object.entries(this.tips)
      .filter(([k]) => k !== "good" && k !== "notVisible")
      .sort((a, b) => b[1] - a[1])[0];
    return { reps: this.reps, seconds: s.seconds, score: s.score ?? 0, feedback: top ? top[0] : "good" };
  }
}
