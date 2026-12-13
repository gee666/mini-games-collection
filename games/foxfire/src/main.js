// Color Lines: the old game of Lines, played with wisps in a night forest.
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
import { artwork, watchArtwork } from './artwork.js?v=284237ff';
import { onGraphicsRestore } from '../../../shared/recovery.js?v=284237ff';
import { N, KINDS, WILD, idx, col, row, findPath, reachable, findLines, lineKind, points, emptyCells } from './rules.js?v=284237ff';
import { createForest } from './forest.js?v=284237ff';
import { nightfall } from './nightfall.js?v=284237ff';
import { createFoxes, sheet } from './fox.js?v=284237ff';
import { createWisps, smoothPath, PAL } from './wisps.js?v=284237ff';
import { DEFAULT_SKIN, skinById } from './skins.js?v=284237ff';
import { createChooser } from './chooser.js?v=284237ff';
import { createSound } from './audio.js?v=284237ff';
import { gameStorage } from '../../../shared/storage.js?v=284237ff';
import { soundPanel } from '../../../shared/sound-panel.js?v=284237ff';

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
let drag = null, record = false, ending = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const thumbMode = matchMedia('(any-pointer: coarse), (max-width: 650px), (max-height: 500px)');
let undoLeft = store.get('undoLeft', false);
const MELT = 0.8;
const pointer = { x: 0, y: 0, on: false };
const vis = Array.from({ length: N * N }, () => ({ ph: Math.random() * TAU, spin: Math.random(), blink: 0, blinkIn: 1 + Math.random() * 5, born: -9, jel: -9, amp: 0, shake: -9 }));
wisps.setSkin(skinById(store.get('skin', DEFAULT_SKIN)).id);

const cx = (i) => B.gx + (col(i) + 0.5) * B.cs;
const cy = (i) => B.gy + (row(i) + 0.5) * B.cs;
const after = (sec, fn) => timers.push({ at: now + sec, fn });
const randomKind = () => (Math.random() < MOON_CHANCE ? WILD : 1 + ((Math.random() * KINDS) | 0));

// ------------------------------------------------------------- layout
function place(id, left, top, width, height) {
  Object.assign($(id).style, {left:left+'px',top:top+'px',right:'auto',width:width+'px',height:typeof height==="number"?height+"px":height});
}

