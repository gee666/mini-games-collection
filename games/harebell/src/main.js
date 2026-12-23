// Hare Runner: a hare runs over the hills on three paths and never stops. The
// two round pictures beside the Play button swap it for a girl.
//
// The play is the one from the endless runners with three lanes. Swipe left or
// right to change path, up to jump, down to duck. Standing stones have to be
// gone round, low walls jumped, dolmens ducked under, and a barrow with a ramp
// can be run up and along its back, and from there the next one is a jump or a
// step away. Golden stars are worth ten each. A clover takes one knock for you,
// a wisp calls the stars in, a dandelion seed carries you over everything for a
// few seconds, and a toadstool makes your jumps high enough to land on a barrow.
//
// Leverets wait on the paths. Found ones run along and raise what a star is
// worth. The third moon opens a gate, and behind it the way goes over the sky.
// All stars ever caught add up, and earn new colours for the scarf.
//
// The country is made up as you go. Meadow, wood, moor and village take turns
// with ten stranger worlds: a shore, the snow, an amber wood, the bottom of the
// sea, a hollow under the hill, an orchard in blossom, the dunes, an ember land,
// the clouds and a painted page. Each opens out of an arch over the last one.
// The day goes round from morning to night and back while you run. The hour is
// kept, so the next run starts where the last one ended.
//
//   rules.js   the paths, what stands on them, the hare; no drawing
//   paint.js   watercolour: washes, paper, and every sprite, painted once
//   flora.js   trees, arches, the gate, and what lies on the paths
//   girl.js    the girl, drawn every frame
//   hare.js    the hare, who can run in her place
//   scene.js   the hill, the country on it, the sky, the hours
//   dream.js   the road over the sky, behind the gate
//   lands.js   the order of the worlds
//   worlds.js  what each world is: its ground, its light, what grows there
//   kin.js     what stands in the shore, the snow, the amber wood, the deep, the hollow
//   afar.js    what stands in the orchard, the dunes, the ember, the clouds, the page
//   vistas.js  their far hills and what lives in their skies, with skies.js
//   wreath.js  the window in a wreath that turns one picture into the next
//   audio.js   the harp, the wind and the game sounds
//
// Add ?debug to the URL for helpers on window.__dbg.

import { onGraphicsRestore } from '../../../shared/recovery.js?v=51980154';
import { gameStorage } from '../../../shared/storage.js?v=51980154';
import { soundPanel } from '../../../shared/sound-panel.js?v=51980154';
import { Game, autopilot, worldsOf, LW } from './rules.js?v=51980154';
import { makeScene, hourAt } from './scene.js?v=51980154';
import { Sound } from './audio.js?v=51980154';
import { paintLocket, setDye, DYES } from './characters.js?v=51980154';

const $ = (id) => document.getElementById(id);
const DAY = 140;    // seconds of running from one morning to the next

const store = gameStorage('harebell');
const game = new Game();
game.best = store.get('best', 0);
const sound = new Sound();
const cv = $('fx');
const scene = makeScene(cv, $('sky'), 1 + ((Math.random() * 9999) | 0));
scene.crossed = () => sound.cross();
const touch = matchMedia('(any-pointer: coarse)').matches;

const panel = soundPanel({
  store, button: $('snd'),
  onChange({ music, fx }, which, done) {
    sound.setLevels(music, fx);
    if ((which || done) && (music || fx)) sound.start();
    if (which === 'fx' && done) sound.chime(4, 0.09);
  },
});

let mode = 'title', paused = false, starting = false, auto = false;
let tod = store.get('tod', 0.03), time = 0, last = 0;
let shownScore = -1, shownBest = -1, dark = false, nightIn = 0;
let quality = Math.min(devicePixelRatio || 1, 2), slow = 0;
let pace = 1, lastLuck = -1, lastMult = 0, lastMoons = -1;
let far = store.get('far', 0), passedFar = false;
let purse = store.get('purse', 0);

