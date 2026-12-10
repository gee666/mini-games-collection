// Foxfire: the old game of Lines, played with wisps in a night forest.
//
// The board is 9 by 9. Tap a wisp and then an empty cell it can reach, and it
// melts and flows there. Five or more of a kind in a row, column or diagonal
// leave the board as fireflies and stay in the forest. A move that frees no
// one lets three buds grow into wisps; the buds show where and which. The
// game ends when the board is full.
//
// A move is settled in full the moment it is made: the board, the score, the
// lines that leave and the buds that grow are all known at once, and saved.
// What the player sees is a plan that plays out afterwards (a flowing wisp,
// melting lines, sprouting buds), so the next move can be made at any time
// and nothing on the board ever waits for a picture to finish.
//
// Everything is drawn on one 2D canvas, back to front: forest, the foxes
// behind the board, the board, wisps, the foxes in front, leaves and lights.
// Add ?debug to the URL for a few helpers on window.__dbg.
import { N, KINDS, WILD, idx, col, row, findPath, reachable, findLines, lineKind, points, emptyCells } from './rules.js?v=8e406636';
import { createForest } from './forest.js?v=8e406636';
import { createFoxes, sheet } from './fox.js?v=8e406636';
import { createWisps, smoothPath, PAL } from './wisps.js?v=8e406636';
import { DEFAULT_SKIN, skinById } from './skins.js?v=8e406636';
import { createChooser } from './chooser.js?v=8e406636';
import { createSound } from './audio.js?v=8e406636';
import { gameStorage } from '../../../shared/storage.js?v=8e406636';
import { soundPanel } from '../../../shared/sound-panel.js?v=8e406636';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const backOut = (t) => 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2);
const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n).toLocaleString('en-US');

const store = gameStorage('foxfire');
const sound = createSound();
const forest = createForest(), foxes = createFoxes(), wisps = createWisps(true);
const canvas = $('view'), g = canvas.getContext('2d');

// a fox comes to the clearing each time the score passes one of these
const FOX_AT = [40, 120, 260, 450];
const MOON_CHANCE = 0.04;

// ------------------------------------------------------------- state
let W = 0, H = 0, dpr = 1, B = null, R = 10, boardSprite = null, boardPad = 0;
let board = new Uint8Array(N * N), next = [], score = 0, best = store.get('best', 0), freed = 0, freedKinds = [], invited = 0, combo = 0;
let phase = 'title', sel = -1, selAt = 0, reach = null, hover = -1, hoverPath = null, undoState = null;
let now = 0, last = 0, movers = [], clearing = [], parts = [], rings = [], flashes = [], timers = [], links = [];
// the score and the count of freed wisps as the picture has got to them
let shownScore = 0, shownFreed = 0;
const MELT = 0.8;
const pointer = { x: 0, y: 0, on: false };
const vis = Array.from({ length: N * N }, () => ({ ph: Math.random() * TAU, spin: Math.random(), blink: 0, blinkIn: 1 + Math.random() * 5, born: -9, jel: -9, amp: 0, shake: -9 }));
wisps.setSkin(skinById(store.get('skin', DEFAULT_SKIN)).id);

const cx = (i) => B.gx + (col(i) + 0.5) * B.cs;
const cy = (i) => B.gy + (row(i) + 0.5) * B.cs;
const after = (sec, fn) => timers.push({ at: now + sec, fn });
const randomKind = () => (Math.random() < MOON_CHANCE ? WILD : 1 + ((Math.random() * KINDS) | 0));

// ------------------------------------------------------------- layout
function layout() {
  W = innerWidth; H = innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (W * H * dpr * dpr > 3.4e6) dpr = Math.sqrt(3.4e6 / (W * H));
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const land = W > H * 1.05;
  let s, x, y;
  if (land) { s = Math.min(H * 0.84, W * 0.56); x = (W - s) / 2; y = (H - s) / 2 - H * 0.005; } else { s = Math.min(W * 0.97, H * 0.6); x = (W - s) / 2; y = Math.max(86, (H - s) * 0.42); }
  const pad = s * 0.035, cs = (s - pad * 2) / N;
  B = { x, y, s, pad, cs, gx: x + pad, gy: y + pad };
  R = cs * wisps.fill;
  const hz = Math.min(y + s * 0.74, H * 0.7), side = (W - s) / 2, below = H - y - s;
  const u = clamp(Math.max(side / 2.4, below / 1.35), 56, Math.min(170, Math.min(W, H) * 0.17));
  // beside a wide board there is no room for a row of buttons, so they stack
  $('hud').classList.toggle('col', land && side < 240);
  const env = { w: W, h: H, dpr, hz, u, board: { x, y, s } };
  forest.layout(env);
  foxes.layout({ ...env });
  wisps.layout(R, dpr);
  paintBoard();
}