function layout(restoring = false) {
  const previous = B, sameScreen = W === innerWidth && H === innerHeight;
  W = innerWidth; H = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (W * H)));
  canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr);
  const safe = $('safe').getBoundingClientRect();
  const {width:w,height:h,left,top} = safe;
  const title = phase === 'title', wide = w >= h*1.08 || h < 456 && w > 475;
  const s = wide ? Math.min(h-16,w-202,w*.72) : Math.min(w-12,h-216);
  const x = left+(w-s)/2, y = top+(wide ? (h-s)/2 : Math.max(139,(h-s)*.42));
  const pad = s*.038, cs = (s-pad*2)/N;
  B = {x,y,s,pad,cs,gx:x+pad,gy:y+pad};
  R = cs*wisps.fill;
  for (const m of movers) m.path=smoothPath(m.cells.map(i=>[cx(i),cy(i)]));
  const side=(w-s)/2, stack=wide && side<170 && !title;
  $('hud').classList.toggle('wide',wide);
  $('hud').classList.toggle('stack',stack);
  const statsW=wide?Math.min(side-16,164):Math.min(w-18,420);
  const statsH=wide?clamp(h*.47,176,275):clamp(y-top-72,64,78);
  const statsY=wide?top+Math.max(7,h*.32-statsH/2):y-statsH-10;
  place('stats',left+(wide?side:w)/2-statsW/2,statsY,statsW,statsH);
  const movesY=top+9+(stack?99:0);
  const thumb = thumbMode.matches;
  $('hud').classList.toggle('thumb',thumb);
  const movesW = thumb ? 44 : 96;
  place('moves',left+(wide?w-side/2-movesW/2:12),wide&&!stack?top+68:movesY,movesW,44);
  if (thumb) place('undo',undoLeft ? left+16 : safe.right-76,safe.bottom-72,60,60);
  else $('undo').removeAttribute('style');
  place('tools',safe.right-(wide&&!title?side/2+(stack?46.5:74):160),top+9,stack?93:148,stack?93:44);
  const reserve=thumb&&!wide ? 80 : 0;
  const noteW=wide?Math.min(side-6,240):Math.min(330,w-12-reserve);
  const noteX=wide ? (thumb&&undoLeft ? w-side/2 : side/2) : (w+(undoLeft?reserve:-reserve))/2;
  place('note',left+noteX-noteW/2,wide?statsY+statsH+5:y+s+7,noteW,"auto");
  $('note').style.fontSize=wide&&side<150?'15px':'19px';
  const hz = title ? H*.78 : wide ? H*.735 : y+s+(H-y-s)*.34;
  const u = title ? Math.min(W*.21,H*.143) : wide ? Math.min(side*.44,H*.21) : Math.min((H-y-s)*.44,W*.23,148);
  const env = {w:W,h:H,dpr,hz,u,statsBottom:statsY+statsH,board:title?{x:0,y:0,s:hz}:B,wide:wide&&!title,title,stack};
  forest.layout(env, restoring);
  // Repositioning the foxes interrupts their walks. Leave them alone on resume.
  if (!restoring || !sameScreen || previous.x !== x || previous.y !== y || previous.s !== s) {
    foxes.layout({...env,board:wide || title ? env.board : {...B,y:y+(H-y-s)*.25}});
  }
  wisps.layout(R,dpr,restoring);
  paintBoard();
  if (ending) {
    ending.rect = $('endArt').getBoundingClientRect();
    ending.still = false;
  }
  hud();
}

// A brass inlay around nine rows of individually washed slate tiles.
function paintBoard() {
  const {s,cs,pad}=B;
  boardPad=s*.06;
  boardSprite=artwork();
  boardSprite.width=boardSprite.height=Math.ceil((s+boardPad*2)*dpr);
  const c=boardSprite.getContext('2d');
  c.scale(dpr,dpr); c.translate(boardPad,boardPad);
  const round=(x,y,w,r,fill,line,weight)=>{
    c.beginPath(); c.roundRect(x,y,w,w,r);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke()}
  };
  c.shadowColor='#0a1227aa';c.shadowBlur=pad*dpr;c.shadowOffsetY=pad*dpr*.5;
  round(0,0,s,pad*1.6,'#142039','#542c3b',3);
  c.shadowColor='transparent';
  round(0,0,s,pad*1.6,null,'#f4c68d',1.5);
  round(pad*.24,pad*.24,s-pad*.48,pad*1.36,null,'#947459',1);
  round(pad*.8,pad*.8,s-pad*1.6,pad*.78,'#101e33','#d1a575',1);
  for(let i=0;i<N*N;i++){
    const x=pad+col(i)*cs,y=pad+row(i)*cs;
    round(x+cs*.022,y+cs*.022,cs*.956,cs*.18,i%2?'#284257':'#243b51','#74998f56',.8);
    c.save();c.clip();
    for(let j=0;j<22;j++){
      c.fillStyle=j%3?'#abdacc09':'#111a3d12';
      c.beginPath();c.ellipse(x+cs*Math.random(),y+cs*Math.random(),cs*Math.random()*.6,cs*Math.random()*.35,-.5,0,TAU);c.fill();
    }
    c.restore();
  }
  c.translate(s/2,s/2);
  for(let i=0;i<4;i++){
    c.rotate(TAU/4);
    c.save();c.translate(-s/2,-s/2);c.scale(pad,pad);
    c.fillStyle='#ffda8d';c.strokeStyle='#d9ab71';c.lineWidth=.055;
    c.fill(new Path2D('M.8 .2Q.83 .75 1.45 .8Q.83 .85 .8 1.45Q.75 .85 .2 .8Q.75 .75 .8 .2'));
    for(const k of [1,-1]){
      c.save();if(k<0)c.transform(0,1,1,0,0,0);
      c.stroke(new Path2D('M1 .9Q1.5 .35 2.3 .42C3.4 .53 4 .7 4.9 .42C3.7 .9 3 .55 2.3 .7Q1.45 .68 1 .9'));
      c.restore();
    }
    c.restore();
    c.save(); c.translate(0,-s/2+pad*.5); c.scale(pad,pad);
    c.fillStyle='#ecc48a';
    c.fill(new Path2D('M-2 0L-.5 -.07 0 -.34 .5 -.07 2 0 .5 .07 0 .34 -.5 .07Z'));
    c.restore();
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
  movers = []; clearing = []; timers = []; flashes = []; parts = []; rings = []; drag = null;
  document.querySelectorAll(".float").forEach(el => el.remove());
  for (const v of vis) { v.born = Math.min(v.born, now); }
  for (const b of next) b.born = Math.min(b.born, now);
  shownScore = score; shownFreed = freed;
}

