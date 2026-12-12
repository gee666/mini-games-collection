// The girl, drawn fresh every frame.
//
// She is a small jointed figure in three dimensions: x to her right, y up,
// z ahead of her. A pose is a list of angles (hips, knees, shoulders, elbows,
// the lean of her back) and poses blend into one another. The joints are then
// looked at from behind and above, the way the whole game is, so a foot kicked
// back comes towards us and down the screen and a knee driven forward goes up
// it and is hidden by her body, without any of that being drawn by hand.
//
//   run     a real running stride, one leg half a turn behind the other
//   leap    up: one knee leads, arms thrown up. Coming down: legs reach for the ground
//   slide   flat on her front over the grass, arms out ahead, boots trailing
//   fall    knocked back off what she hit, she lands flat on her back, legs in the air
//
// drawGirl(g, p) draws her with the ground under her at the origin, in paces,
// up being negative y on the canvas. It returns where her head is, so the
// stars can circle it.
//
//   u       where she is in her stride, 0..1 (two steps)
//   reach   set in the air instead: 1 rising .. -1 falling
//   duck    0 running .. 1 sliding
//   lean    roll into a turn, radians
//   fly     true while the seed carries her: she hangs from it by both hands
//   hairX   her hair swung to one side, hairUp thrown up, both from springs
//   hit     seconds since she ran into something; wet: it was the brook
//   squash  1, or less just after landing

import { brushes, scarf } from './characters.js?v=23d05b01';
import { TAU } from './paint.js?v=23d05b01';

const SKIN = '#f2c9a5', SKIN2 = '#dba888', DRESS = '#23707b', DRESS2 = '#234c58', HAIR = '#be4d29', HAIR2 = '#f0954a', LEG = '#3d5868', BOOT = '#5b4034', SOLE = '#ecd9b6', CREAM = '#f8eed6', BLUE = '#8f96d8', LINE = 'rgba(66,46,52,.62)';
const RAD = Math.PI / 180, VIEW = 30 * RAD, VC = Math.cos(VIEW), VS = Math.sin(VIEW), SIZE = 1.16;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// lengths, in paces
const THIGH = 0.23, SHIN = 0.23, FOOT = 0.1, BACK = 0.3, NECK = 0.19, HEAD = 0.17, UPPER = 0.15, FORE = 0.15, HIPW = 0.068, SHW = 0.128;

// a curve through keys [phase, value] that closes on itself
function cyc(keys, f) {
  f -= Math.floor(f);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f <= b[0]) { const t = (f - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (t * t * (3 - 2 * t)); }
  }
  return keys[0][1];
}
// one leg through a stride, starting as its foot comes down ahead of her:
// under her, pushing off behind, heel up to her seat, knee driven forward, reaching
const THIGHS = [[0, 30], [0.14, 6], [0.3, -24], [0.42, -16], [0.58, 28], [0.8, 52], [1, 30]];
const KNEES = [[0, 14], [0.14, 30], [0.3, 10], [0.42, 96], [0.58, 116], [0.8, 58], [1, 14]];

// pt, pk, pa: thigh forward, knee bent, leg out to the side (degrees). s, e, b
// the same for shoulder, elbow, arm out. l and r are her left and right.
// lean: her back tipped forward. auto 1: her hips stand as high as her feet need.
const pose = (o) => Object.assign({ py: 0, pz: 0, lean: 12, head: -8, roll: 0, sway: 0, lt: 0, lk: 0, la: 4, rt: 0, rk: 0, ra: 4, ls: 0, le: 80, lb: 15, rs: 0, re: 80, rb: 15, hy: -1, hz: -0.45, auto: 1 }, o);

