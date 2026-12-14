// Keepsake: a jigsaw table. The player picks one of the pictures that come
// with the game or adds one of their own, chooses how many pieces to cut it
// into, and puts it back together.
//
//   cut.js     the shape of the pieces, no drawing
//   table.js   the frame, the loose pieces, the tape of pieces, all input
//   paintings.js  motion inside the six original pictures
//   room.js    the cloth and the light on it, the dust in the air
//   crop.js    the sheet where a photo of the player's own is framed
//   db.js      the player's pictures and unfinished puzzles, in IndexedDB
//   audio.js   the music box and the knocks and bells
//
// This file is everything around the table: the pictures to choose from, the
// sheet where the number of pieces is set, the buttons, saving.
//
// Pieces never turn. A piece dropped close to its own place slides in, lights
// up and stays there. Every move is saved, one unfinished puzzle per picture.
//
// Add ?debug to the URL for a few helpers on window.__dbg.

import { onGraphicsRestore } from '../../../shared/recovery.js?v=d5393665';
import { gameStorage } from '../../../shared/storage.js?v=d5393665';
import { soundPanel } from '../../../shared/sound-panel.js?v=d5393665';
import { COUNTS, gridFor, makeCut, seamsOutline } from './cut.js?v=d5393665';
import { openStore } from './db.js?v=d5393665';
import { createTable } from './table.js?v=d5393665';
import { createRoom } from './room.js?v=d5393665';
import { createSound } from './audio.js?v=d5393665';
import { createCropper } from './crop.js?v=d5393665';

const $ = (id) => document.getElementById(id);
const store = gameStorage('keepsake');
const LONG = 2048; // a picture is kept no larger than this on its long side
const ORIG = 3072; // the photo as it came is kept this large, so it can be framed again

// the pictures that come with the game
const BUILT = [
  ['lighthouse', 1536, 1024], ['fox', 1024, 1536], ['whale', 1536, 1024],
  ['heron', 1254, 1254], ['village', 1536, 1024], ['stag', 1536, 1024],
].map(([name, w, h]) => ({ id: 'b:' + name, w, h, thumb: `pics/${name}-s.jpg`, full: () => `pics/${name}.jpg`, own: false }));

const repaintRoom = createRoom($('room'), $('dust'));
const sound = createSound();
soundPanel({
  store, button: $('snd'),
  onChange({ music, fx }, which, done) {
    sound.setLevels(music, fx);
    if (which && (music || fx) && sound.start() && done && which === 'fx') sound.snap(true);
  },
});
// browsers only let sound start from a tap
// The panel applies the new levels itself. Don't wake audio while muting it.
addEventListener('pointerdown', e => {
  if (!e.target.closest('.sp, #snd')) sound.start();
}, { capture: true });

let db = null;
let pics = [];            // the player's pictures first, newest on top, then the built-in ones
const saves = new Map();  // picture id -> unfinished puzzle
const urls = new Map();   // object URLs made for the player's pictures
let cur = null;           // the puzzle on the table: { pic, cols, rows, seed, n, ms, since, won }
let saveTimer = 0, noteTimer = 0;

const table = createTable($('table'), {
  pick: () => sound.pick(),
  drop: () => sound.drop(),
  back: () => sound.back(),
  snap() { sound.snap(); progress(); },
  allEdges() { setEdges(false); note('All pieces', 1200); },
  touch() { $('note').classList.remove('on'); },
  change() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 700); },
  win: won,
  shown() { if (cur && cur.won) $('win').classList.add('on'); },
});

// ------------------------------------------------------------------ small helpers
// Keep short instructions in the gap between the controls, never on the art.
function placeNote() {
  if (!cur) return;
  const el = $('note'), left = $('prog').getBoundingClientRect().right;
  const right = $('hint').getBoundingClientRect().left;
  el.style.setProperty('--noteX', (left + right)/2 + 'px');
  el.style.setProperty('--noteW', Math.max(0, right-left-8) + 'px');
  el.hidden = right - left < 90;
}
function note(text, ms = 3200) {
  placeNote();
  const el = $('note');
  el.textContent = text; el.classList.add('on');
  clearTimeout(noteTimer); noteTimer = setTimeout(() => el.classList.remove('on'), ms);
}
function loading(k) {
  const el = $('load'), arc = $('loadArc');
  if (k === false) { el.classList.remove('on'); return; }
  el.classList.add('on');
  // a number fills the ring; without one it just turns
  arc.classList.toggle('turn', k === true);
  arc.style.strokeDashoffset = k === true ? 150 : 213.6 * (1 - k);
}
const clock = (ms) => {
  const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p = (v) => String(v).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
};
const urlOf = (key, blob) => { if (!urls.has(key)) urls.set(key, URL.createObjectURL(blob)); return urls.get(key); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v | 0));
const frame = () => new Promise((r) => requestAnimationFrame(r));

