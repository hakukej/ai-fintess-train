import { Tracker, angle, toSquare, FRAME_ASPECT } from "../pose/tracker.js";
import { poseFor, plankFor, referencePose, FLOOR } from "../pose/figure.js";

const RAD = Math.PI / 180;
const curve = (depth, p) => 170 - (170 - depth) * Math.sin(Math.PI * p);

function runReps(code, depths, aspect = FRAME_ASPECT, toCamera = null) {
  const tr = new Tracker(code);
  const stepMs = 40, repMs = 2400;
  depths.forEach(depth => {
    for (let t = 0; t < repMs; t += stepMs) {
      let lm = poseFor(code, curve(depth, t / repMs));
      if (toCamera) lm = toCamera(lm);
      tr.update(lm, stepMs, aspect);
    }
  });
  return tr.summary();
}

const kneeAngle = lm => { const s = toSquare(lm, FRAME_ASPECT); return angle(s[24], s[26], s[28]); };

const checks = [];
const check = (name, ok) => checks.push({ name, ok: !!ok });

check("squat: 5 reps", runReps("squat", [88, 96, 92, 85, 94]).reps === 5);
check("pushup: 5 reps", runReps("pushup", [85, 90, 88, 92, 86], FRAME_ASPECT).reps === 5);
check("lunge: 5 reps", runReps("lunge", [92, 96, 90, 94, 93]).reps === 5);

const holdTracker = new Tracker("plank");
for (let t = 0; t <= 20000; t += 40) holdTracker.update(plankFor(176 + 6 * Math.sin(t / 1500)), 40);
check("plank: 19+ s held in good form", holdTracker.summary().seconds >= 19);

for (const depth of [88, 100, 120, 150]) {
  const got = kneeAngle(poseFor("squat", depth));
  check(`squat knee angle exact at ${depth}°`, Math.abs(got - depth) < 0.5);
}

const cam169 = lm => lm.map(p => ({ ...p, x: (p.x * FRAME_ASPECT) / (16 / 9) }));
check("16:9 camera: 5 squat reps", runReps("squat", [88, 96, 92, 85, 94], 16 / 9, cam169).reps === 5);

const demo = new Tracker("squat");
for (let t = 0; t <= 10000; t += 40) demo.update(referencePose("squat", t), 40);
check("reference squat counts reps with good form", demo.reps >= 2 && demo.summary().feedback === "good");

const inFrame = lm => lm.every(p => p.x >= -0.05 && p.x <= 1.05 && p.y >= -0.05 && p.y <= 1.05);
check("squat inside frame", inFrame(poseFor("squat", 88)));
check("lunge inside frame", inFrame(poseFor("lunge", 90)));
check("pushup inside frame", inFrame(poseFor("pushup", 90)));
check("plank inside frame", inFrame(plankFor(180)));

const feet = lm => Math.abs(lm[28].y - FLOOR) < 0.01 && Math.abs(lm[27].y - FLOOR) < 0.01;
check("squat ankles on the floor", feet(poseFor("squat", 90)));

function seeded(seed) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296 - 0.5;
  };
}

const jitter = (lm, rnd, amp) => lm.map(p => ({ ...p, x: p.x + rnd() * amp, y: p.y + rnd() * amp }));

function runNoisy(code, depths, amp) {
  const rnd = seeded(7);
  const tr = new Tracker(code);
  for (const depth of depths) {
    for (let t = 0; t < 2400; t += 40) tr.update(jitter(poseFor(code, curve(depth, t / 2400)), rnd, amp), 40, FRAME_ASPECT);
  }
  return tr.summary();
}

check("squat with 1.5% jitter: still 5 reps", runNoisy("squat", [88, 96, 92, 85, 94], 0.015).reps === 5);
check("pushup with 1.5% jitter: still 5 reps", runNoisy("pushup", [85, 90, 88, 92, 86], 0.015).reps === 5);

const flicker = new Tracker("plank");
for (let t = 0; t <= 10000; t += 40) {
  const line = t % 3000 < 160 ? 150 : 178;
  flicker.update(plankFor(line), 40);
}
check("plank: 160 ms dips are not counted as hip errors", flicker.summary().feedback === "good");

const headIn = lm => lm[0].x >= 0.02 && lm[0].x <= 0.98 && lm[0].y >= 0.02;
check("plank head inside frame", headIn(plankFor(180)));
check("pushup head inside frame", headIn(poseFor("pushup", 90)));

let failed = 0;
for (const c of checks) {
  console.log(`${c.ok ? "ok  " : "FAIL"} ${c.name}`);
  if (!c.ok) failed++;
}
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log("all checks passed");