function run(u) {
  const arm = (f) => { const s = Math.cos(TAU * (f - 0.8)); return [-4 - 54 * s, 90 - 24 * s]; };
  const L = arm(u), R = arm(u + 0.5), h = (u * 2) % 1;
  return pose({
    lt: cyc(THIGHS, u), lk: cyc(KNEES, u), rt: cyc(THIGHS, u + 0.5), rk: cyc(KNEES, u + 0.5),
    ls: L[0], le: L[1], rs: R[0], re: R[1],
    roll: 5 * Math.sin(TAU * u), sway: 0.016 * Math.sin(TAU * u),
    // between one foot leaving the ground and the other landing she is in the air
    py: h > 0.56 ? 0.055 * Math.sin((Math.PI * (h - 0.56)) / 0.44) : 0,
    lean: 13 + 2 * Math.sin(TAU * 2 * u),
  });
}
const LEAP = pose({ lt: -28, lk: 62, rt: 78, rk: 104, ls: 150, le: 22, lb: 26, rs: 162, re: 18, rb: 22, lean: 4, head: -4, auto: 0, py: 0.5 });
const DROP = pose({ lt: 26, lk: 46, rt: 44, rk: 34, la: 10, ra: 10, ls: 44, le: 62, lb: 46, rs: 28, re: 74, rb: 56, lean: 10, head: 0, auto: 0, py: 0.5, hy: 0.5, hz: -0.5 });
const FLOAT = pose({ ls: 176, rs: 172, le: 6, re: 8, lb: 4, rb: 4, lean: 2, head: -18, auto: 0, py: .54, hy: -.73, hz: -.68 });
const SLIDE = pose({ lt: -84, lk: 26, rt: -92, rk: 8, la: 15, ra: 19, ls: 98, le: 8, lb: 38, rs: 104, re: 12, rb: 46, lean: 86, head: -50, auto: 0, py: 0.115, pz: 0.08, hy: -0.12, hz: -1 });
const STRUCK = pose({ lt: 36, lk: 30, rt: 16, rk: 62, la: 12, ra: 14, ls: 118, le: 30, lb: 52, rs: 130, re: 24, rb: 58, lean: -26, head: 14, auto: 0, py: 0.52 });
const LAIN = pose({ lt: 146, lk: 66, rt: 158, rk: 84, la: 14, ra: 18, ls: -84, le: 16, lb: 62, rs: -80, re: 24, rb: 70, lean: -82, head: 0, auto: 0, py: 0.11, pz: 0.36, hy: -0.1, hz: -1 });

const KEYS = Object.keys(pose({}));
// always a new pose, so what is added to it afterwards never reaches the ones kept above
function blend(a, b, t) { t = clamp(t, 0, 1); const o = {}; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; }

// where a limb points: pitched forward by `pitch`, out to the side by `out`
const dir = (pitch, out, side) => { const p = pitch * RAD, o = out * RAD; return [side * Math.sin(o), -Math.cos(p) * Math.cos(o), Math.sin(p) * Math.cos(o)]; };
const add = (a, d, len) => [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len];