// ------------------------------------------------------------------- scarves
const DYE_COST = [0, 100, 300, 700, 1500];
let worn = Math.min(store.get('dye', 0), DYES.length - 1);
function dressUp() {
  setDye(worn);
  document.querySelectorAll('#dyes button').forEach((b, i) => {
    const open = purse >= DYE_COST[i];
    b.classList.toggle('sel', i === worn); b.classList.toggle('shut', !open);
    b.setAttribute('aria-pressed', i === worn);
    b.setAttribute('aria-label', open ? 'Scarf ' + (i + 1) : 'Scarf ' + (i + 1) + ', ' + (DYE_COST[i] - purse) + ' more stars');
    b.querySelector('b').textContent = open ? '' : DYE_COST[i] - purse;
    b.style.setProperty('--got', Math.min(1, purse / (DYE_COST[i] || 1)));
  });
}
for (const [i, [dark, wool, light, trim]] of DYES.entries()) {
  const b = document.createElement('button');
  b.innerHTML = `<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="ring" cx="22" cy="22" r="18" pathLength="100"/><circle cx="22" cy="22" r="14" fill="${wool}" stroke="${dark}" stroke-width="1.6"/><path d="M22 22c0-3 4-3 4 0s-7 5-8 0 5-9 10-6 5 13-2 15" fill="none" stroke="${light}" stroke-width="2" stroke-linecap="round"/><circle cx="14" cy="28" r="1.8" fill="${trim}"/></svg><b></b>`;
  b.onclick = (e) => {
    e.stopPropagation();
    if (purse < DYE_COST[i]) { b.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 180 }); return; }
    worn = i; store.set('dye', i); dressUp(); paintLockets(); greet(3 + i);
  };
  $('dyes').append(b);
}

function showLuck() {
  const charge = game.clover ? 1 : game.charge / game.cost;
  if (lastLuck === charge) return;
  lastLuck = charge;
  $('thread').style.strokeDashoffset = 100 * (1 - charge);
  $('luck').classList.toggle('ready', game.clover);
  $('luck').setAttribute('aria-label', game.clover ? 'Clover ready' : (game.cost-game.charge)+' stars to a clover');
  if (game.clover) $('luck').animate([{transform:'scale(1)'},{transform:'scale(1.3) rotate(90deg)'},{transform:'scale(1) rotate(180deg)'}],{duration:600});
}

function showFinds() {
  if (game.mult !== lastMult) {
    const up = game.mult > lastMult && lastMult > 0; lastMult = game.mult;
    $('mult').textContent = '×' + game.mult; $('mult').classList.toggle('on', game.mult > 1);
    if (up) $('mult').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
  }
  const m = game.gate || game.dream ? 3 : game.moons;
  if (m !== lastMoons) {
    lastMoons = m;
    [...$('moons').children].forEach((c, i) => {
      const on = i < m; if (on && !c.classList.contains('on')) c.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.8)' }, { transform: 'scale(1)' }], { duration: 520 });
      c.classList.toggle('on', on);
    });
    $('moons').setAttribute('aria-label', m + ' of 3 moons');
  }
}

// where the stars fly to when they are caught
scene.tally = () => { const r = $('stars').firstElementChild.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
scene.counted = () => $('stars').firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5) rotate(36deg)' }, { transform: 'scale(1) rotate(72deg)' }], { duration: 260 });

