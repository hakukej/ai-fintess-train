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
  }

  addTip(c) { this.tips[c] = (this.tips[c] || 0) + 1; }

  update(lm, dtMs = 0, aspect = FRAME_ASPECT) {
    const m = this.measure(toSquare(lm, aspect));
    if (m.main == null) { this.lastTip = "notVisible"; return this.snapshot(); }
    this.lastAngle = m.main;
    const d = this.def;

    if (d.mode === "hold") {
      const inPos = m.main >= d.good[0] && m.main <= d.good[1];
      this.holdMs += dtMs;
      if (inPos) {
        this.goodMs += dtMs;
        this.lastTip = "good";
      } else {
        this.lastTip = m.main < d.good[0] ? "hips_low" : "hips_high";
        this.addTip(this.lastTip);
      }
      return this.snapshot();
    }

    if (this.phase === "up") {
      if (m.main < d.down) {
        this.phase = "down";
        this.rep = { min: m.main, auxMin: m.aux ?? 180, auxMax: m.aux ?? 0 };
      }
    } else {
      this.rep.min = Math.min(this.rep.min, m.main);
      if (m.aux != null) {
        this.rep.auxMin = Math.min(this.rep.auxMin, m.aux);
        this.rep.auxMax = Math.max(this.rep.auxMax, m.aux);
      }
      if (m.main > d.up) {
        this.phase = "up";
        this.reps++;
        this.repScores.push(Math.round(d.score(this.rep)));
        this.lastTip = d.tip(this.rep);
        this.addTip(this.lastTip);
        this.rep = null;
      }
    }
    return this.snapshot();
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