export function drawGirl(g, p) {
  // ----- the pose
  let P, fallen = 0;
  const air = p.reach !== undefined;
  if (p.hit !== undefined) {
    const t = p.hit, sat = ss(0.14, 0.52, t);
    P = blend(blend(run(p.u || 0), STRUCK, ss(0, 0.1, t)), LAIN, sat);
    // thrown back in an arc; then her legs, still in the air, wave about and come to rest
    P.pz -= 0.2 * ss(0, 0.5, t);
    P.py += 0.24 * Math.sin(Math.PI * clamp(t / 0.5, 0, 1)) * (1 - sat * 0.6);
    if (p.wet) P.py -= 0.05 * sat;
    const w = t > 0.5 ? Math.exp(-(t - 0.5) * 2.2) : 0, sw = Math.sin((t - 0.5) * 11);
    P.lk += 34 * w * sw; P.rk -= 30 * w * sw; P.lt += 14 * w * sw; P.rt -= 10 * w * Math.sin((t - 0.5) * 9);
    const daze = ss(0.7, 1.2, t);
    P.roll += daze * 4 * Math.sin(t * 2.6);
    fallen = sat;
  } else {
    P = air ? blend(DROP, LEAP, ss(-0.35, 0.5, p.reach)) : run(p.u || 0);
    if (p.fly) {
      const swing = Math.sin(p.time * 3.8);
      P = { ...FLOAT, lt: 12*swing, rt: -12*swing, lk: 30-20*swing, rk: 30+20*swing };
    }
    if (p.duck) P = blend(P, SLIDE, p.duck);
  }

  // ----- the joints
  const leg = (side, th, kn, out, hip) => {
    const knee = add(hip, dir(th, out, side), THIGH), ankle = add(knee, dir(th - kn, out * 0.6, side), SHIN);
    return { hip, knee, ankle, toe: add(ankle, dir(th - kn + 80, 0, side), FOOT) };
  };
  const rollS = Math.sin(P.roll * RAD);
  let hipL = [-HIPW + P.sway, -rollS * HIPW, P.pz], hipR = [HIPW + P.sway, rollS * HIPW, P.pz];
  let L = leg(-1, P.lt, P.lk, P.la, hipL), R = leg(1, P.rt, P.rk, P.ra, hipR);
  // stand her on the lower foot
  const need = -Math.min(L.ankle[1], R.ankle[1], L.toe[1], R.toe[1]) + 0.045, py = lerp(P.py, need + P.py, P.auto);
  const lift = (q) => { q[1] += py; return q; };
  for (const q of [hipL, hipR]) lift(q);
  L = leg(-1, P.lt, P.lk, P.la, hipL); R = leg(1, P.rt, P.rk, P.ra, hipR);
  const pelvis = [P.sway, py, P.pz], up = [0, Math.cos(P.lean * RAD), Math.sin(P.lean * RAD)];
  const chest = add(pelvis, up, BACK);
  const shL = [chest[0] - SHW, chest[1] + rollS * SHW, chest[2]], shR = [chest[0] + SHW, chest[1] - rollS * SHW, chest[2]];
  const arm = (side, s, e, out, sh) => { const elbow = add(sh, dir(s, out, side), UPPER); return { sh, elbow, hand: add(elbow, dir(s + e, out * 0.5, side), FORE) }; };
  const AL = arm(-1, P.ls, P.le, P.lb, shL), AR = arm(1, P.rs, P.re, P.rb, shR);
  if (p.fly) {
    AL.hand[0] = -.023; AR.hand[0] = .023;
    AL.hand[1] += .025;
  }
  const ha = (P.lean + P.head) * RAD, head = add(chest, [rollS * 0.05, Math.cos(ha), Math.sin(ha)], NECK);

  // ----- from behind and above
  const pr = (q) => [q[0], -(q[1] * VC + q[2] * VS)];
  g.save();
  g.rotate(p.lean || 0);
  g.scale((2 - (p.squash || 1)) * SIZE, (p.squash || 1) * SIZE);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const OUT = 0.012;
  // a limb from a to b, thicker at a; the pencil goes round it
  const limb = (a, b, ra, rb, col) => {
    const A = pr(a), B = pr(b);
    for (const [o, c] of [[OUT, LINE], [0, col]]) {
      const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1e-6, nx = -dy / d, ny = dx / d, r1 = ra + o, r2 = rb + o;
      g.fillStyle = c; g.beginPath(); g.moveTo(A[0] + nx * r1, A[1] + ny * r1); g.lineTo(B[0] + nx * r2, B[1] + ny * r2); g.lineTo(B[0] - nx * r2, B[1] - ny * r2); g.lineTo(A[0] - nx * r1, A[1] - ny * r1); g.closePath(); g.fill();
      g.beginPath(); g.arc(A[0], A[1], r1, 0, TAU); g.fill(); g.beginPath(); g.arc(B[0], B[1], r2, 0, TAU); g.fill();
    }
  };
  const drawLeg = (J) => {
    // the part further from us first
    const order = J.knee[2] > J.ankle[2] ? ['thigh', 'shin'] : ['shin', 'thigh'];
    const shin = () => {
      limb(J.knee, J.ankle, 0.044, 0.036, SKIN);
      // her leggings end just under the knee
      limb(J.knee, add(J.knee, [(J.ankle[0] - J.knee[0]) * 0.22, (J.ankle[1] - J.knee[1]) * 0.22, (J.ankle[2] - J.knee[2]) * 0.22], 1), 0.046, 0.043, LEG);
      limb(J.ankle, J.toe, 0.046, 0.04, BOOT);
      // the cuff of the boot, and its sole when the foot is turned up behind her
      const a = pr(J.ankle), k = pr(J.knee), d = Math.hypot(k[0] - a[0], k[1] - a[1]) || 1e-6, cx = a[0] + ((k[0] - a[0]) / d) * 0.03, cy = a[1] + ((k[1] - a[1]) / d) * 0.03;
      g.beginPath(); g.arc(cx, cy, 0.045, 0, TAU); g.fillStyle = BOOT; g.fill();
      const soleUp = J.toe[2] < J.ankle[2] - 0.02 || (J.toe[1] > J.ankle[1] + 0.04 && J.ankle[2] < J.knee[2]);
      if (soleUp) { const t = pr(J.toe), m = [(a[0] + t[0]) / 2, (a[1] + t[1]) / 2]; g.save(); g.translate(m[0], m[1] + 0.012); g.rotate(Math.atan2(t[1] - a[1], t[0] - a[0])); g.beginPath(); g.ellipse(0, 0, 0.06, 0.028, 0, 0, TAU); g.fillStyle = SOLE; g.fill(); g.restore(); }
    };
    for (const part of order) { if (part === 'thigh') limb(J.hip, J.knee, 0.054, 0.046, LEG); else shin(); }
  };
  const drawArm = (A) => {
    limb(A.sh, A.elbow, 0.04, 0.034, SKIN);
    limb(A.elbow, A.hand, 0.034, 0.03, SKIN);
    const h = pr(A.hand); g.beginPath(); g.arc(h[0], h[1], 0.036 + OUT, 0, TAU); g.fillStyle = LINE; g.fill(); g.beginPath(); g.arc(h[0], h[1], 0.036, 0, TAU); g.fillStyle = SKIN; g.fill();
    // a short sleeve
    limb(A.sh, add(A.sh, [(A.elbow[0] - A.sh[0]) * 0.45, (A.elbow[1] - A.sh[1]) * 0.45, (A.elbow[2] - A.sh[2]) * 0.45], 1), 0.05, 0.048, DRESS);
  };
  const legs = [L, R], arms = [AL, AR];
  const legNear = (J) => Math.min(J.ankle[2], J.knee[2]) < pelvis[2] - 0.06, armNear = (A) => A.hand[2] < chest[2] - 0.02 || A.elbow[2] < chest[2] - 0.05;

  // what is ahead of her body goes down first
  legs.filter((J) => !legNear(J)).sort((a, b) => b.ankle[2] - a.ankle[2]).forEach(drawLeg);
  arms.filter((A) => !armNear(A)).forEach(drawArm);

  // the dress: shoulders to a hem that hangs between her hips and follows her thighs
  // the skirt hangs from her hips along the line of her back and only gives a little to a
  // leg, so it covers her to the knee whatever she does
  const hem = (J, side) => { const q = add(add(J.hip, up, -0.19), [(J.knee[0] - J.hip[0]) * 0.3, (J.knee[1] - J.hip[1]) * 0.3, (J.knee[2] - J.hip[2]) * 0.3], 1); q[0] += side * 0.14; return pr(q); };
  const sL = pr(shL), sR = pr(shR), hL = hem(L, -1), hR = hem(R, 1), wL = pr([hipL[0] - 0.04, lerp(hipL[1], shL[1], 0.35), lerp(hipL[2], shL[2], 0.35)]), wR = pr([hipR[0] + 0.04, lerp(hipR[1], shR[1], 0.35), lerp(hipR[2], shR[2], 0.35)]);
  const nk = pr(chest);
  // Ripple the hem independently of the leading knee.
  const wind = Math.sin(p.time*12)*.014*(1-fallen);
  hL[1]+=wind; hR[1]-=wind;
  hL[0]-=p.lean*.11; hR[0]-=p.lean*.11;
  const body = () => {
    g.beginPath(); g.moveTo(sL[0] - 0.02, sL[1] + 0.01);
    g.quadraticCurveTo(nk[0], nk[1] - 0.05, sR[0] + 0.02, sR[1] + 0.01);
    g.quadraticCurveTo(wR[0] - 0.012, wR[1], hR[0], hR[1]);
    const n = 4;
    for (let i = 1; i <= n; i++) { const x0 = lerp(hR[0], hL[0], (i - 0.5) / n), x1 = lerp(hR[0], hL[0], i / n), y0 = lerp(hR[1], hL[1], (i - 0.5) / n), y1 = lerp(hR[1], hL[1], i / n); g.quadraticCurveTo(x0, y0 + 0.05, x1, y1 + (i < n && i % 2 ? 0.014 : 0)); }
    g.quadraticCurveTo(wL[0] + 0.012, wL[1], sL[0] - 0.02, sL[1] + 0.01);
    g.closePath();
  };
  body(); g.lineWidth = OUT * 2; g.strokeStyle = LINE; g.stroke(); g.fillStyle = DRESS; g.fill();
  // a fold down the skirt, the sash, and a curl stitched above the hem
  g.save(); body(); g.clip();
  g.strokeStyle = DRESS2; g.lineWidth = 0.02;
  g.beginPath(); g.moveTo(lerp(wL[0], wR[0], 0.62), lerp(wL[1], wR[1], 0.62)); g.quadraticCurveTo(lerp(hL[0], hR[0], 0.6), lerp(wL[1], hL[1], 0.6), lerp(hL[0], hR[0], 0.72), hR[1] + 0.06); g.stroke();
  g.beginPath(); g.moveTo(lerp(wL[0], wR[0], 0.3), lerp(wL[1], wR[1], 0.3)); g.quadraticCurveTo(lerp(hL[0], hR[0], 0.3), lerp(wL[1], hL[1], 0.6), lerp(hL[0], hR[0], 0.22), hL[1] + 0.06); g.stroke();
  g.strokeStyle = '#f5bb66'; g.lineWidth=.019;
  g.beginPath();g.moveTo(hL[0],hL[1]-.018);
  g.quadraticCurveTo((hL[0]+hR[0])/2,(hL[1]+hR[1])/2+.034,hR[0],hR[1]-.018);g.stroke();
  g.strokeStyle = CREAM; g.lineWidth = 0.036;
  g.beginPath(); g.moveTo(wL[0] - 0.03, wL[1]); g.quadraticCurveTo((wL[0] + wR[0]) / 2, (wL[1] + wR[1]) / 2 + 0.03, wR[0] + 0.03, wR[1]); g.stroke();
  g.strokeStyle = 'rgba(248,238,214,.8)'; g.lineWidth = 0.014; g.beginPath();
  const cx = lerp(hL[0], hR[0], 0.3), cy = lerp(hL[1], hR[1], 0.3) - 0.06;
  for (let i = 0; i <= 26; i++) { const t = i / 26, th = t * TAU * 1.7, r = 0.042 * t; g.lineTo(cx + Math.cos(th) * r, cy + Math.sin(th) * r * 0.85); }
  g.stroke(); g.restore();

  // what is behind her body: the foot kicked up, the arm swung back
  legs.filter(legNear).sort((a, b) => b.ankle[2] - a.ankle[2]).forEach(drawLeg);
  arms.filter(armNear).forEach(drawArm);

  // neck, ears, and the hair, which is most of what we see of her head
  limb(chest, add(chest, [0, Math.cos(ha), Math.sin(ha)], NECK * 0.6), 0.034, 0.034, SKIN2);
  const hd = pr(head);
  g.save();g.translate(...nk);g.scale(.0078,.0078);
  const b=brushes(g);
  scarf(g,b,p.time,p.lean*3,p.duck);
  g.restore();
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(hd[0] + sd * HEAD * 0.98, hd[1] + 0.03, 0.03, 0.042, 0, 0, TAU); g.fillStyle = LINE; g.fill(); g.beginPath(); g.ellipse(hd[0] + sd * HEAD * 0.98, hd[1] + 0.03, 0.02, 0.032, 0, 0, TAU); g.fillStyle = SKIN; g.fill(); }
  // her hair is tied high: a thick tail that springs up from the crown, falls
  // behind her and ends in a curl. Running blows it back, falling throws it up.
  const hx = p.hairX || 0, hu = clamp(p.hairUp || 0, 0, 1);
  let hdir = [0, lerp(P.hy, 0.8, hu), lerp(P.hz, -0.4, hu)];
  const hm = Math.hypot(hdir[1], hdir[2]) || 1; hdir = [0, hdir[1] / hm, hdir[2] / hm];
  const root = add(head, [0, Math.cos(ha) * HEAD * 0.5, Math.sin(ha) * HEAD * 0.5 - HEAD * 0.8], 1), LEN = 0.34, spine = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, q = add(root, hdir, LEN * t * t);
    // out of the tie and back before it falls
    q[1] += 0.16 * t * (1 - t); q[2] -= 0.14 * t;
    q[0] += hx * (0.3 * t + t * t) + Math.sin(t * 5 + (p.u || 0) * TAU * 2) * 0.008 * t * (1 - fallen);
    spine.push([pr(q), lerp(0.058, 0.046, t) * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.2)))]);
  }
  const tip = spine[14][0], prev = spine[11][0], t0 = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]), cd = 1;
  const curl = (w, c) => {
    const ccx = tip[0] + Math.cos(t0 + (cd * Math.PI) / 2) * 0.055, ccy = tip[1] + Math.sin(t0 + (cd * Math.PI) / 2) * 0.055;
    g.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20, th = t0 - (cd * Math.PI) / 2 + cd * t * TAU * 1.25, r = 0.055 * (1 - t * 0.82); g.lineTo(ccx + Math.cos(th) * r, ccy + Math.sin(th) * r); }
    g.lineWidth = w; g.strokeStyle = c; g.stroke();
  };
  // her head first, then the tail over it
  g.fillStyle = LINE; g.beginPath(); g.arc(hd[0], hd[1], HEAD * 1.14 + OUT, 0, TAU); g.fill();
  g.fillStyle = HAIR; g.beginPath(); g.arc(hd[0], hd[1], HEAD * 1.14, 0, TAU); g.fill();
  // Locks curl out from the crown and follow the swing of her head.
  for(let i=0;i<9;i++){
    const a=i/8*Math.PI*1.68-Math.PI*.34;
    g.save();
    g.translate(hd[0]+Math.cos(a)*HEAD+hx*.14,hd[1]+Math.sin(a)*HEAD);
    g.scale(.01,.01);
    b.oval(0,0,6,6,i%2?HAIR:'#ae432a');
    b.curl(0,0,5,HAIR2,a,.82);
    g.restore();
  }
  g.strokeStyle = HAIR2; g.lineWidth = 0.02;
  g.beginPath(); for (let k = 0; k <= 30; k++) { const t = k / 30, th = t * TAU * 1.9 + 2.4, rr = HEAD * 0.82 * t; g.lineTo(hd[0] + Math.cos(th) * rr, hd[1] + 0.01 + Math.sin(th) * rr); } g.stroke();
  for (const [o, c] of [[OUT, LINE], [0, HAIR]]) {
    g.fillStyle = c;
    // no pencil where the tail leaves the head: it is one head of hair
    spine.forEach(([q, r], i) => { if (o && i < 3) return; g.beginPath(); g.arc(q[0], q[1], r + o, 0, TAU); g.fill(); });
    curl(0.05 + o * 2, c);
  }
  g.strokeStyle = HAIR2; g.lineWidth = 0.014;
  g.beginPath(); for (let i = 3; i <= 12; i++) { const [q, r] = spine[i]; g.lineTo(q[0] - r * 0.3, q[1]); } g.stroke();
  // the bow that ties it, and a harebell tucked behind her ear
  const tie = spine[1][0];
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(tie[0] + sd * 0.05, tie[1] - 0.008, 0.045, 0.027, sd * -0.45, 0, TAU); g.fillStyle = LINE; g.fill(); g.beginPath(); g.ellipse(tie[0] + sd * 0.05, tie[1] - 0.008, 0.036, 0.019, sd * -0.45, 0, TAU); g.fillStyle = CREAM; g.fill(); }
  g.beginPath(); g.arc(tie[0], tie[1], 0.02, 0, TAU); g.fillStyle = CREAM; g.fill();
  const fl = [hd[0] + HEAD * 0.95, hd[1] - HEAD * 0.3];
  g.fillStyle = LINE; g.beginPath(); g.arc(fl[0], fl[1], 0.052, 0, TAU); g.fill();
  g.fillStyle = BLUE; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - 0.3; g.beginPath(); g.arc(fl[0] + Math.cos(a) * 0.024, fl[1] + Math.sin(a) * 0.024, 0.021, 0, TAU); g.fill(); }
  g.fillStyle = CREAM; g.beginPath(); g.arc(fl[0], fl[1], 0.012, 0, TAU); g.fill();
  g.restore();
  return { x: hd[0] * SIZE, y: hd[1] * SIZE, back: -pelvis[2] * VS * SIZE };
}

// how far her body is off the ground at u, for the shadow under her
export const step = (u) => { const h = (u * 2) % 1; return h > 0.56 ? 0.055 * Math.sin((Math.PI * (h - 0.56)) / 0.44) : 0; };