function paintBoard() {
  const { s, pad, cs } = B, m = Math.ceil(s * 0.09);
  boardPad = m;
  boardSprite = document.createElement('canvas');
  boardSprite.width = boardSprite.height = Math.ceil((s + m * 2) * dpr);
  const c = boardSprite.getContext('2d');
  c.scale(dpr, dpr); c.translate(m, m);
  let seed = 77;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rad = s * 0.05;
  // the panel: dark glass with the night in it
  c.save(); c.shadowColor = 'rgba(0,4,10,.75)'; c.shadowBlur = s * 0.06; c.shadowOffsetY = s * 0.02;
  let gr = c.createLinearGradient(0, 0, 0, s);
  gr.addColorStop(0, '#0e202e'); gr.addColorStop(1, '#08141e');
  c.fillStyle = gr; c.beginPath(); c.roundRect(0, 0, s, s, rad); c.fill();
  c.restore();
  c.save(); c.beginPath(); c.roundRect(0, 0, s, s, rad); c.clip();
  gr = c.createRadialGradient(s * 0.3, s * 0.2, 0, s * 0.3, s * 0.2, s * 0.9);
  gr.addColorStop(0, 'rgba(80,140,160,.16)'); gr.addColorStop(1, 'rgba(80,140,160,0)');
  c.fillStyle = gr; c.fillRect(0, 0, s, s);
  c.restore();
  // the hollows where wisps sit
  for (let i = 0; i < N * N; i++) {
    const x = pad + col(i) * cs, y = pad + row(i) * cs, k = cs * 0.055, a = ((col(i) + row(i)) % 2 ? 0.9 : 1.25) * (0.85 + r() * 0.3);
    gr = c.createRadialGradient(x + cs / 2, y + cs * 0.62, cs * 0.05, x + cs / 2, y + cs / 2, cs * 0.7);
    gr.addColorStop(0, `rgba(130,195,205,${0.11 * a})`); gr.addColorStop(1, `rgba(60,115,135,${0.045 * a})`);
    c.fillStyle = gr; c.beginPath(); c.roundRect(x + k, y + k, cs - k * 2, cs - k * 2, cs * 0.24); c.fill();
    c.strokeStyle = `rgba(170,225,235,${0.085 * a})`; c.lineWidth = 1; c.stroke();
    // a shade under the upper rim makes each one a shallow bowl
    c.save(); c.clip();
    gr = c.createLinearGradient(0, y, 0, y + cs * 0.45);
    gr.addColorStop(0, 'rgba(2,8,14,.4)'); gr.addColorStop(1, 'rgba(2,8,14,0)');
    c.fillStyle = gr; c.fillRect(x, y, cs, cs * 0.45);
    c.restore();
  }
  // a frame of bent twigs
  c.lineJoin = 'round';
  c.strokeStyle = '#24160f'; c.lineWidth = s * 0.02; c.beginPath(); c.roundRect(0, 0, s, s, rad); c.stroke();
  c.strokeStyle = '#4a3324'; c.lineWidth = s * 0.011; c.beginPath(); c.roundRect(0, 0, s, s, rad); c.stroke();
  c.strokeStyle = 'rgba(150,190,205,.4)'; c.lineWidth = Math.max(1, s * 0.003); c.beginPath(); c.roundRect(-s * 0.004, -s * 0.004, s, s, rad); c.stroke();
  c.strokeStyle = 'rgba(20,10,6,.6)'; c.lineWidth = Math.max(1, s * 0.004);
  for (let i = 0; i < 46; i++) {
    const t = r(), e = (r() * 4) | 0, d = s * 0.012, p = rad + t * (s - rad * 2);
    c.beginPath();
    if (e === 0) { c.moveTo(p, -d); c.lineTo(p + d, d); } else if (e === 1) { c.moveTo(p, s - d); c.lineTo(p + d, s + d); } else if (e === 2) { c.moveTo(-d, p); c.lineTo(d, p + d); } else { c.moveTo(s - d, p); c.lineTo(s + d, p + d); }
    c.stroke();
  }
  // ivy at the corners and along the top, with a few small flowers
  const leaf = (x, y, sz, rot, colr) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = colr;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sz * 0.5, -sz * 0.5, sz, 0); c.quadraticCurveTo(sz * 0.5, sz * 0.5, 0, 0); c.fill();
    c.strokeStyle = 'rgba(8,24,22,.5)'; c.lineWidth = Math.max(0.6, sz * 0.05); c.beginPath(); c.moveTo(sz * 0.1, 0); c.lineTo(sz * 0.85, 0); c.stroke();
    c.restore();
  };
  const greens = ['#1f4a3e', '#2a6350', '#3b7d5e', '#18393a', '#4a9068'];
  const spray = (x, y, n, spread, sz) => {
    for (let i = 0; i < n; i++) leaf(x + (r() - 0.5) * spread, y + (r() - 0.5) * spread * 0.6, sz * (0.6 + r() * 0.8), r() * TAU, greens[(r() * greens.length) | 0]);
  };
  spray(s * 0.02, s * 0.02, 20, s * 0.13, s * 0.03); spray(s * 0.98, s * 0.02, 16, s * 0.11, s * 0.03);
  spray(s * 0.01, s * 0.99, 14, s * 0.1, s * 0.028); spray(s * 0.99, s * 0.99, 18, s * 0.12, s * 0.03);
  for (let i = 0; i < 26; i++) { const t = r(); leaf(s * (0.08 + t * 0.84), -s * 0.004 + Math.sin(t * 19) * s * 0.008, s * (0.014 + r() * 0.016), (r() - 0.5) * 2.4 + (r() < 0.5 ? 0 : Math.PI), greens[(r() * greens.length) | 0]); }
  for (const [fx, fy] of [[0.045, 0.01], [0.0, 0.07], [0.955, -0.005], [1.0, 0.94], [0.03, 1.0], [0.93, 1.005]]) {
    const x = fx * s, y = fy * s, q = s * 0.009;
    c.fillStyle = r() < 0.5 ? '#f3f6ff' : '#ffe9c9';
    for (let p = 0; p < 5; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.257) * q, y + Math.sin(p * 1.257) * q, q * 0.8, 0, TAU); c.fill(); }
    c.fillStyle = '#e9b949'; c.beginPath(); c.arc(x, y, q * 0.6, 0, TAU); c.fill();
  }
}

// ------------------------------------------------------------- the game
function pickNext(at = now) {
  const free = emptyCells(board);
  next = [];
  for (let i = 0; i < 3 && free.length; i++) {
    const cell = free.splice((Math.random() * free.length) | 0, 1)[0];
    next.push({ cell, kind: randomKind(), born: at + i * 0.08 });
  }
}

// drop every picture still playing; the board is already what it should be
function settleAll() {
  movers = []; clearing = []; timers = []; flashes = [];
  for (const v of vis) { v.born = Math.min(v.born, now); }
  for (const b of next) b.born = Math.min(b.born, now);
  shownScore = score; shownFreed = freed;
}

