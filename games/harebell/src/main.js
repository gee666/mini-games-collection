// Hare Runner: a hare runs over the hills on three paths and never stops. The
// two round pictures beside the Play button swap it for a girl.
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

import { gameStorage } from '../../../shared/storage.js?v=ffba6efa';
import { soundPanel } from '../../../shared/sound-panel.js?v=ffba6efa';
import { Game, autopilot, LW } from './rules.js?v=ffba6efa';
import { makeScene, hourAt } from './scene.js?v=ffba6efa';
import { Sound } from './audio.js?v=ffba6efa';
import { paintLocket } from './characters.js?v=ffba6efa';

const $ = (id) => document.getElementById(id);
const DAY = 140;    // seconds of running from one morning to the next

const store = gameStorage('harebell');
const game = new Game();
game.best = store.get('best', 0);
const sound = new Sound();
const cv = $('fx');
const scene = makeScene(cv, $('sky'), 1 + ((Math.random() * 9999) | 0));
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
let shownScore = -1, shownBest = -1, dark = null, nightIn = 0;
let quality = Math.min(devicePixelRatio || 1, 2), slow = 0;
const taught = new Set();
let pace = 1, lastLuck = -1;

function showLuck() {
  const charge = game.clover ? 1 : game.charge / game.cost;
  if (lastLuck === charge) return;
  lastLuck = charge;
  $('thread').style.strokeDashoffset = 100 * (1 - charge);
  $('luck').classList.toggle('ready', game.clover);
  $('luck').setAttribute('aria-label', game.clover ? 'Clover ready' : (game.cost-game.charge)+' bells to a clover');
  if (game.clover) $('luck').animate([{transform:'scale(1)'},{transform:'scale(1.3) rotate(90deg)'},{transform:'scale(1) rotate(180deg)'}],{duration:600});
}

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
    case 'bell':
      $('count').textContent = game.bells;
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
      teach(e.kind, { clover: 'A clover saves you once', wisp: 'The wisp calls the bells', seed: 'The seed carries you over', shroom: 'Jump high for a while' }[e.kind]);
      break;
    case 'saved':
      sound.saved(); buzz(12);
      if (store.get('told:refill', false)) note('Saved by a clover!', 1050);
      else teach('refill', game.cost + ' bells grow a new clover');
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
      setTimeout(() => { if (mode === 'over') $('over').classList.add('on'); }, 880);
      break;
  }
}

// the first run meets one thing of each kind, and each is named as it comes
const LESSON = {
  stone: touch ? 'Swipe left or right' : 'Steer left or right',
  wall: touch ? 'Tap to jump' : 'Up to jump',
  dolmen: touch ? 'Swipe down to slide' : 'Down to slide',
};
// Show the prompt *inside* the usable input window. Slow the first
// approach, then ease back to full speed as soon as the player responds.
function lesson(dt) {
  let target = game.safe > 1.1 ? .7 : 1;
  if (game.teach && mode === 'play') {
    const obstacle = game.items.find(o=>o.z>=game.z && o.z<game.lessonEnd);
    if (obstacle) {
      const key = obstacle.type, ahead = (obstacle.z-game.z)/game.speed;
      const needsAction = key==='stone' ? !game.lane : key==='wall' ? !game.air : !game.ducking;
      const when = key==='stone' ? 1.35 : key==='wall' ? .5 : .67;
      if (needsAction && !taught.has(key) && ahead < when+.32) target=.38;
      if (ahead < when && !taught.has(key)) {
        taught.add(key);
        if (needsAction) {
          note(LESSON[key],1350);
          const action=key==='stone'?'right':key==='wall'?'up':'down';
          document.querySelector('[data-act='+action+']').animate(
            [{background:'#f2bd64',color:'#173b40'},{background:'#103c48a8',color:'#ffefcb'}],
            {duration:1150});
        }
      }
      if (needsAction && taught.has(key) && ahead<when) target=.38;
    }
    if (game.z>game.lessonEnd) { game.teach=false; store.set('taught',true); }
  }
  pace+=(target-pace)*(1-Math.exp(-dt*12));
}

