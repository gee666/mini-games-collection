// Harebell: a hare runs over the hills on three paths and never stops. The
// two round pictures under the Play button swap it for a girl.
//
// The play is the one from the endless runners with three lanes. Swipe left or
// right to change path, up to jump, down to duck. Standing stones have to be
// gone round, low walls jumped, dolmens ducked under, and a barrow with a ramp
// can be run up and along its back, and from there the next one is a jump or a
// step away. Golden bells are worth ten each. A clover takes one knock for you,
// a wisp calls the bells in, a dandelion seed carries you over everything for a
// few seconds, and a toadstool makes your jumps high enough to land on a barrow.
//
// The country is made up as you go: meadow, wood, moor and village follow one
// another in no fixed order, and the day goes round from morning to night and
// back while you run. The hour is kept, so the next run starts where the last
// one ended.
//
//   rules.js   the paths, what stands on them, the hare; no drawing
//   paint.js   watercolour: washes, paper, and every sprite, painted once
//   girl.js    the girl, drawn every frame
//   hare.js    the hare, who can run in her place
//   scene.js   the hill, the country on it, the sky, the hours
//   audio.js   the harp, the wind and the game sounds
//
// Add ?debug to the URL for helpers on window.__dbg.

import { gameStorage } from '../../../shared/storage.js?v=d21d49b7';
import { soundPanel } from '../../../shared/sound-panel.js?v=d21d49b7';
import { Game, autopilot, LW } from './rules.js?v=d21d49b7';
import { makeScene, hourAt } from './scene.js?v=d21d49b7';
import { Sound } from './audio.js?v=d21d49b7';
import { drawGirl } from './girl.js?v=d21d49b7';
import { drawHare } from './hare.js?v=d21d49b7';

const $ = (id) => document.getElementById(id);
const DAY = 140;    // seconds of running from one morning to the next

const store = gameStorage('harebell');
const game = new Game();
game.best = store.get('best', 0);
const sound = new Sound();
const cv = $('fx');
const scene = makeScene(cv, $('sky'), 1 + ((Math.random() * 9999) | 0));
const touch = matchMedia('(pointer: coarse)').matches;

const panel = soundPanel({
  store, button: $('snd'),
  onChange({ music, fx }, which, done) {
    sound.setLevels(music, fx);
    if (which === 'fx' && done) sound.chime(4, 0.09);
  },
});

let mode = 'title', paused = false, starting = false, auto = false;
let tod = store.get('tod', 0.03), time = 0, last = 0;
let shownScore = -1, shownBest = -1, dark = null, nightIn = 0;
let quality = Math.min(devicePixelRatio || 1, 2), slow = 0;
const taught = new Set();

function resize() {
  const W = innerWidth, H = innerHeight;
  if (!W || !H) return;
  const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0;
  scene.resize(W, H, quality, safe);
}

let noteTimer = 0;
function note(text, ms = 2400) {
  const n = $('note');
  clearTimeout(noteTimer);
  if (!text) { n.classList.remove('show'); return; }
  n.textContent = text; n.classList.add('show');
  if (ms) noteTimer = setTimeout(() => n.classList.remove('show'), ms);
}

// a rule is told once, when it first matters
function teach(key, text) {
  if (store.get('told:' + key, false)) return;
  store.set('told:' + key, true);
  note(text, 3000);
}

const buzz = (ms) => { if (navigator.vibrate && panel.fx) navigator.vibrate(ms); };