function loadImage(src) {
  return new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => no(new Error('image'));
    im.src = src;
  });
}
function shrink(src, sw, sh, long, fill) {
  const k = Math.min(1, long / Math.max(sw, sh)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
  const g = cv.getContext('2d');
  if (fill) { g.fillStyle = fill; g.fillRect(0, 0, cv.width, cv.height); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, cv.width, cv.height);
  return cv;
}
const toBlob = (cv, q) => new Promise((ok) => cv.toBlob(ok, 'image/jpeg', q));

// ------------------------------------------------------------------ the pictures to choose from
const SEAL = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.2 4.200L18.5 7.5"/></svg>';
const titles = ['Beacon Bay', 'The Fox', 'Whale Song', 'Still Waters', 'Lantern Hill', 'The Stag'];
const titleOf = p => p.own ? 'My picture' : titles[BUILT.indexOf(p)];
$('add').onclick = () => $('file').click();

async function refresh() {
  const own = (await db.pics()).sort((a, b) => b.added - a.added)
    .map((r) => ({ id: r.id, w: r.w, h: r.h, thumb: urlOf(r.id + ':s', r.thumb), full: () => urlOf(r.id, r.blob), own: true, rec: r }));
  pics = own.concat(BUILT);
  saves.clear();
  for (const s of await db.saves()) saves.set(s.id, s);
  paint();
}

function paint() {
  const grid = $('grid'), done = store.get('done', {});
  grid.textContent = '';

  pics.forEach((p, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), im = document.createElement('img');
    li.style.animationDelay = Math.min(i + 1, 12) * 45 + 'ms';
    b.className = 'pic'; b.setAttribute('aria-label', titleOf(p));
    if (!p.own) im.className = p.id.slice(2);
    im.src = p.thumb; im.alt = ''; im.draggable = false; im.decoding = 'async';
    const caption = document.createElement('span');
    caption.textContent = titleOf(p); caption.className = 'caption';
    b.append(im, caption);
    const s = saves.get(p.id);
    if (s) { const t = document.createElement('span'); t.className = 'tag'; t.textContent = Math.floor((s.placed / s.n) * 100) + '%'; b.append(t); }
    if (done[p.id]) { const t = document.createElement('span'); t.className = 'seal'; t.innerHTML = SEAL; b.append(t); }
    b.onclick = () => openSetup(p);
    li.append(b); grid.append(li);
  });
}

// ------------------------------------------------------------------ the player's own pictures
const cropper = createCropper({
  root: $('crop'), view: $('cropView'), bar: document.querySelector('.cropBar'), zoom: $('cropZoom'),
  done: $('cropDone'), close: $('cropClose'), shapes: [...document.querySelectorAll('.shapes button')],
  tick: () => sound.tick(),
});
// The framing sheet covers the gallery and the buttons while it is open.
async function frameIt(src, w, h, crop) {
  $('gallery').inert = $('hud').inert = true;
  const got = await cropper.edit(src, w, h, crop);
  $('gallery').inert = $('hud').inert = false;
  return got;
}
// The framed part of a photo, kept as a JPEG with a small copy for the gallery.
async function cutOut(src, c) {
  const k = Math.min(1, LONG / Math.max(c.w, c.h)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(c.w * k)); cv.height = Math.max(1, Math.round(c.h * k));
  const g = cv.getContext('2d');
  g.fillStyle = '#f1ecdf'; g.fillRect(0, 0, cv.width, cv.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, c.x, c.y, c.w, c.h, 0, 0, cv.width, cv.height);
  const t = 360 / Math.min(cv.width, cv.height);
  const small = shrink(cv, cv.width, cv.height, Math.max(cv.width, cv.height) * Math.min(1, t));
  const out = { blob: await toBlob(cv, 0.9), thumb: await toBlob(small, 0.8), w: cv.width, h: cv.height };
  if (!out.blob || !out.thumb) throw new Error('encode');
  return out;
}
function forget(id) {
  for (const k of [id, id + ':s', id + ':o']) if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
}

