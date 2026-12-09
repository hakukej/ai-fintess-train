import { FRAME_ASPECT, angle, toSquare } from "./tracker.js";

export { FRAME_ASPECT };
export const FLOOR = 0.86;

const LEG = 0.2, ARM = 0.14, TORSO = 0.3, RAD = Math.PI / 180;
const BONES_FAR = [[11, 13], [13, 15], [23, 25], [25, 27]];
const BONES_NEAR = [[12, 14], [14, 16], [24, 26], [26, 28]];
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const NEAR = { sh: 12, el: 14, wr: 16, hp: 24, kn: 26, an: 28, toe: 32, heel: 30 };
const FAR = { sh: 11, el: 13, wr: 15, hp: 23, kn: 25, an: 27, toe: 31, heel: 29 };

const v = (x, y) => ({ x, y });
const add = (p, q) => v(p.x + q.x, p.y + q.y);
const sub = (p, q) => v(p.x - q.x, p.y - q.y);
const mul = (p, k) => v(p.x * k, p.y * k);
const mid = (p, q) => v((p.x + q.x) / 2, (p.y + q.y) / 2);
const size = p => Math.hypot(p.x, p.y);
const unit = p => mul(p, 1 / size(p));

// Колено — вершина равнобедренного треугольника с костями LEG, изгиб всегда вперёд.
function knee(H, A) {
  const d = Math.min(size(sub(A, H)), 2 * LEG - 1e-6);
  const dir = unit(sub(A, H));
  let perp = v(-dir.y, dir.x);
  if (perp.x < 0) perp = mul(perp, -1);
  return add(mid(H, A), mul(perp, Math.sqrt(LEG * LEG - (d / 2) ** 2)));
}

// Бедро: угол в колене равен th. Чем глубже присед, тем сильнее таз уходит назад.
function legs(th, A) {
  const D = 2 * LEG * Math.sin(th * RAD / 2);
  const phi = 0.25 * (170 - th) * RAD;
  const H = add(A, mul(v(-Math.sin(phi), -Math.cos(phi)), D));
  return { H, K: knee(H, A) };
}

function torso(H, lean) {
  const dir = v(Math.sin(lean * RAD), -Math.cos(lean * RAD));
  const S = add(H, mul(dir, TORSO));
  return { S, N: add(S, mul(dir, HEAD_OFFSET)) };
}

function foot(A) {
  return { toe: add(A, v(0.07, 0)), heel: add(A, v(-0.03, 0)) };
}

function squat(th) {
  const A = v(0.46, FLOOR);
  const { H, K } = legs(th, A);
  const { S, N } = torso(H, 0.25 * (170 - th));
  const near = { sh: S, nose: N, el: add(S, v(0.13, 0.03)), wr: add(S, v(0.26, 0.05)),
                 hp: H, kn: K, an: A, ...foot(A) };
  return { near };
}

function lunge(th) {
  const A = v(0.56, FLOOR);
  const { H, K } = legs(th, A);
  const Ab = v(0.3, FLOOR);
  const { S, N } = torso(H, 4);
  const arms = { el: add(S, v(0.02, 0.14)), wr: add(S, v(0.04, 0.28)) };
  const front = { sh: S, nose: N, ...arms, hp: H, kn: K, an: A, ...foot(A) };
  const back = { ...front, kn: knee(H, Ab), an: Ab, ...foot(Ab) };
  return { near: front, far: back };
}

function bodyLine(sh, an, line) {
  const w = sub(an, sh), c = size(w) / 2, m = mid(sh, an);
  let perp = unit(v(-w.y, w.x));
  if (perp.y < 0) perp = mul(perp, -1);
  const hp = add(m, mul(perp, c / Math.tan(line * RAD / 2)));
  return { hp, kn: mid(hp, an), an, ...foot(an) };
}

const HEAD_OFFSET = 0.095;

function headAlong(sh, hp) {
  return add(sh, mul(unit(sub(sh, hp)), HEAD_OFFSET));
}

function pushup(th, line = 180) {
  const wr = v(0.3, FLOOR);
  const D = 2 * ARM * Math.sin(th * RAD / 2);
  const sh = v(wr.x, wr.y - D);
  const el = add(mid(sh, wr), v(-Math.sqrt(Math.max(0, ARM * ARM - (D / 2) ** 2)), 0));
  const body = bodyLine(sh, v(0.94, FLOOR), line);
  return { near: { sh, el, wr, nose: headAlong(sh, body.hp), ...body } };
}

function plank(line) {
  const sh = v(0.3, FLOOR - 0.14), el = v(0.3, FLOOR), wr = v(0.44, FLOOR);
  const body = bodyLine(sh, v(1.0, FLOOR), line);
  return { near: { sh, el, wr, nose: headAlong(sh, body.hp), ...body } };
}

function toLandmarks({ near, far = near }) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  const put = (map, pts, dx) => {
    for (const key in map) {
      const p = pts[key];
      if (p) lm[map[key]] = { x: p.x + dx, y: p.y, visibility: 1 };
    }
  };
  put(NEAR, near, 0);
  put(FAR, far, -0.012);
  lm[0] = { x: near.nose.x, y: near.nose.y, visibility: 1 };
  return lm.map(p => ({ ...p, x: p.x / FRAME_ASPECT }));
}