function newGame() {
  forest.reset(); foxes.reset(); record = false; invited = 0; freedKinds = [];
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
  pickNext();
  findLinks(); hud();
}

function save() {
  store.set('state', { b: Array.from(board), n: next.map((b) => [b.cell, b.kind]), s: score, f: freed, k: freedKinds, i: invited, crown: forest.saveCrown() });
}

function load() {
  const st = store.get('state', null);
  if (!st || !Array.isArray(st.b) || st.b.length !== N * N || !Array.isArray(st.n)) return false;
  if (!st.b.some((k) => !k) || !st.b.some((k) => k)) return false;
  if (st.b.some((k) => !(k >= 0 && k <= WILD))) return false;
  forest.restoreCrown(st.crown);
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

  if (i < 0) { $('note').classList.remove('on'); return; }
  sound.select(board[i]); peek();
  if (!reach.some(Boolean)) note('No way out');
  else if (board[i]===WILD) note('Moon matches any color');
  else $('note').classList.remove('on');
}

function peek() {
  hoverPath = sel >= 0 && hover >= 0 && !board[hover] ? findPath(board, sel, hover) : null;
}

// a wisp that has already left the board but has not started to melt yet
const doomed = (i) => clearing.some((c) => c.cell === i && now < c.start);

function tap(i) {
  if (phase !== 'idle') return;
  if (board[i]) { if (sel === i) select(-1); else select(i); return; }
  if (sel < 0) return;
  if (doomed(i)) return;
  const path = findPath(board, sel, i);
  if (!path) { vis[sel].shake = now; sound.no(); note("Path blocked"); return; }
  move(sel, i, path);
}