function handle(e) {
  const quiet = mode === 'title';
  switch (e.type) {
    case 'bell':
      scene.spark('bell', e.x, e.y, e.z - game.z);
      if (!quiet) sound.bell(e.run);
      break;
    case 'jump': sound.jump(); scene.spark('dust', game.x, game.y); break;
    case 'land': sound.land(e.v); scene.spark('dust', game.x, game.y); break;
    case 'slide': sound.slide(); scene.spark('dust', game.x, game.y); break;
    case 'move': if (!quiet) sound.move(); break;
    case 'bump': sound.bump(); buzz(8); scene.spark('dust', game.x + e.dir * 0.4, game.y + 0.4); break;
    case 'gift':
      sound.gift(); scene.spark('gift', game.x, game.y + 0.6);
      teach(e.kind, { clover: 'A clover takes one knock', wisp: 'The wisp calls the bells', seed: 'The seed carries you over', shroom: 'Jump high for a while' }[e.kind]);
      break;
    case 'saved':
      sound.saved(); buzz(12);
      scene.spark(e.kind === 'brook' ? 'splash' : e.kind === 'barrow' ? 'leaves' : 'burst', game.x, game.y + 0.5, 0.4);
      scene.spark('leaves', game.x, game.y + 0.6);
      break;
    case 'over':
      sound.crash(e.kind); sound.running = false; buzz(30);
      scene.spark(e.kind === 'brook' ? 'splash' : 'burst', game.x, game.y + 0.4, 0.3);
      store.set('best', game.best); store.set('tod', tod % 1);
      $('overHead').textContent = e.kind === 'brook' ? 'Splash' : 'Tumbled';
      $('overScore').textContent = e.score.toLocaleString('en-US');
      $('overBest').textContent = e.record && e.score > 0 ? 'New best' : 'Best ' + game.best.toLocaleString('en-US');
      mode = 'over'; note('');
      document.body.classList.remove('busy');
      setTimeout(() => { if (mode === 'over') $('over').classList.add('on'); }, 1500);
      break;
  }
}

// the first run meets one thing of each kind, and each is named as it comes
const LESSON = {
  stone: touch ? 'Swipe left or right' : 'Left or right to go round',
  wall: touch ? 'Swipe up to jump' : 'Up to jump',
  dolmen: touch ? 'Swipe down to duck' : 'Down to duck',
};
function lesson() {
  if (!game.teach || mode !== 'play') return;
  for (const it of game.items) {
    const d = it.z - game.z;
    if (d < 0 || taught.has(it.type) || !LESSON[it.type]) continue;
    if (d < game.speed * 2.3) { taught.add(it.type); note(LESSON[it.type], 2600); }
    break;
  }
  if (taught.size === 3 && game.z > game.lessonEnd) { game.teach = false; store.set('taught', true); }
}

// -------------------------------------------------------------------- frame
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000 || 0, dt = Math.min(0.05, raw); last = now; time += dt;
  const step = paused ? 0 : dt;

  if (step) {
    if (mode === 'title' || auto) autopilot(game);
    game.update(step);
    for (const e of game.events) handle(e);
    game.events.length = 0;
    lesson();
    tod += mode === 'play' ? step / DAY : mode === 'title' ? step / 900 : 0;
  }

  const hour = hourAt(tod), isDark = hour.night > 0.45;
  if (isDark !== dark) { dark = isDark; document.body.classList.toggle('dark', dark); }
  if ((nightIn -= dt) <= 0) { nightIn = 0.5; sound.setNight(hour.night); }

  scene.draw(game, tod, time, step);

  const sc = mode === 'title' ? 0 : mode === 'over' ? shownScore : game.score;
  if (sc !== shownScore) { shownScore = sc; $('score').textContent = sc.toLocaleString('en-US'); }
  const bestNow = Math.max(game.best, sc);
  if (bestNow !== shownBest) { shownBest = bestNow; $('best').textContent = game.best > 0 ? 'best ' + bestNow.toLocaleString('en-US') : ''; }

  // a phone that cannot keep up gets a coarser canvas
  if (raw > 0.024 && raw < 0.2) slow += raw; else slow = Math.max(0, slow - dt * 0.5);
  if (slow > 1.6 && quality > 1) { quality = Math.max(1, quality - 0.5); slow = 0; resize(); }
}