let redraw = true;
function resize() {
  redraw = true;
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
    case 'star':
      $('count').textContent = game.stars;
      if (!quiet) scene.toTally(e.x, e.y, e.z - game.z);
      scene.spark('star', e.x, e.y, e.z - game.z);
      if (!quiet) sound.star(e.run);
      break;
    case 'jump': sound.jump(); scene.spark('dust', game.x, game.y); break;
    case 'land': sound.land(e.v); scene.spark('dust', game.x, game.y); break;
    case 'slide': sound.slide(); scene.spark('dust', game.x, game.y); break;
    case 'move': if (!quiet) sound.move(); break;
    case 'bump': sound.bump(); buzz(8); scene.spark('dust', game.x + e.dir * 0.4, game.y + 0.4); break;
    case 'gift':
      if (e.kind === 'leveret') {
        sound.friend(game.young); buzz(8);
        scene.spark('friend', game.x, game.y + .5, 0, game.young < 3 || lastMult < 4 ? '×' + game.mult : '+250');
        teach('leveret', 'A friend makes stars worth more');
        break;
      }
      if (e.kind === 'moon') {
        sound.moon(game.gate ? 3 : game.moons); buzz(8);
        scene.spark('gift', game.x, game.y + .6);
        if (!game.gate) teach('moon', 'Three moons open a gate');
        break;
      }
      sound.gift(); scene.spark('gift', game.x, game.y + 0.6);
      teach(e.kind, { clover: 'A clover saves you once', wisp: 'The wisp calls the stars', seed: 'The seed carries you over', shroom: 'Jump high for a while' }[e.kind]);
      break;
    case 'fled': scene.flee(); break;
    case 'close': sound.close(); scene.spark('close', game.x + e.side * .5, game.y + .9, 0, '+' + e.n); break;
    case 'dream': sound.dreaming = true; sound.gate(); buzz(20); note(''); break;
    case 'wake': sound.dreaming = false; sound.gate(); break;
    case 'saved':
      sound.saved(); buzz(12);
      if (store.get('told:refill', false)) note('Saved by a clover!', 1050);
      else teach('refill', game.cost + ' stars grow a new clover');
      scene.spark(e.kind === 'brook' ? 'splash' : e.kind === 'barrow' ? 'leaves' : 'burst', game.x, game.y + 0.5, 0.4);
      scene.spark('leaves', game.x, game.y + 0.6);
      break;
    case 'over':
      sound.crash(e.kind); sound.running = false; sound.dreaming = false; buzz(30);
      scene.spark(e.kind === 'brook' ? 'splash' : 'burst', game.x, game.y + 0.4, 0.3);
      store.set('best', game.best); store.set('tod', tod % 1);
      $('overHead').textContent = e.kind === 'brook' ? 'Splash' : 'Tumbled';
      $('overScore').textContent = e.score.toLocaleString('en-US');
      far = Math.max(far, Math.floor(game.z)); store.set('far', far);
      const before = purse; purse += e.stars; store.set('purse', purse); dressUp();
      const scarf = DYE_COST.some((c) => c > before && c <= purse);
      $('overBest').textContent = scarf ? 'A new scarf!' : e.record && e.score > 0 ? 'New best' : 'Best ' + game.best.toLocaleString('en-US');
      mode = 'over'; note('');
      document.body.classList.remove('busy');
      setTimeout(() => { if (mode === 'over') $('over').classList.add('on'); }, 880);
      break;
  }
}

// Keep the slower first approach without prompting a move.
function lesson(dt) {
  let target = game.safe > 1.1 ? .7 : 1;
  if (game.teach && mode === 'play') {
    const obstacle = game.items.find(o=>o.z>=game.z && o.z<game.lessonEnd);
    if (obstacle) {
      const key = obstacle.type, ahead = (obstacle.z-game.z)/game.speed;
      const needsAction = key==='stone' ? !game.lane : key==='wall' ? !game.air : !game.ducking;
      const when = key==='stone' ? 1.35 : key==='wall' ? .5 : .67;
      if (needsAction && ahead < when+.32) target=.38;
    }
    if (game.z>game.lessonEnd) { game.teach=false; store.set('taught',true); }
  }
  pace+=(target-pace)*(1-Math.exp(-dt*12));
}

// -------------------------------------------------------------------- frame
function frame(now) {
  // Queue first: a failed draw during context loss must not stop the loop.
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000 || 0, dt = Math.max(0,Math.min(0.05, raw)); last = now;
  if (paused && !redraw) return;
  if (scene.contextLost()) return;
  if (!paused) lesson(dt);
  const step = paused ? 0 : dt*pace;
  time += step;

  if (step) {
    if (mode !== 'title') {
      if (auto) autopilot(game);
      // Keep contacts and the jump arc consistent on slower displays.
      const n = Math.ceil(step * 120);
      for (let i=0; i<n; i++) game.update(step/n);
    }
    for (const e of game.events) handle(e);
    game.events.length = 0;
    tod += mode === 'play' ? step / DAY : mode === 'title' ? step / 900 : 0;
  }

  const hour = hourAt(tod);
  if ((nightIn -= dt) <= 0) { nightIn = 0.5; sound.setNight(hour.night); sound.setLand(mode === 'title' ? 'meadow' : scene.here); }

  scene.draw(game, tod, time, step);
  if (scene.dark > .35 !== dark) { dark = !dark; document.body.classList.toggle('dark', dark); }
  redraw = false; // A paused frame still needs repainting if draw threw.
  if (mode === 'play') {
    showLuck(); showFinds();
    sound.drive = Math.max(0, Math.min(1, (game.speed - 8.6) / 10));
    if (!passedFar && far > 60 && game.z > far) {
      passedFar = true; note('Farthest yet', 1500); sound.gift();
      scene.spark('friend', game.x, game.y + .6);
    }
  }

  const sc = mode === 'title' ? 0 : mode === 'over' ? shownScore : game.score;
  if (sc !== shownScore) { shownScore = sc; $('score').textContent = sc.toLocaleString('en-US'); }
  const bestNow = Math.max(game.best, sc);
  if (bestNow !== shownBest) { shownBest = bestNow; $('best').textContent = game.best > 0 ? 'best ' + bestNow.toLocaleString('en-US') : ''; }

  // a phone that cannot keep up gets a coarser canvas
  if (raw > 0.03 && raw < 0.2) slow += raw; else slow = Math.max(0, slow - dt * 0.5);
  if (slow > 1.6 && quality > 1) { quality = Math.max(1, quality - 0.5); slow = 0; resize(); }
}