// The whole move, at once. What it leaves for the eye goes into the plan,
// which the flowing wisp carries and lays out when it lands.
function move(from, to, path) {
  // a wisp still flowing into this cell arrives at once, and so does every one that set off before it
  while (movers.some((m) => m.to === from)) land(movers[0]);
  armed = null; $('note').classList.remove('on');
  undoState = { crown:forest.saveCrown(), k:freedKinds.slice(), invited, b: board.slice(), n: next.map((b) => ({ ...b, born: -9 })), s: score, f: freed, c: combo };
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
  const own = Math.min(0.5, 0.16 + 0.032 * (path.length - 1)), prev = movers[movers.length - 1];
  const dur = Math.max(own, prev ? prev.dur - prev.t + 0.06 : 0);
  movers.push({ cells:path, kind, to, steps: path.length - 1, path: smoothPath(path.map((c) => [cx(c), cy(c)])), t: 0, dur, drip: 0, plan, combo, spin: vis[from].spin });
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
  if (score > best) {record=true;best=score;store.set('best',best);}
  while (invited < FOX_AT.length && score >= FOX_AT[invited]) {
    invited++;
    if (foxes.invite()) after(1.6, () => sound.fox());
  }
  const beams = lines.map((l, i) => ({ a: l[0], b: l[l.length - 1], kind: lk[i] }));
  const flight = forest.remember(beams);
  return { entries, pts, n, beams, flight, L: lines.length, kinds: [...kinds] };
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
    after(t + 0.2, () => startEnding(to));
    return;
  }
  after(t + 0.15, () => {
    if (movers.length || phase !== 'idle') return;
    findLinks();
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
  forest.awaken(S.flight, now);
  sound.clear(S.n, streak, S.L, str);
  foxes.cheer(str > 0.25 || streak > 1 ? 2 : 1);
  const color = S.L > 1 || str > 0.45 ? '#ffe9b0' : PAL[S.kinds[0]].light;
  floater(S.pts, S.L, mx, my - R, color, str);
  flashes.push({ x: mx, y: my, t: 0, dur: 1.1 + 1.1 * str, str, kinds: S.kinds, beams: S.beams, rot: Math.random() * TAU, spiral: S.L > 1 || S.n > 5 });
}

function startEnding(last) {
  sound.over();
  panel.close(); chooser.close();
  $('hud').inert = true;
  $('hud').style.visibility = 'hidden';
  $('end').classList.remove('done');
  $('end').classList.add('on');
  ending = { last, history: forest.saveCrown().slice(-4), at: now, rect: $('endArt').getBoundingClientRect() };
  if (reduced.matches) finishEnding();
  else {
    $('skip').focus({preventScroll:true});
    const run = ending;
    for (const [delay,kind] of [[2.65,run.history.at(-1)?.[0].kind ?? board[last]], [4.18,board[last]]]) {
      after(delay, () => { if (ending === run && !run.done) sound.echo(kind); });
    }
  }
}

function finishEnding() {
  ending.done = true;
  ending.at = Math.min(ending.at, now - 5.2);
  $('end').classList.add('done');
  $('replay').focus({preventScroll:true});
}

function over() {
  phase = 'over'; sel = -1; undoState = null;

  store.remove('state');
  $('endText').textContent = fmt(score);
  $('endBest').textContent = record && score === best ? 'New best' : 'Best ' + fmt(best);
  hud();
}

function undo() {
  if (phase !== 'idle' || !undoState) return;
  armed=null;
  $('note').classList.remove('on');
  if (invited!==undoState.invited) {
    foxes.reset(); invited=undoState.invited;
    for(let i=0;i<invited;i++) foxes.invite();
  }
  freedKinds=undoState.k; forest.reset();
  forest.restoreCrown(undoState.crown);
  for(const k of freedKinds) forest.release(null,null,PAL[k].glow);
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
  $('best').textContent = fmt(best);
  const digits = Math.max(4,fmt(best).length);
  const width = parseFloat($('stats').style.width) / ($('hud').classList.contains('wide')?1:3);
  $('stats').style.setProperty('--number',Math.min(31,width*1.37/digits)+'px');
  const preview = $('next'), p = preview.getContext('2d');
  preview.width = 306; preview.height = 90;
  const ratio = (wisps.skin==='wisps'?32:42)/R;
  p.scale(ratio,ratio);
  next.forEach(({kind},i)=>wisps.draw(p,kind,(153+100*(i-(next.length-1)/2))/ratio,(wisps.skin==='wisps'?54:45)/ratio,{t:now}));
  $('freed').textContent = shownFreed ? fmt(shownFreed) + ' set free' : '';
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
  if (ending?.still && reduced.matches) return;
  forest.drawBack(g, t, PAL, !ending);
  foxes.draw(g, t, true);
  if (ending) {
    ending.still = reduced.matches;
    if (!ending.done && (ending.still || now-ending.at >= 5.2)) finishEnding();
    foxes.draw(g,t,false); forest.drawFront(g,t,dt);
    nightfall(g, reduced.matches ? 5.2 : now-ending.at, ending.rect, {
      board, last:ending.last, history:ending.history, B, R, wisps, vis, slate:boardSprite, pad:boardPad, w:W, h:H
    });
    return;
  }

  if (phase === 'title') {
    foxes.draw(g,t,false); forest.drawFront(g,t,dt); return;
  }
  g.drawImage(boardSprite, B.x - boardPad, B.y - boardPad, B.s + boardPad * 2, B.s + boardPad * 2);

  const lead = movers[movers.length - 1];
  const look = lead ? lead.path.at(flow(lead).sH) : pointer.on ? [pointer.x, pointer.y] : null;
  // a cell a wisp is still flowing into stays empty until it lands; a wisp
  // that has left the board in truth stays in view until its melt begins
  const incoming = new Set(movers.map((m) => m.to)), ghosts = new Map();
  for (const it of clearing) if (now < it.start && !incoming.has(it.cell)) ghosts.set(it.cell, it.kind);
  const shownAt = (i) => (ghosts.has(i) ? ghosts.get(i) : incoming.has(i) ? 0 : board[i]);

  // Keep the selection distinct from the route.
  const ring = (i, color, r) => {
    g.beginPath();g.arc(cx(i),cy(i),r,0,TAU);
    g.strokeStyle=color;g.lineWidth=Math.max(1.6,R*.1);g.stroke();
  };
  if (sel >= 0) {
    g.fillStyle='#ffefbc28';
    g.fillRect(cx(sel)-B.cs/2,cy(sel)-B.cs/2,B.cs,B.cs);
    ring(sel,'#fff4ce',B.cs*.48);
  }

  // marks on the cells: where the chosen wisp can go, and the way to the cell under the pointer
  if (sel >= 0 && board[sel] && phase === 'idle') {
    const p = PAL[board[sel]];
    g.fillStyle = p.light;
    for (let i = 0; i < N * N; i++) if (reach && reach[i] && !ghosts.has(i)) {
      g.globalAlpha = 0.47 + 0.09 * Math.sin(t * 2.4 + i * 0.7);
      g.beginPath(); g.arc(cx(i), cy(i), R * 0.115, 0, TAU); g.fill();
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
    wisps.glow(g, k, cx(i), cy(i), R * (2.15 + (sel === i ? 0.5 : 0)) * lerp(0.4, 1, grown), 0.26 + 0.08 * Math.sin(t * 1.7 + vis[i].ph) + (sel === i ? 0.3 : 0));
  }
  for (const b of next) if (now >= b.born) wisps.glow(g, b.kind, cx(b.cell), cy(b.cell), R * 0.95, 0.5 + 0.2 * Math.sin(t * 2.2 + b.cell));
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
    const scale = .46*backOut(e);
    g.setLineDash([2.4,3]);
    g.lineWidth=1; g.strokeStyle=PAL[b.kind].light; g.globalAlpha=.62;
    g.beginPath();g.arc(cx(b.cell),cy(b.cell),R*scale*1.4,0,TAU);g.stroke();g.setLineDash([]);g.globalAlpha=1;
    wisps.draw(g, b.kind, cx(b.cell), cy(b.cell)-R*(1-scale), { scale, sy: 1 + 0.05 * Math.sin(t * 2.2 + b.cell), eye: 'sleep', t, spin: vis[b.cell].spin });
  }

  // the wisps
  for (let i = 0; i < N * N; i++) {
    const k = shownAt(i);
    if (!k) continue;
    const v = vis[i], x0 = cx(i), y0 = cy(i);
    let x = x0, y = y0, sx = 1, sy = 1, scale = 1, eye = v.blink > 0 ? 'shut' : 'open', mouth = 0;
    const tb = (now - v.born) / 0.38;
    if (tb < 0) { scale = 0.46; eye = 'sleep'; } else if (tb < 1) { scale = lerp(0.46, 1, backOut(tb)); eye = 'happy'; }
    y -= R*(1-scale);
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
      y -= b * R * 0.18; sy += 0.07 * b - 0.17 * sq; sx += -0.04 * b + 0.14 * sq;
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
  // A draw can throw while the browser is restoring a backing store.
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
  last = ms; now += dt;
  if (!frame.held) { update(dt); draw(); }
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
  if (!e.isPrimary || e.button !== 0 || phase !== 'idle') return;
  if (panel.open || chooser.open) { panel.close(); chooser.close(); return; }
  sound.start();
  const i = cellAt(e.clientX,e.clientY);
  if (e.pointerType !== 'mouse') { hover=-1; hoverPath=null; }
  if (i<0) {
    select(-1);
    if (foxes.list.some(f=>Math.hypot(e.clientX-f.x,e.clientY-f.y)<B.cs*2)) {foxes.cheer(2);sound.fox()}
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  if (board[i] && vis[i].born === Infinity) return;
  drag={id:e.pointerId,i,deselect:i===sel};
  if (board[i] && i!==sel) select(i);
});
canvas.addEventListener('pointerup',e=>{
  if (drag?.id!==e.pointerId) return;
  const {i,deselect}=drag; drag=null;
  const to=cellAt(e.clientX,e.clientY);
  if (to<0) return;
  if (to===i && board[i]) { if (deselect) select(-1); return; }
  if (!board[to]) tap(to);
});
canvas.addEventListener('pointercancel',()=>{drag=null;hoverPath=null});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sel >= 0) select(-1);
  if ((e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') && phase === 'idle') undo();
});

function begin(fresh) {
  sound.start(); panel.close(); chooser.close();
  clearTimeout(noteTimer); $('note').classList.remove('on');
  $('title').classList.remove('on'); $('end').classList.remove('on'); $('hud').classList.add('on');
  ending = null; $('hud').inert = false; $('hud').style.visibility = '';
  phase = 'idle'; armed=null;
  layout();
  if (fresh || !hasSave) newGame();
  else {
    foxes.reset();
    for(const k of freedKinds) forest.release(null,null,PAL[k].glow);
    for(let i=0;i<invited;i++) foxes.invite();
    findLinks();
  }
  save(); hud();
}
$('begin').onclick = () => begin(false);
$('fresh').onclick = () => begin(true);
$('replay').onclick = () => begin(true);
$('skip').onclick = finishEnding;
$('watch').onclick = () => startEnding(ending.last);
// starting over throws the board away, so it takes two taps
let armed = null;
$('again').onclick = () => {
  if (phase === 'over') { begin(true); return; }
  if (phase !== 'idle') return;
  if (armed !== null && performance.now() - armed < 3000) { armed = null; $('note').classList.remove('on'); begin(true); return; }
  armed = performance.now(); note('Tap again to restart');
};
$('undo').onclick = undo;
// background sound and game sounds have a switch and a volume each
const panel = soundPanel({
  store, button: $('snd'),
  onChange({ music, fx }, which, done) {
    // the first call only reports the saved levels; sound may not start before a tap
    sound.setLevels(music, fx);
    if (which && (music || fx)) sound.start();
    if (which === 'fx' && done) sound.select(2);
  },
});

// the balls: a few sets to choose from, kept for the next visit
const chooser = createChooser({
  button: $('look'), current: wisps.skin, undoLeft,
  onHand(left) {
    undoLeft = left;
    store.set('undoLeft', left);
    layout();
  },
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
watchArtwork(onGraphicsRestore(() => {
  clearTimeout(resizeTimer);
  chooser.invalidate();
  layout(true);
}));
layout();
const hasSave = load();
if (hasSave) {
  $('begin').textContent = 'Continue'; $('fresh').hidden = false;
}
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
