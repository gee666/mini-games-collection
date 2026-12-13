// The panel behind the ball button: one row per set, each showing its eight
// balls turning. A tap on a row picks that set. It looks like the sound panel
// (it borrows its .sp class) and closes the same way, on a tap anywhere else.
import { SKINS } from './skins.js?v=284237ff';
import { createWisps } from './wisps.js?v=284237ff';

const CSS = `
.sp.lk { width: 300px; max-height: calc(100dvh - 16px); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; padding: 8px 10px 10px; }
.lk-hand {display:none}
#hud.thumb ~ .lk .lk-hand {display:flex;align-items:center;gap:10px;min-height:46px;padding:4px 10px;font-size:21px;cursor:pointer}
.lk-hand input {margin:0;width:21px;height:21px;accent-color:#ffda93}
.lk-row { touch-action: pan-y; display: block; width: 100%; margin: 0; padding: 4px 8px 6px; font: inherit; color: inherit; text-align: left; background: none; border: 1.5px solid transparent; border-radius: 16px 18px 16px 14px; cursor: pointer; transition: background .2s, border-color .2s; }
.lk-row + .lk-row { margin-top: 2px; }
.lk-row:hover { background: rgba(234,223,198,.08); }
.lk-row.on { border-color: rgba(246,213,138,.75); background: rgba(246,213,138,.1); }
.lk-row span { display: block; font-size: 20px; line-height: 1; opacity: .85; }
.lk-row canvas { aspect-ratio: 8; display: block; width: 100%; margin-top: 3px; }
`;

export function createChooser({ button, current, onPick, undoLeft, onHand }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const box = document.createElement('div');
  box.className = 'sp lk'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ball styles and controls');
  button.title = 'Ball styles and controls';
  button.setAttribute('aria-label', button.title);
  const hand = document.createElement('label'), check = document.createElement('input');
  hand.className = 'lk-hand';
  check.type = 'checkbox'; check.checked = undoLeft;
  check.addEventListener('change', () => {
    onHand(check.checked);
    setTimeout(() => open(false), 180);
  });
  hand.append(check, 'Undo on left');
  box.append(hand);
  const rows = SKINS.map((s) => {
    const b = document.createElement('button');
    b.className = 'lk-row'; b.type = 'button';
    const name = document.createElement('span'); name.textContent = s.name;
    const c = document.createElement('canvas');
    b.append(name, c); box.append(b);
    b.addEventListener('click', () => { pick(s.id); });
    return { s, b, c, w: null };
  });
  document.body.append(box);
  let chosen = current, raf = 0, t = 0, last = 0;

  function paintRows() {
    for (const r of rows) r.b.classList.toggle('on', r.s.id === chosen);
  }
  function pick(id) {
    chosen = id; paintRows();
    onPick(id);
    setTimeout(() => open(false), 180);
  }

  // each set is painted when the panel first needs it, one per frame, so it opens at once
  function frame(ms) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; t += dt;
    const dpr = Math.min(2, devicePixelRatio || 1);
    let built = false;
    for (const r of rows) {
      const W = r.c.clientWidth, H = Math.round(W / 8);
      if (!W) continue;
      if (!r.w || r.W !== W) {
        if (built) continue;
        built = true;
        r.W = W; r.c.width = Math.round(W * dpr); r.c.height = Math.round(H * dpr); r.c.style.height = H + 'px';
        r.w = createWisps(); r.w.setSkin(r.s.id); r.w.layout((H / 2) * 0.8, dpr, true, { frames: 24, max: 72 });
      }
      const g = r.c.getContext('2d'), R = r.w.R;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (let k = 1; k <= 8; k++) {
        r.w.draw(g, k, ((k - 0.5) / 8) * W, H / 2 + (r.s.id === 'wisps' ? R * 0.2 : 0), { scale: r.s.id === 'wisps' ? 0.82 : 1, t, spin: t * (r.w.speed * 3) + k * 0.13, eye: 'open' });
      }
    }
  }

  function place() {
    const r = button.getBoundingClientRect(), w = box.offsetWidth;
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    box.style.top = Math.min(r.bottom + 8, Math.max(8, innerHeight - box.offsetHeight - 8)) + 'px';
  }
  function open(on) {
    box.classList.toggle('open', on);
    button.setAttribute('aria-expanded', on);
    cancelAnimationFrame(raf);
    if (on) { paintRows(); place(); box.querySelector(".on").scrollIntoView({block:"nearest"}); last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', (e) => { e.stopPropagation(); open(!box.classList.contains('open')); });
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart']) box.addEventListener(type, (e) => e.stopPropagation());
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); button.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (e.target !== button && !button.contains(e.target)) open(false); });
  addEventListener('resize', () => { if (box.classList.contains('open')) place(); });

  return {
    get open() { return box.classList.contains('open'); },
    close() { open(false); },
    // Drop even the hidden sets. The next visible frame rebuilds one row at a time.
    invalidate() { for (const r of rows) r.w = null; },
  };
}