function newGame() {
  board.fill(0); score = 0; freed = 0; combo = 0; sel = -1; reach = null; hoverPath = null; undoState = null;
  settleAll();
  do {
    board.fill(0);
    const free = emptyCells(board);
    for (let i = 0; i < 5; i++) {
      const cell = free.splice((Math.random() * free.length) | 0, 1)[0];
      board[cell] = 1 + ((Math.random() * KINDS) | 0); vis[cell].born = now + i * 0.07;
    }
  } while (findLines(board, emptyCells(board).length ? [...board.keys()] : []).length);
  pickNext(); findLinks(); hud(); save();
}

function save() {
  store.set('state', { b: Array.from(board), n: next.map((b) => [b.cell, b.kind]), s: score, f: freed, k: freedKinds, i: invited });
}

function load() {
  const st = store.get('state', null);
  if (!st || !Array.isArray(st.b) || st.b.length !== N * N || !Array.isArray(st.n)) return false;
  if (!st.b.some((k) => !k) || !st.b.some((k) => k)) return false;
  if (st.b.some((k) => !(k >= 0 && k <= WILD))) return false;
  board = Uint8Array.from(st.b);
  next = st.n.filter((p) => Array.isArray(p) && board[p[0]] === 0 && p[1] >= 1 && p[1] <= WILD).map(([cell, kind]) => ({ cell, kind, born: -9 }));
  score = st.s | 0; freed = st.f | 0; freedKinds = Array.isArray(st.k) ? st.k.filter((k) => PAL[k]).slice(-46) : [];
  invited = clamp(st.i | 0, 0, FOX_AT.length);
  shownScore = score; shownFreed = freed;
  return true;
}

function select(i) {
  sel = i; selAt = now; hoverPath = null;
  reach = i >= 0 ? reachable(board, i) : null;
  if (i >= 0) { sound.select(board[i]); peek(); }
}

function peek() {
  hoverPath = sel >= 0 && hover >= 0 && !board[hover] ? findPath(board, sel, hover) : null;
}

// a wisp that has already left the board but has not started to melt yet
const doomed = (i) => clearing.some((c) => c.cell === i && now < c.start);

function tap(i) {
  if (phase !== 'idle') return;
  if (board[i]) { if (sel === i) select(-1); else select(i); return; }
  if (sel < 0 || doomed(i)) return;
  const path = findPath(board, sel, i);
  if (!path) { vis[sel].shake = now; sound.no(); return; }
  move(sel, i, path);
}

// The whole move, at once. What it leaves for the eye goes into the plan,
// which the flowing wisp carries and lays out when it lands.
function move(from, to, path) {
  // a wisp still flowing into this cell arrives at once, and so does every one that set off before it
  while (movers.some((m) => m.to === from)) land(movers[0]);
  undoState = { b: board.slice(), n: next.map((b) => ({ ...b, born: -9 })), s: score, f: freed, c: combo };
  const kind = board[from];
  board[from] = 0; board[to] = kind;
  const plan = { moveClear: null, grew: [], growClear: null, buds: [], over: false };
  // a bud that was growing here moves over
  const bud = next.find((b) => b.cell === to);
  if (bud) {
    const free = emptyCells(board).filter((c) => !next.some((b) => b.cell === c));
    if (free.length) { bud.cell = free[(Math.random() * free.length) | 0]; bud.born = Infinity; plan.buds.push(bud); } else next.splice(next.indexOf(bud), 1);
  }
  const lines = findLines(board, [to]);
  if (lines.length) {
    combo++;
    plan.moveClear = resolve(lines);
    if (!board.some((k) => k)) grow(plan);
  } else { combo = 0; grow(plan); }
  if (!emptyCells(board).length) { plan.over = true; over(); } else {
    if (!next.length) { pickNext(Infinity); plan.buds.push(...next); }
    save();
  }
  // each wisp lands after the one before it, so the plans play out in the order they were made
  const own = Math.min(0.72, 0.26 + 0.038 * (path.length - 1)), prev = movers[movers.length - 1];
  const dur = Math.max(own, prev ? prev.dur - prev.t + 0.06 : 0);
  movers.push({ kind, to, steps: path.length - 1, path: smoothPath(path.map((c) => [cx(c), cy(c)])), t: 0, dur, drip: 0, plan, combo, spin: vis[from].spin });
  sel = -1; reach = null; hoverPath = null; links = [];
  sound.flow(path.length - 1); hud();
}

// the buds become wisps
function grow(plan) {
  const placed = [];
  for (const b of next) {
    let cell = b.cell;
    if (board[cell]) { const free = emptyCells(board); if (!free.length) break; cell = free[(Math.random() * free.length) | 0]; }
    board[cell] = b.kind; vis[cell].born = Infinity; vis[cell].jel = -9;
    placed.push(cell);
  }
  next = [];
  plan.grew = placed;
  const lines = findLines(board, placed);
  if (lines.length) plan.growClear = resolve(lines);
}

// lines leave the board and are counted
function resolve(lines) {
  const cells = [...new Set(lines.flat())], n = cells.length;
  const lk = lines.map((l) => lineKind(board, l)), kinds = new Set(lk);
  if (kinds.size > 1) kinds.delete(WILD);
  const pts = points(n, lines.length, kinds.size);
  const entries = cells.map((c) => ({ cell: c, kind: board[c], start: Infinity, seed: Math.random() * 100, out: false, spin: vis[c].spin }));
  for (const c of cells) { freedKinds.push(board[c]); board[c] = 0; }
  if (freedKinds.length > 46) freedKinds.splice(0, freedKinds.length - 46);
  clearing.push(...entries);
  score += pts; freed += n;
  while (invited < FOX_AT.length && score >= FOX_AT[invited]) {
    invited++;
    if (foxes.invite()) after(1.6, () => { note('A fox came'); sound.fox(); });
  }
  return { entries, pts, n, beams: lines.map((l, i) => ({ a: l[0], b: l[l.length - 1], kind: lk[i] })), L: lines.length, kinds: [...kinds] };
}