export function poseFor(code, th) {
  if (code === "lunge") return toLandmarks(lunge(th));
  if (code === "pushup") return toLandmarks(pushup(th));
  return toLandmarks(squat(th));
}

export function plankFor(line) {
  return toLandmarks(plank(line));
}

export function referencePose(code, tMs) {
  if (code === "plank") return plankFor(180 + 2 * Math.sin(tMs / 1200));
  const p = (tMs % 3200) / 3200;
  return poseFor(code, 170 - 80 * Math.sin(Math.PI * p));
}

function pill(g, x, y, text, color, size) {
  g.font = `600 ${size}px system-ui, sans-serif`;
  const w = g.measureText(text).width + size * 1.2, h = size * 1.9;
  g.fillStyle = "rgba(10,6,7,.72)";
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, h / 2);
  else g.rect(x, y, w, h);
  g.fill();
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, x + size * 0.6, y + h / 2);
  g.textBaseline = "alphabetic";
  return w;
}

const isVisible = p => !!p && (p.visibility ?? 1) > 0.5;

export function drawFigure(canvas, lm, opts = {}) {
  const {
    tone = "neutral", joint = null, big = null, top = null, bottom = null,
    mirror = false, aspect = canvas.width / canvas.height,
  } = opts;
  const g = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  g.clearRect(0, 0, W, H);

  g.strokeStyle = "rgba(255,255,255,.14)";
  g.lineWidth = 2;
  g.setLineDash([8, 10]);
  g.beginPath();
  g.moveTo(0, FLOOR * H);
  g.lineTo(W, FLOOR * H);
  g.stroke();
  g.setLineDash([]);

  const main = tone === "good" ? "#3fbf86" : tone === "bad" ? "#e0625f" : "#f4ece8";
  let value = null;

  if (lm) {
    const P = i => v((mirror ? 1 - lm[i].x : lm[i].x) * W, lm[i].y * H);
    const vis = i => isVisible(lm[i]);

    const seg = (a, b, w, color) => {
      if (!vis(a) || !vis(b)) return;
      const p = P(a), q = P(b);
      g.strokeStyle = color; g.lineWidth = w; g.lineCap = "round";
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
    };
    BONES_FAR.forEach(([a, b]) => seg(a, b, H * 0.026, "rgba(244,236,232,.3)"));

    if (vis(11) && vis(12) && vis(23) && vis(24)) {
      const s = mid(P(11), P(12)), h = mid(P(23), P(24));
      g.strokeStyle = "rgba(244,236,232,.85)"; g.lineWidth = H * 0.08; g.lineCap = "round";
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(h.x, h.y); g.stroke();
    }
    BONES_NEAR.forEach(([a, b]) => seg(a, b, H * 0.034, main));

    if (vis(0) && vis(11) && vis(12)) {
      const n = P(0), s = mid(P(11), P(12));
      g.strokeStyle = "rgba(244,236,232,.85)"; g.lineWidth = H * 0.03; g.lineCap = "round";
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(n.x, n.y); g.stroke();
      g.fillStyle = "rgba(244,236,232,.95)";
      g.beginPath(); g.arc(n.x, n.y, H * 0.05, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = main;
    for (const i of JOINTS) {
      if (!vis(i)) continue;
      const p = P(i);
      g.beginPath(); g.arc(p.x, p.y, H * 0.016, 0, Math.PI * 2); g.fill();
    }

    if (joint) {
      const [a, b, c] = joint;
      if (vis(a) && vis(b) && vis(c)) {
        const sq = toSquare(lm, aspect);
        value = Math.round(angle(sq[a], sq[b], sq[c]));
        const pb = P(b);
        const a1 = Math.atan2(P(a).y - pb.y, P(a).x - pb.x);
        const a2 = Math.atan2(P(c).y - pb.y, P(c).x - pb.x);
        g.strokeStyle = main; g.lineWidth = 3;
        g.beginPath(); g.arc(pb.x, pb.y, H * 0.075, a1, a2, Math.abs(a2 - a1) > Math.PI); g.stroke();
        g.fillStyle = main;
        g.font = `700 ${Math.round(H * 0.05)}px system-ui, sans-serif`;
        g.fillText(`${value}°`, pb.x + H * 0.09, pb.y + H * 0.02);
      }
    }
  }

  if (top) pill(g, H * 0.03, H * 0.03, top, "#f4ece8", Math.round(H * 0.045));
  if (bottom) {
    g.font = `600 ${Math.round(H * 0.045)}px system-ui, sans-serif`;
    const w = g.measureText(bottom).width + H * 0.06;
    pill(g, (W - w) / 2, H * 0.9, bottom, main, Math.round(H * 0.045));
  }
  if (big) {
    g.fillStyle = "rgba(10,6,7,.55)";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#f4ece8";
    g.textAlign = "center";
    g.font = `800 ${Math.round(H * 0.42)}px system-ui, sans-serif`;
    g.fillText(big, W / 2, H * 0.55);
    g.textAlign = "left";
  }
  return value;
}