// -------------------------------------------------------------------- input
function begin() {
  if (starting) return;
  starting = true;
  sound.start(); sound.begin();
  // a blank page for a moment, and behind it a new country is laid out
  $('veil').animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 700, easing: 'ease-in-out' });
  $('title').classList.remove('on'); $('over').classList.remove('on');
  setTimeout(() => {
    const seed = (Math.random() * 2 ** 31) | 0;
    game.reset(seed, { teach: !store.get('taught', false) });
    scene.reset(seed);
    taught.clear();
    mode = 'play'; paused = false; starting = false; sound.running = true;
    note('');
    document.body.classList.add('on', 'busy');
  }, 230);
}

function setPaused(on) {
  if (mode !== 'play' || paused === on) return;
  paused = on;
  note(on ? (touch ? 'Tap to go on' : 'Paused') : '', 0);
}

function act(what) {
  if (mode !== 'play') return;
  if (paused) { setPaused(false); return; }
  if (what === 'left') game.move(-1);
  else if (what === 'right') game.move(1);
  else if (what === 'up') game.jump();
  else if (what === 'down') game.duck();
}

let swipe = null;
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (e.button) return;
  if (panel.open) { panel.close(); return; }
  if (paused) { setPaused(false); return; }
  swipe = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, done: false };
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not every pointer can be captured */ }
});
cv.addEventListener('pointermove', (e) => {
  if (!swipe || swipe.done || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, need = Math.max(16, Math.min(innerWidth, innerHeight) * 0.04);
  if (Math.max(Math.abs(dx), Math.abs(dy)) < need) return;
  swipe.done = true;
  act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
});
const lift = (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  // a plain tap is a jump
  if (!swipe.done && e.type === 'pointerup' && performance.now() - swipe.t < 280) act('up');
  swipe = null;
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);

$('begin').onclick = begin;
$('retry').onclick = begin;
$('title').addEventListener('click', (e) => { if (e.target.id !== 'begin' && !e.target.closest('.who')) begin(); });

// who runs: the girl or the hare. The choice is kept.
function setRunner(r, keep = true) {
  scene.runner = r === 'girl' ? 'girl' : 'hare';
  if (keep) store.set('who', scene.runner);
  for (const b of document.querySelectorAll('.who button')) { b.classList.toggle('sel', b.dataset.r === scene.runner); b.setAttribute('aria-pressed', b.dataset.r === scene.runner); }
}
for (const b of document.querySelectorAll('.who button')) {
  const g = b.firstChild.getContext('2d'), girl = b.dataset.r === 'girl';
  g.setTransform(girl ? 64 : 80, 0, 0, girl ? 64 : 80, 58, girl ? 106 : 112);
  (girl ? drawGirl : drawHare)(g, girl ? { u: 0.22, hairX: 0.08 } : { u: 0.95, ears: 0.2 });
  b.addEventListener('click', (e) => { e.stopPropagation(); setRunner(b.dataset.r); });
}
setRunner(store.get('who', 'hare'), false);
$('pause').onclick = () => setPaused(!paused);
$('snd').addEventListener('click', () => setPaused(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPaused(true); if (mode === 'play') store.set('tod', tod % 1); } });

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (e.code === 'KeyM') { panel.toggleAll(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { setPaused(!paused); return; }
  const waiting = $('title').classList.contains('on') || $('over').classList.contains('on');
  if (waiting && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); begin(); return; }
  if (KEYS[e.code]) { e.preventDefault(); act(KEYS[e.code]); }
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));

if (!touch) $('how').textContent = 'Arrow keys run the hills.';
resize();
game.reset(7, { calm: true });
if (document.fonts && document.fonts.load) document.fonts.load('italic 600 40px "Cormorant Garamond"').catch(() => {});
requestAnimationFrame((now) => { last = now; frame(now); });

if (new URLSearchParams(location.search).has('debug')) {
  window.__dbg = {
    game, scene, sound, begin, LW,
    get tod() { return tod; }, set tod(x) { tod = x; },
    get mode() { return mode; },
    auto(on = true) { auto = on; },          // the careful runner plays
    pause(on = true) { paused = on; },
    hour(x) { tod = x; },                    // 0 morning, .47 dusk, .7 night, .95 dawn
    skip(z) { game.z += z; game.fill(); },
  };
}