// a wisp arrives and lays out its plan: lines melt, buds sprout, new buds appear
function land(m) {
  movers.splice(movers.indexOf(m), 1);
  const P = m.plan, { to, kind } = m;
  vis[to].jel = now; vis[to].amp = 0.3; vis[to].born = -9; vis[to].spin = m.spin;
  sound.land(kind);
  let t = 0;
  if (P.moveClear) { startClear(P.moveClear, 0, to, m.combo); t = 0.32; }
  if (P.grew.length) {
    P.grew.forEach((c, i) => { vis[c].born = now + t + i * 0.06; });
    after(t, () => P.grew.forEach((c, i) => sound.sprout(i)));
    t += P.grew.length * 0.06 + 0.22;
  }
  if (P.growClear) { startClear(P.growClear, t, null, 1); t += 0.32; }
  P.buds.forEach((b, i) => { b.born = now + t + i * 0.06; });
  if (P.over) {
    after(t + 0.2, () => sound.over());
    after(t + 1.5, () => $('end').classList.add('on'));
    return;
  }
  after(t + 0.15, () => {
    if (movers.length || phase !== 'idle') return;
    findLinks();
    // the one rule the picture does not show, said once, when the first moon wisp buds
    if (next.some((b) => b.kind === WILD) && !store.get('moonTold', false)) { store.set('moonTold', true); note('Moon wisp fits any colour'); }
  });
}

// the melt runs out from where the line was made
function startClear(S, delay, origin, streak) {
  const o = origin ?? S.entries[0].cell;
  for (const e of S.entries) e.start = now + delay + Math.max(Math.abs(col(e.cell) - col(o)), Math.abs(row(e.cell) - row(o))) * 0.04;
  after(delay, () => celebrate(S, streak));
}

// the reward, as big as the clear: light, a spiral, a number, a chord
function celebrate(S, streak) {
  let mx = 0, my = 0;
  for (const e of S.entries) { mx += cx(e.cell) / S.n; my += cy(e.cell) / S.n; }
  const str = clamp(Math.log2(S.pts / 10) / 4.4, 0, 1);
  shownScore += S.pts; shownFreed += S.n;
  hud();
  const sc = $('score');
  sc.style.transform = `scale(${(1.15 + 0.4 * str).toFixed(2)})`;
  setTimeout(() => { sc.style.transform = ''; }, 260 + 200 * str);
  sound.clear(S.n, streak, S.L, str);
  foxes.cheer(str > 0.25 || streak > 1 ? 2 : 1);
  const color = S.L > 1 || str > 0.45 ? '#ffe9b0' : PAL[S.kinds[0]].light;
  floater(S.pts, S.L, mx, my - R, color, str);
  flashes.push({ x: mx, y: my, t: 0, dur: 1.1 + 1.1 * str, str, kinds: S.kinds, beams: S.beams, rot: Math.random() * TAU, spiral: S.L > 1 || S.n > 5 });
}

function over() {
  phase = 'over'; sel = -1; undoState = null;
  const record = score > best;
  if (record) { best = score; store.set('best', best); }
  store.remove('state');
  $('endText').textContent = fmt(score);
  $('endBest').textContent = record && score > 0 ? 'new best' : '';
  hud();
}

function undo() {
  if (phase !== 'idle' || !undoState) return;
  board = undoState.b; next = undoState.n; score = undoState.s; freed = undoState.f; combo = undoState.c;
  undoState = null; sel = -1; reach = null; hoverPath = null;
  settleAll();
  for (const v of vis) { v.born = -9; v.jel = now; v.amp = 0.12; }
  sound.undo(); findLinks(); hud(); save();
}

// runs of three or more of a kind get a thread of light between them
function findLinks() {
  links = [];
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    for (let i = 0; i < N * N; i++) {
      if (!board[i]) continue;
      // the colour of a run is its first wisp that is not a moon wisp
      let kind = 0, c = col(i), r = row(i);
      for (; c >= 0 && r >= 0 && c < N && r < N; c += dc, r += dr) { const k = board[idx(c, r)]; if (!k) break; if (k !== WILD) { kind = k; break; } }
      if (!kind) continue;
      const fits = (cc, rr) => cc >= 0 && rr >= 0 && cc < N && rr < N && (board[idx(cc, rr)] === kind || board[idx(cc, rr)] === WILD);
      if (fits(col(i) - dc, row(i) - dr)) continue;
      let len = 0; c = col(i); r = row(i);
      while (fits(c, r)) { len++; c += dc; r += dr; }
      if (len >= 3) links.push({ a: i, b: idx(c - dc, r - dr), kind, len });
    }
  }
}

// ------------------------------------------------------------- hud
function hud() {
  $('score').textContent = fmt(shownScore);
  $('best').textContent = best > 0 ? 'best ' + fmt(Math.max(best, shownScore)) : '';
  $('freed').innerHTML = shownFreed > 0 ? `<i></i>${fmt(shownFreed)} set free` : '';
  $('undo').disabled = !undoState || phase !== 'idle';
}