// -------------------------------------------------------------------- frame
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000 || 0, dt = Math.max(0,Math.min(0.05, raw)); last = now;
  if (paused && !redraw) return;
  redraw = false;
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

  const hour = hourAt(tod), isDark = hour.night > 0.35;
  if (isDark !== dark) { dark = isDark; document.body.classList.toggle('dark', dark); }
  if ((nightIn -= dt) <= 0) { nightIn = 0.5; sound.setNight(hour.night); }

  scene.draw(game, tod, time, step);
  if (mode === 'play') showLuck();

  const sc = mode === 'title' ? 0 : mode === 'over' ? shownScore : game.score;
  if (sc !== shownScore) { shownScore = sc; $('score').textContent = sc.toLocaleString('en-US'); }
  const bestNow = Math.max(game.best, sc);
  if (bestNow !== shownBest) { shownBest = bestNow; $('best').textContent = game.best > 0 ? 'best ' + bestNow.toLocaleString('en-US') : ''; }

  // a phone that cannot keep up gets a coarser canvas
  if (raw > 0.03 && raw < 0.2) slow += raw; else slow = Math.max(0, slow - dt * 0.5);
  if (slow > 1.6 && quality > 1) { quality = Math.max(1, quality - 0.5); slow = 0; resize(); }
}

// -------------------------------------------------------------------- input
function begin() {
  if (starting || mode==='play') return;
  document.activeElement?.blur();
  starting = true; panel.close();
  sound.start(); sound.begin();
  // A short wash of light while the new country is laid out.
  $('veil').animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 480, easing: 'ease-in-out' });
  $('title').classList.remove('on'); $('over').classList.remove('on');
  setTimeout(() => {
    const seed = (Math.random() * 2 ** 31) | 0;
    game.reset(seed, { teach: !store.get('taught', false) });
    scene.reset(seed);
    $('count').textContent = '0';
    taught.clear(); pace=1;
    mode = 'play'; paused = false; starting = false; sound.running = true;
    note('');
    document.body.classList.add('on', 'busy');
  }, 165);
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
  swipe = null;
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

let swipe = null;
cv.addEventListener('pointerdown', (e) => {
  if (e.button || !e.isPrimary || mode !== 'play') return;
  e.preventDefault();
  if (panel.open) { panel.close(); return; }
  if (paused) { setPaused(false); return; }
  swipe = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, done: false };
  cv.setPointerCapture(e.pointerId);
});
function readStroke(e) {
  if (!swipe || e.pointerId !== swipe.id) return;
  const end = e.type === 'pointerup';
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  const distance = Math.max(Math.abs(dx),Math.abs(dy));
  const threshold = Math.min(24, Math.max(13, Math.min(innerWidth,innerHeight)*.036));
  if (!swipe.done && distance >= threshold * (end ? .7 : 1)) {
    swipe.done = true;
    act(Math.abs(dx)>Math.abs(dy) ? (dx<0?'left':'right') : (dy<0?'up':'down'));
  }
  if (end) {
    if (!swipe.done && e.timeStamp-swipe.t<340) act('up');
    swipe = null;
  }
}
cv.addEventListener('pointermove',readStroke);
cv.addEventListener('pointerup',readStroke);
for (const name of ['pointercancel','lostpointercapture']) {
  cv.addEventListener(name,e=>{ if (swipe?.id===e.pointerId) swipe=null; });
}
// Independent thumb presses allow a lane change and a jump together.
for (const b of document.querySelectorAll('#pad button')) {
  b.addEventListener('pointerdown',e=>{
    if (e.button) return;
    e.preventDefault(); act(b.dataset.act);
  });
  b.addEventListener('click', e=>{ if (!e.detail) act(b.dataset.act); });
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
for (const b of document.querySelectorAll('.who button')) {
  paintLocket(b.firstChild,b.dataset.r==='girl',scene.tex);
  b.addEventListener('click', (e) => { e.stopPropagation(); setRunner(b.dataset.r); });
}
setRunner(store.get('who', 'hare'), false);
function greet(pitch = scene.runner === 'girl' ? 5 : 2) {
  if (mode !== 'title') return;
  scene.hop(time);
  if (panel.fx) { sound.start(); sound.bell(pitch); }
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

if (!touch) $('how').textContent = '← →  Steer  ·  ↑  Jump  ·  ↓  Slide';
resize();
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
  };
}