// The next run is settled early, so that its first worlds can be painted while
// the title or the score is still on the screen.
let nextSeed = 0;
function plan() {
  nextSeed = (Math.random() * 2 ** 31) | 0;
  const L = worldsOf(nextSeed); L.at(0);
  scene.soon = L.list.slice(0, 3).map((w) => w.name);
}
plan();

// -------------------------------------------------------------------- input
function begin() {
  if (starting || mode==='play') return;
  document.activeElement?.blur();
  starting = true; panel.close();
  sound.start(); sound.begin();
  $('title').classList.remove('on'); $('over').classList.remove('on');
  setTimeout(() => {
    const seed = nextSeed;
    scene.wipe(scene.soon[0]);      // the new country opens over the picture as it is now
    plan();
    game.reset(seed, { teach: !store.get('taught', false) });
    scene.reset(seed, game.lands);
    scene.farthest = far; passedFar = false; lastMult = 0; lastMoons = -1; sound.dreaming = false;
    $('count').textContent = '0';
    strokes.clear(); pace=1;
    mode = 'play'; paused = false; starting = false; sound.running = true;
    note('');
    document.body.classList.add('on', 'busy');
  }, 60);
}

function setPaused(on) {
  if (mode !== 'play' || paused === on) return;
  paused = on;
  sound.running = !on;
  if (!on) {
    panel.close();
    sound.start();
    pace = .22;
    last = performance.now();
  }
  strokes.clear();
  document.body.classList.toggle('paused',on);
  $('pause').setAttribute('aria-label',on?'Resume':'Pause');
  $('pause').title=on?'Resume':'Pause';
  note(on ? (touch ? 'Tap to go on' : 'Paused') : '', 0);
}

function act(what) {
  if (mode !== 'play' || panel.open || starting) return;
  if (paused) setPaused(false);
  if (what === 'left') game.move(-1);
  else if (what === 'right') game.move(1);
  else if (what === 'up') game.jump();
  else if (what === 'down') game.duck();
}

const strokes = new Map();
cv.addEventListener('pointerdown', (e) => {
  if (e.button || mode !== 'play') return;
  e.preventDefault();
  if (panel.open) { panel.close(); return; }
  if (paused) { setPaused(false); return; }
  strokes.set(e.pointerId, { x: e.clientX, y: e.clientY, done: false });
  cv.setPointerCapture(e.pointerId);
});
function readStroke(e) {
  const swipe = strokes.get(e.pointerId);
  if (!swipe) return;
  const end = e.type === 'pointerup';
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  const distance = Math.max(Math.abs(dx),Math.abs(dy));
  const threshold = Math.min(24, Math.max(13, Math.min(innerWidth,innerHeight)*.036));
  if (!swipe.done && distance >= threshold * (end ? .7 : 1)) {
    swipe.done = true;
    act(Math.abs(dx)>Math.abs(dy) ? (dx<0?'left':'right') : (dy<0?'up':'down'));
  }
  if (end) {
    if (!swipe.done) act('up');
    strokes.delete(e.pointerId);
  }
}
cv.addEventListener('pointermove',readStroke);
cv.addEventListener('pointerup',readStroke);
for (const name of ['pointercancel','lostpointercapture']) {
  cv.addEventListener(name, e => strokes.delete(e.pointerId));
}
$('begin').onclick = begin;
$('retry').onclick = begin;