// the number for a clear, as big as the clear, with one short word for several lines at once
const WORDS = ['', '', 'double', 'triple', 'fourfold', 'fivefold'];
function floater(pts, lines, x, y, color, str) {
  const el = document.createElement('div'), size = Math.round(Math.min(W, H) < 500 ? 28 + 44 * str : 34 + 58 * str), dur = 1.3 + 0.9 * str;
  el.className = 'float';
  el.textContent = '+' + fmt(pts);
  if (lines > 1) {
    const w = document.createElement('div');
    w.textContent = WORDS[Math.min(lines, 5)];
    w.style.cssText = 'font-size:.42em;line-height:.9;opacity:.9;letter-spacing:.04em';
    el.appendChild(w);
  }
  // keep the whole thing on the screen
  const half = size * (0.3 * String(pts).length + 0.5);
  el.style.cssText += `;left:${clamp(x, half + 8, W - half - 8)}px;top:${clamp(y, size, H - size)}px;color:${color};font-size:${size}px;line-height:1;text-align:center;white-space:nowrap;animation-duration:${dur}s;text-shadow:0 1px 10px rgba(0,0,0,.9),0 0 ${Math.round(10 + 30 * str)}px ${color}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), dur * 1000 + 100);
}

let noteTimer = 0;
function note(text) {
  $('note').textContent = text; $('note').classList.add('on');
  clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').classList.remove('on'), 3000);
}

// ------------------------------------------------------------- frame
function update(dt) {
  // timers may add timers, or drop them all (undo, a new game)
  const due = timers.filter((x) => x.at <= now);
  if (due.length) { timers = timers.filter((x) => x.at > now); for (const x of due) x.fn(); }
  for (const m of movers.slice()) {
    if (!movers.includes(m)) continue;
    m.t += dt; m.spin += dt * wisps.speed * 8;
    const q = flow(m);
    if (q.sH - m.drip > R * 1.5 && q.sH < m.path.length - R) {
      m.drip = q.sH;
      const [x, y] = m.path.at(q.sT + R * 0.2);
      parts.push({ x: x + (Math.random() - 0.5) * R * 0.5, y: y + (Math.random() - 0.5) * R * 0.5, vx: 0, vy: 0, r: R * (0.1 + Math.random() * 0.08), life: 0, max: 0.55, kind: m.kind });
    }
    if (m.t >= m.dur) land(m);
  }
  for (let i = clearing.length - 1; i >= 0; i--) {
    const it = clearing[i], e = (now - it.start) / MELT;
    // the point of light it ends as becomes a firefly
    if (e >= 0.55 && !it.out) { it.out = true; motes(cx(it.cell), cy(it.cell) - wisps.vanishPose(e).lift, it.kind); }
    if (e >= 1) clearing.splice(i, 1);
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.vx *= 1 - dt * 2;
    if (p.fly) p.x += Math.sin(p.life * 5 + p.ph) * R * 0.6 * dt;
    if (p.life >= p.max) parts.splice(i, 1);
  }
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt / (rings[i].flat ? 0.9 : 0.5); if (rings[i].t >= 1) rings.splice(i, 1); }
  for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].t += dt; if (flashes[i].t >= flashes[i].dur) flashes.splice(i, 1); }
  for (const v of vis) { if (v.blink > 0) v.blink -= dt; else if ((v.blinkIn -= dt) < 0) { v.blinkIn = 1.5 + Math.random() * 5; v.blink = 0.12; } }
  // every ball turns slowly; the chosen one turns faster
  for (let i = 0; i < N * N; i++) vis[i].spin += dt * wisps.speed * (i === sel ? 5 : 1);
  foxes.update(dt, now);
}

// the puddle gives up its light: a few fireflies rise from it, and one stays in the forest
function motes(x, y, kind) {
  for (let k = 0; k < 2; k++) {
    parts.push({ x: x + (Math.random() - 0.5) * R * 0.5, y, vx: (Math.random() - 0.5) * R, vy: -R * (1.6 + Math.random() * 1.8), g: -R * 0.6, r: R * (0.07 + Math.random() * 0.06), life: 0, max: 0.9 + Math.random() * 0.6, kind, fly: true, ph: Math.random() * TAU });
  }
  forest.release(x, y, PAL[kind].glow);
}

// where the liquid is at this moment of a move
function flow(m) {
  const tau = clamp(m.t / m.dur, 0, 1), L = m.path.length, A = 0.14, C = 0.88;
  const q = clamp((tau - A) / (C - A), 0, 1);
  return {
    tau, q, A, C,
    sH: L * ease(Math.pow(q, 0.85)), sT: L * ease(Math.pow(clamp((q - 0.2) / 0.8, 0, 1), 1.15)),
    rH: R * lerp(0.56, 0.82, q * q), rT: R * lerp(0.8, 0.27, clamp(q * 2.5, 0, 1)),
  };
}

function drawMover(m) {
  const f = flow(m), k = m.kind;
  const [x0, y0] = m.path.at(0);
  if (f.tau < f.A) {
    const e = ease(f.tau / f.A);
    wisps.draw(g, k, x0, y0, { sx: 1 + 0.32 * e, sy: 1 - 0.44 * e, eye: 'happy', t: now, spin: m.spin });
    return;
  }
  if (f.tau < f.C) {
    wisps.stream(g, k, m.path, f.sT, f.sH, f.rT, f.rH, now);
    const [hx, hy] = m.path.at(f.sH), [px, py] = m.path.at(Math.max(0, f.sH - 3)), sc = f.rH / R;
    wisps.draw(g, k, hx, hy - R + R * sc, { scale: sc, rot: clamp((hx - px) * 0.1, -0.3, 0.3), sy: 1 + clamp((py - hy) * 0.03, -0.1, 0.1), eye: 'happy', mouth: 1, t: now, spin: m.spin });
    return;
  }
  const e = (f.tau - f.C) / (1 - f.C), [x, y] = m.path.at(m.path.length);
  wisps.draw(g, k, x, y, { scale: lerp(0.82, 1, ease(e)), sy: 1 + 0.2 * Math.sin(Math.PI * e), sx: 1 - 0.1 * Math.sin(Math.PI * e), eye: 'happy', t: now, spin: m.spin });
}

// three spirals joined at the middle, in fine lines of light: each arm unwinds
// out of the centre and curls into its own eye, inside a ring that opens out
function triskele(f, e) {
  const size = R * (1.5 + 2.8 * f.str) * (0.65 + 0.35 * ease(Math.min(1, e * 2))), reveal = ease(Math.min(1, e * 2.4)), a = Math.pow(1 - e, 1.4);
  const turns = 1.6 * TAU, rot = f.rot + e * 0.8;
  for (let k = 0; k < 3; k++) {
    const phi = rot + (k * TAU) / 3, ex = f.x + Math.cos(phi) * size * 0.5, ey = f.y + Math.sin(phi) * size * 0.5;
    g.beginPath();
    for (let j = 0; j <= 36; j++) {
      const w = (j / 36) * turns * reveal, r = size * 0.5 * (1 - w / turns), an = phi + Math.PI + w;
      if (j) g.lineTo(ex + Math.cos(an) * r, ey + Math.sin(an) * r); else g.moveTo(ex + Math.cos(an) * r, ey + Math.sin(an) * r);
    }
    g.strokeStyle = PAL[f.kinds[k % f.kinds.length]].glow;
    g.globalAlpha = a * 0.25; g.lineWidth = R * 0.32; g.stroke();
    g.globalAlpha = a * 0.85; g.lineWidth = Math.max(1, R * 0.07); g.stroke();
  }
  g.strokeStyle = '#ffe9b0';
  for (let i = 0; i < (f.str > 0.5 ? 2 : 1); i++) {
    const rr = size * (1.05 + i * 0.28) * (0.8 + 0.4 * ease(e));
    g.globalAlpha = a * (0.5 - i * 0.18); g.lineWidth = Math.max(0.8, R * 0.04);
    g.beginPath(); g.arc(f.x, f.y, rr, 0, TAU); g.stroke();
  }
}

function draw() {
  const t = now, dt = Math.min(0.05, now - draw.prev || 0.016);
  draw.prev = now;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  forest.drawBack(g, t, dt);
  foxes.draw(g, t, true);

  // the board hangs from the branches on two cords
  g.strokeStyle = 'rgba(14,10,8,.85)'; g.lineWidth = Math.max(1.2, B.s * 0.004);
  g.beginPath(); g.moveTo(B.x + B.s * 0.14, B.y + 2); g.lineTo(B.x + B.s * 0.11, -4); g.moveTo(B.x + B.s * 0.86, B.y + 2); g.lineTo(B.x + B.s * 0.89, -4); g.stroke();
  g.drawImage(boardSprite, B.x - boardPad, B.y - boardPad, B.s + boardPad * 2, B.s + boardPad * 2);

  const lead = movers[movers.length - 1];
  const look = lead ? lead.path.at(flow(lead).sH) : pointer.on ? [pointer.x, pointer.y] : null;
  // a cell a wisp is still flowing into stays empty until it lands; a wisp
  // that has left the board in truth stays in view until its melt begins
  const incoming = new Set(movers.map((m) => m.to)), ghosts = new Map();
  for (const it of clearing) if (now < it.start && !incoming.has(it.cell)) ghosts.set(it.cell, it.kind);
  const shownAt = (i) => (ghosts.has(i) ? ghosts.get(i) : incoming.has(i) ? 0 : board[i]);

  // marks on the cells: where the chosen wisp can go, and the way to the cell under the pointer
  if (sel >= 0 && board[sel] && phase === 'idle') {
    const p = PAL[board[sel]];
    g.fillStyle = p.light;
    for (let i = 0; i < N * N; i++) if (reach && reach[i] && !ghosts.has(i)) {
      g.globalAlpha = 0.13 + 0.05 * Math.sin(t * 2.4 + i * 0.7);
      g.beginPath(); g.arc(cx(i), cy(i), R * 0.09, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    if (hoverPath) {
      for (let k = 1; k < hoverPath.length; k++) {
        const c = hoverPath[k], pulse = 0.5 + 0.5 * Math.sin(t * 7 - k * 0.9);
        g.globalAlpha = 0.45 + 0.4 * pulse; g.fillStyle = p.glow;
        g.beginPath(); g.arc(cx(c), cy(c), R * (k === hoverPath.length - 1 ? 0.24 : 0.12 + 0.05 * pulse), 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
  }

  // light: glows and the threads between wisps in a row
  g.globalCompositeOperation = 'lighter';
  // a big clear lights up the clearing, warmest at its heart
  for (const f of flashes) {
    const e = f.t / f.dur, a = Math.pow(1 - e, 2), k = f.kinds[0];
    if (f.str > 0.2) wisps.glow(g, k, f.x, f.y, Math.max(W, H) * (0.5 + 0.5 * f.str) * (0.8 + 0.2 * ease(Math.min(1, e * 3))), a * 0.2 * f.str);
    f.kinds.forEach((kk, j) => wisps.glow(g, kk, f.x + Math.cos(f.rot + j * 2.1) * R * j, f.y + Math.sin(f.rot + j * 2.1) * R * j, R * (3 + 6 * f.str) * (0.7 + 0.3 * ease(Math.min(1, e * 4))), a * (0.3 + 0.25 * f.str)));
    // beams along the lines that left
    const ab = Math.pow(1 - e, 1.6);
    g.lineCap = 'round';
    for (const b of f.beams) {
      const k = clamp(f.t / 0.25, 0, 1), x0 = cx(b.a), y0 = cy(b.a), x1 = cx(b.b), y1 = cy(b.b), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      const ax = lerp(mx, x0 - (x1 - x0) * 0.08, k), ay = lerp(my, y0 - (y1 - y0) * 0.08, k), bx = lerp(mx, x1 + (x1 - x0) * 0.08, k), by = lerp(my, y1 + (y1 - y0) * 0.08, k);
      g.strokeStyle = PAL[b.kind].glow;
      g.globalAlpha = ab * 0.22; g.lineWidth = R * (0.8 + 0.5 * f.str); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      g.globalAlpha = ab * 0.55; g.lineWidth = Math.max(1, R * 0.08); g.stroke();
    }
  }
  for (const l of links) {
    g.strokeStyle = PAL[l.kind].glow; g.lineCap = 'round';
    g.globalAlpha = (0.05 + 0.045 * (l.len - 3)) * (0.75 + 0.25 * Math.sin(t * 2 + l.a));
    g.lineWidth = R * 1.1; g.beginPath(); g.moveTo(cx(l.a), cy(l.a)); g.lineTo(cx(l.b), cy(l.b)); g.stroke();
    g.globalAlpha *= 1.6; g.lineWidth = R * 0.3; g.stroke();
  }
  for (let i = 0; i < N * N; i++) {
    const k = shownAt(i);
    if (!k) continue;
    const grown = clamp((now - vis[i].born) / 0.38, 0, 1);
    wisps.glow(g, k, cx(i), cy(i), R * (2.15 + (sel === i ? 0.5 : 0)) * lerp(0.4, 1, grown), 0.55 + 0.12 * Math.sin(t * 1.7 + vis[i].ph) + (sel === i ? 0.3 : 0));
  }
  for (const b of next) if (now >= b.born) wisps.glow(g, b.kind, cx(b.cell), cy(b.cell) + R * 0.6, R * 0.95, 0.5 + 0.2 * Math.sin(t * 2.2 + b.cell));
  for (const it of clearing) {
    const e = (now - it.start) / MELT;
    if (e >= 0 && e < 1) wisps.glow(g, it.kind, cx(it.cell), cy(it.cell) - wisps.vanishPose(e).lift, R * (2.4 + 0.6 * e), 0.6 * (1 - e));
  }
  for (const m of movers) { const f = flow(m), [hx, hy] = m.path.at(f.sH); wisps.glow(g, m.kind, hx, hy, R * 2.3, 0.8); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

  // buds: small sleepers in the cells where wisps will grow
  for (const b of next) {
    if (shownAt(b.cell)) continue;
    const e = clamp((now - b.born) / 0.3, 0, 1);
    if (e <= 0) continue;
    wisps.draw(g, b.kind, cx(b.cell), cy(b.cell), { scale: 0.38 * backOut(e), sy: 1 + 0.05 * Math.sin(t * 2.2 + b.cell), eye: 'sleep', t, spin: vis[b.cell].spin });
  }

  // the wisps
  for (let i = 0; i < N * N; i++) {
    const k = shownAt(i);
    if (!k) continue;
    const v = vis[i], x0 = cx(i), y0 = cy(i);
    let x = x0, y = y0, sx = 1, sy = 1, scale = 1, eye = v.blink > 0 ? 'shut' : 'open', mouth = 0;
    const tb = (now - v.born) / 0.38;
    if (tb < 0) { scale = 0.38; eye = 'sleep'; } else if (tb < 1) { scale = lerp(0.38, 1, backOut(tb)); eye = 'happy'; }
    const br = Math.sin(t * 2 + v.ph) * 0.025;
    sy += br; sx -= br * 0.7;
    const tj = now - v.jel;
    if (tj >= 0 && tj < 0.8) { const e = v.amp * Math.exp(-tj * 6) * Math.cos(tj * 21); sy -= e; sx += e * 0.8; if (tj < 0.35 && v.amp > 0.2) eye = 'happy'; }
    const ts = now - v.shake;
    if (ts >= 0 && ts < 0.45) { x += Math.sin(ts * 42) * R * 0.14 * (1 - ts / 0.45); eye = 'shut'; }
    let lk = [Math.sin(t * 0.31 + v.ph) * 0.5, Math.sin(t * 0.23 + v.ph * 2) * 0.3];
    if (look) { const dx = look[0] - x0, dy = look[1] - y0, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / (R * 3)); lk = [(dx / d) * m, (dy / d) * m]; }
    if (sel === i) {
      const b = Math.abs(Math.sin((now - selAt) * 6.2)), sq = Math.pow(1 - b, 3);
      y -= b * R * 0.3; sy += 0.07 * b - 0.17 * sq; sx += -0.04 * b + 0.14 * sq;
      eye = v.blink > 0 ? 'shut' : 'wide'; mouth = 1;
    }
    if (ghosts.has(i)) { eye = 'happy'; mouth = 1; }
    if (phase === 'over') { eye = 'sleep'; lk = [0, 0.4]; }
    g.fillStyle = 'rgba(0,4,10,.34)';
    g.beginPath(); g.ellipse(x0, y0 + R * 0.98, R * 0.8 * scale * (1 - (y0 - y) / (R * 1.2)), R * 0.17 * scale, 0, 0, TAU); g.fill();
    wisps.draw(g, k, x, y, { scale, sx, sy, look: lk, eye, mouth, t, spin: v.spin });
  }

  // lines on their way out go up as light (the fireflies rise in update())
  for (const it of clearing) {
    const e = (now - it.start) / MELT;
    if (e > 0 && e < 1) wisps.vanish(g, it.kind, cx(it.cell), cy(it.cell), e, it.seed, t, it.spin);
  }
  for (const m of movers) drawMover(m);

  for (const p of parts) {
    if (p.fly) continue;
    const e = p.life / p.max, c = PAL[p.kind], r = p.r * (1 - e * e);
    g.fillStyle = c.base; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
    g.fillStyle = c.light; g.beginPath(); g.arc(p.x - r * 0.25, p.y - r * 0.3, r * 0.45, 0, TAU); g.fill();
  }
  g.globalCompositeOperation = 'lighter';
  for (const p of parts) {
    if (!p.fly) continue;
    const e = p.life / p.max, a = Math.sin(Math.PI * Math.min(1, e * 1.2)) * (0.75 + 0.25 * Math.sin(p.life * 13 + p.ph));
    wisps.glow(g, p.kind, p.x, p.y, p.r * 5, a * 0.9);
    g.globalAlpha = a; g.fillStyle = PAL[p.kind].light; g.beginPath(); g.arc(p.x, p.y, p.r * 0.7, 0, TAU); g.fill();
  }
  for (const q of rings) {
    const e = 1 - Math.pow(1 - q.t, 3);
    g.strokeStyle = PAL[q.kind].glow; g.globalAlpha = (1 - q.t) * (q.flat ? 0.3 : 0.8); g.lineWidth = R * (q.flat ? 0.05 : 0.16) * (1 - q.t) + 0.5;
    // a ripple from a melting ball stays inside its own cell
    const rr = R * (q.flat ? 0.95 + e * 0.5 : 0.9 + e * 1.3);
    g.beginPath(); g.ellipse(q.x, q.y, rr, rr * (q.flat || 1), 0, 0, TAU); g.stroke();
  }
  // for the bigger clears a triskele of light unfurls over the place
  for (const f of flashes) {
    const e = f.t / f.dur;
    if (f.spiral) triskele(f, e);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

  foxes.draw(g, t, false);
  forest.drawFront(g, t, dt);
}

function frame(ms) {
  const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
  last = ms; now += dt;
  if (!frame.held) { update(dt); draw(); }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------- input
function cellAt(x, y) {
  const c = Math.floor((x - B.gx) / B.cs), r = Math.floor((y - B.gy) / B.cs);
  return c >= 0 && r >= 0 && c < N && r < N ? idx(c, r) : -1;
}
canvas.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = e.pointerType === 'mouse';
  const h = cellAt(e.clientX, e.clientY);
  if (h !== hover) { hover = h; peek(); }
  canvas.style.cursor = phase === 'idle' && h >= 0 && (board[h] || (sel >= 0 && reach && reach[h])) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { pointer.on = false; hover = -1; hoverPath = null; });
canvas.addEventListener('pointerdown', (e) => {
  sound.start();
  // a tap beside the open sound panel only closes it
  if (panel.open || chooser.open) { panel.close(); chooser.close(); return; }
  const i = cellAt(e.clientX, e.clientY);
  if (e.pointerType !== 'mouse') { hover = -1; hoverPath = null; }
  if (i >= 0) tap(i); else if (phase === 'idle' && sel >= 0) select(-1);
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sel >= 0) select(-1);
  if ((e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') && phase === 'idle') undo();
});

function begin(fresh) {
  sound.start();
  if (fresh) newGame();
  $('title').classList.remove('on'); $('end').classList.remove('on'); $('hud').classList.add('on');
  phase = 'idle'; hud();
}
$('begin').onclick = () => begin(false);
$('fresh').onclick = () => begin(true);
$('replay').onclick = () => begin(true);
// starting over throws the board away, so it takes two taps
let armed = 0;
$('again').onclick = () => {
  if (phase === 'over') { begin(true); return; }
  if (phase !== 'idle') return;
  if (score === 0 && !undoState || performance.now() - armed < 3600) { armed = 0; $('note').classList.remove('on'); begin(true); return; }
  armed = performance.now(); note('Tap again to restart');
};
$('undo').onclick = undo;
// background sound and game sounds have a switch and a volume each
const panel = soundPanel({
  store, button: $('snd'),
  onChange({ music, fx }, which, done) {
    // the first call only reports the saved levels; sound may not start before a tap
    if (which) sound.start();
    sound.setLevels(music, fx);
    if (which === 'fx' && done) sound.select(2);
  },
});

// the balls: a few sets to choose from, kept for the next visit
const chooser = createChooser({
  button: $('look'), current: wisps.skin,
  onPick(id) {
    store.set('skin', id);
    wisps.setSkin(id);
    layout();
    for (const v of vis) { v.jel = now; v.amp = 0.14; }
  },
});

let resizeTimer = 0;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });

// ------------------------------------------------------------- start
layout();
if (load()) {
  $('begin').textContent = 'Continue'; $('fresh').hidden = false;
  for (const k of freedKinds) forest.release(null, null, PAL[k].glow);
  for (let i = 0; i < invited; i++) foxes.invite();
  findLinks(); hud();
} else { invited = 0; freedKinds = []; newGame(); }
phase = 'title';
requestAnimationFrame((ms) => { last = ms; requestAnimationFrame(frame); });
// the hand-written font changes the look of the z over a sleeping fox; nothing else waits for it
if (document.fonts && document.fonts.load) document.fonts.load("700 20px Caveat").catch(() => {});

if (new URLSearchParams(location.search).has('debug')) {
  window.__dbg = {
    get state() { return { board: Array.from(board), next, score, shownScore, phase, sel, freed, invited, movers: movers.length, clearing: clearing.length, foxes: foxes.list }; },
    // cells: [col, row, kind]; buds (optional): [col, row, kind] for the next three
    set(cells, buds) {
      sel = -1; reach = null; settleAll(); board.fill(0); for (const [c, r, k] of cells) board[idx(c, r)] = k;
      if (buds) next = buds.map(([c, r, k]) => ({ cell: idx(c, r), kind: k, born: now })); else pickNext();
      findLinks(); phase = 'idle'; hud();
    },
    fill(n) { const free = emptyCells(board); while (free.length > n) board[free.splice((Math.random() * free.length) | 0, 1)[0]] = randomKind(); next = []; pickNext(); findLinks(); },
    tap(c, r) { tap(idx(c, r)); },
    center(c, r) { return [cx(idx(c, r)), cy(idx(c, r))]; },
    invite() { return foxes.invite(); },
    // a hidden tab gets no frames; this runs them by hand
    hold(v = true) { frame.held = v; },
    step(sec) { for (let i = 0; i < sec * 60; i++) { now += 1 / 60; update(1 / 60); } draw(); },
    sheet(t = 0) { frame.held = true; g.setTransform(dpr, 0, 0, dpr, 0, 0); sheet(g, W, H, t); },
    foxes, forest, wisps,
    get clearing() { return clearing; },
    get now() { return now; },
  };
}