// A new picture: scaled down if it is huge, framed by the player, then
// offered for cutting straight away.
async function addPicture(file) {
  if (!file || cur || !db || cropper.open) return;
  loading(true);
  let orig;
  try {
    let src, sw, sh;
    try { src = await createImageBitmap(file); sw = src.width; sh = src.height; }
    catch (e) { const u = URL.createObjectURL(file); try { src = await loadImage(u); } finally { URL.revokeObjectURL(u); } sw = src.naturalWidth; sh = src.naturalHeight; }
    if (!sw || !sh) throw new Error('empty');
    orig = shrink(src, sw, sh, ORIG, '#f1ecdf');
    if (src.close) src.close();
  } catch (e) {
    loading(false); note('That file would not open'); return;
  }
  loading(false);
  const crop = await frameIt(orig, orig.width, orig.height, null);
  if (!crop) return;
  loading(true);
  try {
    const rec = { id: 'u:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...(await cutOut(orig, crop)), orig: await toBlob(orig, 0.9), crop, added: Date.now() };
    if (!rec.orig) throw new Error('encode');
    if (!(await db.putPic(rec))) { loading(false); note('No room left to keep it'); return; }
    db.persist();
    await refresh();
    $('gallery').scrollTop = 0;
    loading(false);
    openSetup(pics.find((p) => p.id === rec.id));
  } catch (e) {
    loading(false); note('That file would not open');
  }
}
// Frame one of the player's pictures again, from the photo as it came.
// Pictures added before framing existed start from the picture itself.
async function reframe(p) {
  const r = p.rec, from = r.orig || r.blob;
  closeSetup();
  loading(true);
  let im;
  try { im = await loadImage(urlOf(p.id + ':o', from)); }
  catch (e) { loading(false); note('That picture would not open'); return; }
  loading(false);
  const crop = await frameIt(im, im.naturalWidth, im.naturalHeight, r.orig ? r.crop : null);
  if (!crop) { openSetup(p); return; }
  loading(true);
  try {
    const rec = { ...r, ...(await cutOut(im, crop)), orig: from, crop };
    if (!(await db.putPic(rec))) { loading(false); note('No room left to keep it'); openSetup(p); return; }
    // the old cut no longer fits the new picture
    await db.delSave(p.id);
    const done = store.get('done', {});
    if (done[p.id]) { delete done[p.id]; store.set('done', done); }
    for (const k of [p.id, p.id + ':s']) if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
    await refresh();
    loading(false);
    openSetup(pics.find((x) => x.id === p.id));
  } catch (e) {
    loading(false); note('That picture would not open');
  }
}
$('file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; addPicture(f); };
// a picture can also be dropped on the page or pasted
addEventListener('dragover', (e) => { e.preventDefault(); if (!cur) document.body.classList.add('drop'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
addEventListener('drop', (e) => {
  e.preventDefault(); document.body.classList.remove('drop');
  const f = [...(e.dataTransfer ? e.dataTransfer.files : [])].find((x) => /^image\//.test(x.type));
  if (f && !$('setup').classList.contains('on') && !cropper.open) addPicture(f);
});
addEventListener('paste', (e) => {
  const f = [...(e.clipboardData ? e.clipboardData.files : [])].find((x) => /^image\//.test(x.type));
  if (f && !$('setup').classList.contains('on') && !cropper.open) addPicture(f);
});

// ------------------------------------------------------------------ how many pieces
const BIN = $('setDel').innerHTML, FRAME = $('setCrop').innerHTML;
const pick = { pic: null, seed: 1, grid: null, save: null };

function openSetup(p) {
  if (!p) return;
  pick.pic = p; pick.save = saves.get(p.id) || null; pick.seed = (Math.random() * 0x7fffffff) | 0;
  // the size is kept as a number of pieces, so adding sizes never moves it
  const want = store.get('pieces', 16);
  let at = COUNTS.reduce((b, c, i) => (Math.abs(c - want) < Math.abs(COUNTS[b] - want) ? i : b), 0);
  if (pick.save) {
    // the slider starts where the unfinished puzzle is
    let bd = 1e9;
    COUNTS.forEach((c, i) => { const d = Math.abs(c - pick.save.n); if (d < bd) { bd = d; at = i; } });
  }
  $('setRange').value = at;
  $('setTitle').textContent = titleOf(p);
  $('setImg').src = p.full();
  $('setPlay').textContent = pick.save ? 'Continue' : 'Play';
  $('setNew').hidden = !pick.save;
  $('setDel').hidden = !p.own; $('setDel').classList.remove('sure');
  $('setDel').innerHTML = BIN;
  $('setCrop').hidden = !p.own; $('setCrop').classList.remove('sure');
  $('setCrop').innerHTML = FRAME;
  count();
  $('setup').classList.add('on');
  $('gallery').inert = $('hud').inert = true;
  drawCut();
}
function closeSetup() {
  $('setup').classList.remove('on');
  $('gallery').inert = $('hud').inert = false;
}

// The number under the picture and the cut drawn over it. While the slider
// rests on an unfinished puzzle's size, the cut shown is that puzzle's own.
function count() {
  const p = pick.pic, r = $('setRange'), at = +r.value, s = pick.save;
  if (!p) return;
  const g = gridFor(p.w, p.h, COUNTS[at]);
  const same = s && Math.abs(COUNTS[at] - s.n) === Math.min(...COUNTS.map((c) => Math.abs(c - s.n)));
  pick.grid = same ? { cols: s.cols, rows: s.rows, n: s.n, seed: s.seed } : { ...g, seed: pick.seed };
  $('setN').textContent = pick.grid.n;
  $('setNew').textContent = 'New puzzle';
  $('setPlay').textContent = s ? 'Resume · ' + s.n : 'Play';
  $('smaller').disabled = at === 0;
  $('larger').disabled = at === COUNTS.length - 1;
  r.style.setProperty('--at', (at / (COUNTS.length - 1)) * 100 + '%');
  r.setAttribute('aria-valuetext', pick.grid.n + ' pieces');
  drawCut();
}
function drawCut() {
  const cv = $('setCut'), im = $('setImg'), g = cv.getContext('2d'), q = pick.grid;
  const w = im.clientWidth, h = im.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
  if (!w || !h || !q) return;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  g.scale(d, d);
  const path = seamsOutline(new Path2D(), makeCut(q.cols, q.rows, q.seed), w / q.cols, h / q.rows);
  const fine = w / q.cols < 14;
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(10,8,6,.5)'; g.lineWidth = fine ? 1.2 : 2.6; g.stroke(path);
  g.strokeStyle = 'rgba(255,248,232,.85)'; g.lineWidth = fine ? 0.5 : 1; g.stroke(path);
}
$('setRange').oninput = () => { count(); sound.tick(); };
$('setRange').onchange = () => store.set('pieces', COUNTS[+$('setRange').value]);
for (const [id, step] of [['smaller', -1], ['larger', 1]]) {
  $(id).onclick = () => {
    const r = $('setRange');
    r.value = +r.value + step; r.oninput(); r.onchange();
  };
}
$('setImg').onload = drawCut;
$('setClose').onclick = closeSetup;
$('setup').onclick = (e) => { if (e.target === $('setup')) closeSetup(); };
$('setPlay').onclick = () => (pick.save ? play(pick.pic, pick.save, pick.save) : play(pick.pic, pick.grid, null));
$('setNew').onclick = () => {
  if ($('setNew').textContent !== 'Replace save?') {
    $('setNew').textContent = 'Replace save?'; return;
  }
  play(pick.pic, { ...gridFor(pick.pic.w, pick.pic.h, COUNTS[+$('setRange').value]), seed: pick.seed }, null);
};
// the bin asks once more before it throws a picture away
$('setDel').onclick = async () => {
  const b = $('setDel'), p = pick.pic;
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Delete?'; return; }
  closeSetup();
  await db.delPic(p.id);
  forget(p.id);
  const done = store.get('done', {});
  if (done[p.id]) { delete done[p.id]; store.set('done', done); }
  refresh();
};

// Framing again throws away an unfinished puzzle, so then it asks first.
$('setCrop').onclick = () => {
  const b = $('setCrop'), p = pick.pic;
  if (pick.save && !b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Start over?'; return; }
  reframe(p);
};

// ------------------------------------------------------------------ playing
// q: { cols, rows, seed }. s: the unfinished puzzle to carry on with, or null.
async function play(p, q, s) {
  if (cur) return;
  sound.start();
  closeSetup();
  loading(0);
  try {
    // Both the bundled pictures and saved uploads are already sized for play.
    // The image survives a canvas wipe and can repaint every sprite.
    const img = await loadImage(p.full());
    await frame();
    await table.load({ img, scene: p.own ? null : p.id.slice(2), cols: q.cols, rows: q.rows, seed: q.seed, save: s, progress: loading });
  } catch (e) {
    loading(false); note('That picture would not open');
    return;
  }
  // New sheets need coverage before the first resume. The helper uses the
  // same listener when it next scans the detached canvases.
  for (const surface of table.surfaces()) surface.addEventListener('contextrestored', requestRestore);
  if (!s && saves.has(p.id)) { saves.delete(p.id); db.delSave(p.id); }
  cur = { pic: p, cols: q.cols, rows: q.rows, seed: q.seed, n: q.cols * q.rows, ms: s ? s.ms || 0 : 0, since: performance.now(), won: false };
  $('lidImg').src = p.full();
  setLid(false); setGhost(store.get('guide', true)); setEdges(false);
  $('edges').hidden = q.cols <= 2 || q.rows <= 2;
  $('win').classList.remove('on');
  document.body.classList.remove('won'); document.body.classList.add('playing');
  history.pushState({ keepsake: 'play' }, '');
  progress();
  loading(false);
  if (!store.get('tapTaught', false)) {
    store.set('tapTaught', true); note('Tap a piece, then its spot', 4500);
  }
}

const spent = () => (cur ? cur.ms + (document.hidden ? 0 : performance.now() - cur.since) : 0);
function progress() { if (cur) $('prog').innerHTML = `${table.placed}<i> / ${cur.n}</i>`; }

async function save() {
  clearTimeout(saveTimer);
  if (!cur || cur.won) return;
  const snap = table.snapshot();
  if (!snap) return;
  const rec = { id: cur.pic.id, cols: cur.cols, rows: cur.rows, seed: cur.seed, ms: spent(), at: Date.now(), ...snap };
  saves.set(rec.id, rec);
  await db.putSave(rec);
}

function won() {
  if (!cur) return;
  $('note').classList.remove('on');
  cur.won = true; cur.ms = spent();
  clearTimeout(saveTimer);
  saves.delete(cur.pic.id); db.delSave(cur.pic.id);
  const done = store.get('done', {}), was = done[cur.pic.id];
  if (!was || cur.n > was.n || (cur.n === was.n && cur.ms < was.ms)) done[cur.pic.id] = { n: cur.n, ms: Math.round(cur.ms) };
  store.set('done', done);
  store.set('solved', store.get('solved', 0) + 1);
  store.set('most', Math.max(store.get('most', 0), cur.n));
  $('winText').textContent = `${cur.n} pieces · ${clock(cur.ms)}`;
  document.body.classList.add('won');
  setLid(false);
  sound.win();
}

async function leave() {
  if (!cur) return;
  const was = cur;
  if (!was.won) await save();
  cur = null;
  $('note').classList.remove('on'); $('note').hidden = false;
  table.unload();
  setLid(false);
  $('win').classList.remove('on');
  document.body.classList.remove('playing', 'won');
  paint();
}
// the phone's own back button leads to the pictures too, not out of the game
function goBack() { if (history.state && history.state.keepsake) history.back(); else leave(); }
addEventListener('popstate', () => { if ($('setup').classList.contains('on')) closeSetup(); leave(); });
$('back').onclick = goBack;
$('winMore').onclick = goBack;

// time on a hidden page does not count, and the puzzle is saved before the page can be thrown away
document.addEventListener('visibilitychange', () => {
  if (!cur || cur.won) return;
  if (document.hidden) { cur.ms += performance.now() - cur.since; save(); } else cur.since = performance.now();
});
addEventListener('pagehide', () => { save(); });

// ------------------------------------------------------------------ the buttons over the table
function toggle(el, on) { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); }
function setGhost(on) { toggle($('ghost'), on); table.setGhost(on); }
function setEdges(on) { toggle($('edges'), on); table.setEdges(on); }
function setLid(on) {
  const lid = $('lid');
  toggle($('eye'), on); lid.classList.toggle('on', on); lid.setAttribute('aria-hidden', !on);
  if (on) keepLidIn(); else lid.classList.remove('wide');
}
$('eye').onclick = () => { setLid(!$('lid').classList.contains('on')); sound.tick(); };
$('edges').onclick = () => {
  const on = !$('edges').classList.contains('on');
  if (on && !table.hasEdges) return note('No edges left in the tray');
  setEdges(on); note(on ? 'Edges only' : 'All pieces', 1400); sound.tick();
};
$('hint').onclick = () => { if (table.hint()) sound.tick(); };
$('fit').onclick = () => { table.fit(); sound.tick(); };
$('ghost').onclick = (e) => { e.stopPropagation(); setGhost(!$('ghost').classList.contains('on')); store.set('guide', $('ghost').classList.contains('on')); sound.tick(); };
$('sweep').onclick = () => { if (table.sweep()) { setEdges(false); sound.sweep(); } else note('No loose pieces', 1200); };

// The finished picture is a card that can be dragged anywhere. A tap makes it
// large, another makes it small again.
function keepLidIn() {
  const lid = $('lid'), r = lid.getBoundingClientRect();
  lid.style.left = Math.max(6, Math.min(innerWidth - r.width - 14, lid.offsetLeft)) + 'px';
  lid.style.top = Math.max($('hud').offsetHeight + 6, Math.min(innerHeight - r.height - 14, lid.offsetTop)) + 'px';
}
{
  const lid = $('lid');
  let d = null;
  lid.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#ghost')) return;
    try { lid.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    d = { id: e.pointerId, x: e.clientX, y: e.clientY, l: lid.offsetLeft, t: lid.offsetTop, far: false };
  });
  lid.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 6) d.far = true;
    if (d.far) { lid.style.left = d.l + dx + 'px'; lid.style.top = d.t + dy + 'px'; }
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.far && e.type === 'pointerup') { lid.classList.toggle('wide'); if (lid.classList.contains('wide')) { lid.style.left = '6px'; } sound.tick(); }
    d = null;
    requestAnimationFrame(keepLidIn);
  };
  lid.addEventListener('pointerup', end);
  lid.addEventListener('pointercancel', end);
}
addEventListener('resize', () => { placeNote(); if ($('setup').classList.contains('on')) drawCut(); if ($('lid').classList.contains('on')) keepLidIn(); });
addEventListener('keydown', (e) => {
  if (cropper.open) { if (e.key === 'Escape') cropper.cancel(); else if (e.key === 'Enter') { e.preventDefault(); cropper.accept(); } return; }
  if (e.key !== 'Escape') return;
  if ($('setup').classList.contains('on')) closeSetup(); else if ($('lid').classList.contains('on')) setLid(false);
});

// ------------------------------------------------------------------ start
const requestRestore = onGraphicsRestore(() => {
  repaintRoom();
  if ($('setup').classList.contains('on')) drawCut();
  table.restore();
}, table.surfaces);

// a reload in the middle of a puzzle leaves its history entry behind; it means nothing now
if (history.state && history.state.keepsake) history.replaceState(null, '');
(async () => {
  db = await openStore();
  await refresh();
})();

if (new URLSearchParams(location.search).has('debug')) {
  window.__dbg = {
    table, store, sound,
    get cur() { return cur; }, get pics() { return pics; }, get saves() { return saves; }, get db() { return db; },
    open: (i) => openSetup(pics[i]),
    start: (i, n) => play(pics[i], { ...gridFor(pics[i].w, pics[i].h, n), seed: 7 }, null),
    solve: (k = 1) => table.solve(k), scatter: (k = 10) => table.scatter(k),
    add: addPicture, reframe: (i) => reframe(pics[i]), cropper, save, leave,
  };
}