// who runs: the girl or the hare. The choice is kept.
function setRunner(r, keep = true) {
  scene.runner = r === 'girl' ? 'girl' : 'hare';
  if (keep) {
    store.set('who', scene.runner);
    greet();
  }
  for (const b of document.querySelectorAll('.who button')) { b.classList.toggle('sel', b.dataset.r === scene.runner); b.setAttribute('aria-pressed', b.dataset.r === scene.runner); }
}
function paintLockets() {
  for (const b of document.querySelectorAll('.who button')) {
    const portrait = b.firstChild;
    portrait.width = portrait.width;
    paintLocket(portrait, b.dataset.r === 'girl', scene.tex);
  }
}
paintLockets();
for (const b of document.querySelectorAll('.who button')) {
  b.addEventListener('click', (e) => { e.stopPropagation(); setRunner(b.dataset.r); });
}
dressUp(); paintLockets();
setRunner(store.get('who', 'hare'), false);
function greet(pitch = scene.runner === 'girl' ? 5 : 2) {
  if (mode !== 'title') return;
  scene.hop(time);
  if (panel.fx) { sound.start(); sound.star(pitch); }
}
$('title').addEventListener('click', e => {
  if (e.target.closest('button') || starting) return;
  if (e.clientY < innerHeight*.27 || e.clientY > innerHeight*.77) return;
  const x = e.clientX / innerWidth;
  if (x > .2 && x < .8) greet();
  else greet(x < .1 ? 0 : x < .2 ? 2 : x < .9 ? 4 : 7);
});
// Pause on contact too, even if the browser suppresses the click
// immediately following a swipe.
$('pause').addEventListener('pointerdown', e => {
  if (e.button) return;
  e.preventDefault();
  setPaused(!paused);
});
$('pause').onclick = e => { if (!e.detail) setPaused(!paused); };
$('snd').addEventListener('click', () => setPaused(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPaused(true); if (mode === 'play') store.set('tod', tod % 1); } });

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if ((e.code==='Enter'||e.code==='Space') && e.target.matches('button:focus-visible')
      && e.target.getClientRects().length && getComputedStyle(e.target).visibility==='visible') return;
  if (e.code === 'KeyM') { panel.toggleAll(); return; }
  if (panel.open) {
    if (e.code==='Escape') panel.close();
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') { setPaused(!paused); return; }
  const waiting = $('title').classList.contains('on') || $('over').classList.contains('on');
  if (waiting && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); begin(); return; }
  if (KEYS[e.code]) { e.preventDefault(); act(KEYS[e.code]); }
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));

resize();
onGraphicsRestore(() => {
  scene.rebuild(time);
  paintLockets();
  resize();
  last = performance.now();
}, scene.surfaces);
game.reset(7, { calm: true });
if (document.fonts && document.fonts.load) document.fonts.load('italic 600 40px "Cormorant Garamond"').catch(() => {});
requestAnimationFrame((now) => { last = now; frame(now); });

if (new URLSearchParams(location.search).has('debug')) {
  window.__dbg = {
    game, scene, sound, begin, LW,
    get tod() { return tod; }, set tod(x) { tod = x; redraw=true; },
    get mode() { return mode; },
    auto(on = true) { auto = on; },          // the careful runner plays
    pause(on = true) { paused = on; redraw=true; },
    hour(x) { tod = x; redraw=true; },                    // 0 morning, .47 dusk, .7 night, .95 dawn
    skip(z) { game.z += z; game.fill(); },
    // the world we are in, and the one after `near` paces
    world(a, b, near = 60) { const L = game.lands.list, i = game.lands.at(game.z); L.length = i + 1; Object.assign(L[i], { name: a, z1: game.z + near }); game.lands.at(game.z + near); L[i + 1].name = b || L[i + 1].name; const l = scene.land; l.things = []; l.patches = []; l.next = Math.floor(game.z / 16) - 1; scene.index = i; for (const o of game.items) delete o.world; },
  };
}
