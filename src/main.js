import { GAMES, record } from './games.js?v=b91137ff';
import { animate } from './art.js?v=b91137ff';
import { gameStorage } from '../shared/storage.js?v=b91137ff';

const $ = id => document.getElementById(id);
const site = gameStorage('collection');
const filters = [...document.querySelectorAll('nav button')];
// The in-game Home button opens a new page, unlike the browser Back button.
// Restore the shelf the player left in this tab without forcing a reload.
let returning = null;
try {
  const previous = JSON.parse(sessionStorage.getItem('mini-games:return'));
  if (previous?.url === document.referrer) returning = previous;
  sessionStorage.removeItem('mini-games:return');
} catch { /* Storage may be disabled. */ }
let filter = history.state?.filter || returning?.filter || 'all';
if (!filters.some(button => button.dataset.filter === filter)) filter = 'all';
const cards = GAMES.map(game => {
  const { id, name } = game;
  const item = document.createElement('li');
  item.innerHTML = `
    <a href="games/${id}/">
      <span class="paint">
        <img alt="" src="assets/${id}.webp" width="555" height="344">
        <canvas width="500" height="300" aria-hidden="true"></canvas>
        <span class="best"></span>
      </span>
      <span class="caption">${name}<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#triangle"/></svg></span></span>
    </a>
    <button class="favorite" aria-label="Favorite ${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#heart"/></svg></button>`;
  const link = item.querySelector('a');
  link.onclick = () => {
    try {
      sessionStorage.setItem('mini-games:return', JSON.stringify({url:link.href, filter, y:scrollY}));
    } catch { /* The link works without storage too. */ }
  };
  const key = 'favorite:' + id;
  const button = item.querySelector('button');
  const card = { ...game, item, button, key, best: item.querySelector('.best'),
    canvas: item.querySelector('canvas'), store: gameStorage(id) };
  button.onclick = () => {
    card.favorite = !card.favorite;
    site.set(key, card.favorite);
    show();
    if (item.hidden) filters.find(b => b.dataset.filter === filter).focus({preventScroll:true});
  };
  $('games').append(item);
  return card;
});

function show() {
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
  for (const card of cards) {
    card.button.setAttribute('aria-pressed', card.favorite);
    card.item.hidden = !(filter === 'all' || filter === card.category || filter === 'favorites' && card.favorite);
  }
  $('empty').hidden = cards.some(card => !card.item.hidden);
}
function refresh() {
  for (const card of cards) {
    card.best.textContent = record(card.id, card.store);
    card.favorite = site.get(card.key, card.favorite || false);
  }
  show();
}
for (const button of filters) button.onclick = () => {
  filter = button.dataset.filter;
  history.replaceState({filter}, '');
  show();
};
refresh();
animate(cards);
if (returning) {
  history.replaceState({filter}, '');
  scrollTo(0, returning.y);
}
addEventListener('pageshow', e => { if (e.persisted) refresh(); });
addEventListener('storage', refresh);

// ------------------------------------------------------------- install
// On phones and tablets the button is always there until the collection is
// installed. Chrome and Edge offer a prompt we can show from the button; where
// there is none (Safari, Firefox, or before Chrome is ready) the button tells
// how to install from the browser's own menu. Computers never see it.
const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const mobile = ios || (navigator.userAgentData ? navigator.userAgentData.mobile : /android|mobile|tablet|silk|kindle/i.test(navigator.userAgent))
  || matchMedia('(hover: none) and (pointer: coarse)').matches;
let deferred = null;
const btn = $('install'), hint = $('hint');
const installed = (yes) => {
  site.set('installed', yes);
  if (yes) { deferred = null; btn.classList.remove('on'); hint.classList.remove('on'); }
  else if (mobile) btn.classList.add('on');
};
// the app shares storage with the browser on Android, so opening it once marks it installed
if (standalone) site.set('installed', true);
else if (mobile && !site.get('installed', false)) btn.classList.add('on');
// Chrome only offers the prompt when the app is not installed, so an offer means it was removed
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; if (!standalone) installed(false); });
addEventListener('appinstalled', () => installed(true));
if (!standalone && mobile && navigator.getInstalledRelatedApps) {
  navigator.getInstalledRelatedApps().then((apps) => { if (apps.length) installed(true); }).catch(() => {});
}
btn.onclick = async () => {
  if (deferred) {
    deferred.prompt();
    const { outcome } = await deferred.userChoice.catch(() => ({}));
    deferred = null;
    if (outcome === 'accepted') installed(true);
    return;
  }
  hint.textContent = ios
    ? 'In Safari, tap the Share button, then "Add to Home Screen". The games then open full screen from their own icon.'
    : 'Open your browser\'s menu and choose "Install app" or "Add to Home screen".';
  hint.classList.toggle('on');
};
document.addEventListener('pointerdown', (e) => { if (e.target !== btn && !btn.contains(e.target)) hint.classList.remove('on'); });

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
