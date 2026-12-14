// The sheet where a photo of the player's own is framed before it is cut.
// The frame stays put while the photo slides and scales under it: drag to
// move the photo, pinch, scroll or use the slider to scale it. The frame's
// corners and sides resize it, and four shapes keep it to a set proportion.
// When a hand lets go of the frame it grows back to fill the sheet.
//
// Everything is kept in the photo's own pixels: C is the part that will be
// cut, F is where that part sits on screen and s is screen pixels per photo
// pixel. The photo's corner on screen is always F - C * s.

const MIN_FRAME = 44;   // smallest frame on screen, CSS pixels
const HIT = 30;         // how near a corner or a side a touch must land

export function createCropper({ root, view, bar, zoom, done, close, shapes, tick = () => {} }) {
  const g = view.getContext('2d');
  let img = null, iw = 1, ih = 1, resolve = null;
  let C = null, F = null, s = 1, lock = 0;
  let W = 0, H = 0, dpr = 1, room = null;
  let tween = null, guide = 0, guideTo = 0, raf = 0;
  const pts = new Map();
  let mode = null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // the longest the cut can be for a shape, and the shortest it may get
  const longest = (a) => { const w = Math.min(iw, ih * a); return Math.max(w, w / a); };
  const shortest = () => Math.min(Math.max(iw, ih), Math.max(320, Math.max(iw, ih) / 6));
  const minSide = () => Math.max(24, shortest() / 4);

  // ---------------------------------------------------------------- layout
  function measure() {
    const r = root.getBoundingClientRect(), b = bar.getBoundingClientRect(), ps = getComputedStyle(root);
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.width = Math.round(W * dpr); view.height = Math.round(H * dpr);
    const x0 = parseFloat(ps.paddingLeft), y0 = parseFloat(ps.paddingTop);
    let x1 = W - parseFloat(ps.paddingRight), y1 = H - parseFloat(ps.paddingBottom);
    // the controls sit either under the picture or beside it
    if (b.top - r.top > H * 0.5) y1 = Math.min(y1, b.top - r.top - 18);
    else x1 = Math.min(x1, b.left - r.left - 22);
    room = { x: x0, y: y0, w: Math.max(60, x1 - x0), h: Math.max(60, y1 - y0) };
  }
  // the frame as large as the sheet allows, in the middle of it
  function fitted() {
    const k = Math.min(room.w / C.w, room.h / C.h);
    return { x: room.x + (room.w - C.w * k) / 2, y: room.y + (room.h - C.h * k) / 2, w: C.w * k, h: C.h * k };
  }
  function settle(animate = true) {
    const to = fitted();
    if (!animate || !F) { F = to; s = F.w / C.w; tween = null; }
    else tween = { from: { ...F }, to, t0: performance.now() };
    kick();
  }
  function clampC() {
    C.w = Math.min(C.w, iw); C.h = Math.min(C.h, ih);
    C.x = clamp(C.x, 0, iw - C.w); C.y = clamp(C.y, 0, ih - C.h);
  }
  const origin = () => ({ x: F.x - C.x * s, y: F.y - C.y * s });

  // ---------------------------------------------------------------- scaling
  // k > 1 scales the photo up: less of it is in the frame
  function zoomAt(px, py, k) {
    if (k > 1) k = Math.min(k, Math.max(1, Math.max(C.w, C.h) / shortest()));
    else k = Math.max(k, Math.max(C.w / iw, C.h / ih));
    if (Math.abs(k - 1) < 1e-4) return;
    const qx = C.x + (px - F.x) / s, qy = C.y + (py - F.y) / s;
    C.w /= k; C.h /= k; s *= k;
    C.x = qx - (px - F.x) / s; C.y = qy - (py - F.y) / s;
    clampC();
  }
  // the slider runs from the whole photo to the closest view, evenly by eye
  function level() {
    const hi = longest(C.w / C.h), lo = shortest();
    return hi <= lo ? 0 : clamp(Math.log(hi / Math.max(C.w, C.h)) / Math.log(hi / lo), 0, 1);
  }
  function syncZoom() {
    const t = level();
    zoom.value = Math.round(t * 1000);
    zoom.style.setProperty('--at', t * 100 + '%');
  }
  zoom.addEventListener('input', () => {
    if (!img) return;
    const hi = longest(C.w / C.h), lo = shortest(), t = zoom.value / 1000;
    const want = hi * Math.pow(Math.min(1, lo / hi), t);
    zoomAt(F.x + F.w / 2, F.y + F.h / 2, Math.max(C.w, C.h) / want);
    zoom.style.setProperty('--at', t * 100 + '%');
    kick();
  });

  // ---------------------------------------------------------------- the frame's edges
  function hitTest(x, y) {
    const xs = [[F.x, -1], [F.x + F.w, 1]], ys = [[F.y, -1], [F.y + F.h, 1]];
    let best = null, bd = HIT;
    for (const [cx, sx] of xs) for (const [cy, sy] of ys) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < bd) { bd = d; best = { sx, sy, ox: x - cx, oy: y - cy }; }
    }
    if (best || lock) return best;
    // sides, only for a free frame; never so near each other that a small frame can't be moved
    const reach = Math.min(HIT * 0.7, F.w / 4, F.h / 4);
    const inX = x > F.x + reach && x < F.x + F.w - reach, inY = y > F.y + reach && y < F.y + F.h - reach;
    for (const [cx, sx] of xs) if (inY && Math.abs(x - cx) < reach) return { sx, sy: 0, ox: x - cx, oy: 0 };
    for (const [cy, sy] of ys) if (inX && Math.abs(y - cy) < reach) return { sx: 0, sy, ox: 0, oy: y - cy };
    return null;
  }
  function dragEdge(px, py, h) {
    const o = origin();
    // the frame stays on the sheet and on the photo
    const bx0 = Math.max(room.x, o.x), by0 = Math.max(room.y, o.y);
    const bx1 = Math.min(room.x + room.w, o.x + iw * s), by1 = Math.min(room.y + room.h, o.y + ih * s);
    const m = Math.max(MIN_FRAME, minSide() * s);
    let x0 = F.x, y0 = F.y, x1 = F.x + F.w, y1 = F.y + F.h;
    const x = px - h.ox, y = py - h.oy;
    if (!lock) {
      if (h.sx < 0) x0 = clamp(x, bx0, x1 - m); else if (h.sx > 0) x1 = clamp(x, x0 + m, bx1);
      if (h.sy < 0) y0 = clamp(y, by0, y1 - m); else if (h.sy > 0) y1 = clamp(y, y0 + m, by1);
    } else {
      // a set shape grows from the opposite corner
      const ax = h.sx < 0 ? x1 : x0, ay = h.sy < 0 ? y1 : y0;
      const most = Math.min(h.sx < 0 ? ax - bx0 : bx1 - ax, (h.sy < 0 ? ay - by0 : by1 - ay) * lock);
      const w = Math.min(Math.max(Math.abs(x - ax), Math.abs(y - ay) * lock, m, m * lock), most);
      x0 = h.sx < 0 ? ax - w : ax; x1 = x0 + w;
      y0 = h.sy < 0 ? ay - w / lock : ay; y1 = y0 + w / lock;
    }
    F = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    C = { x: (x0 - o.x) / s, y: (y0 - o.y) / s, w: F.w / s, h: F.h / s };
  }

  // ---------------------------------------------------------------- hands
  const local = (e) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function pinchOf() {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  view.addEventListener('pointerdown', (e) => {
    if (!img || pts.size >= 2) return;
    e.preventDefault();
    try { view.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    const p = local(e);
    pts.set(e.pointerId, p);
    if (tween) { F = { ...tween.to }; s = F.w / C.w; tween = null; }
    if (pts.size === 1) {
      const h = hitTest(p.x, p.y);
      mode = h ? { kind: 'edge', h } : { kind: 'pan' };
    } else {
      if (mode && mode.kind === 'edge') settle(false);
      mode = { kind: 'pinch', ...pinchOf() };
    }
    guideTo = 1; kick();
  });
  view.addEventListener('pointermove', (e) => {
    const was = pts.get(e.pointerId);
    if (!was || !mode) return;
    const p = local(e);
    pts.set(e.pointerId, p);
    if (mode.kind === 'pan') {
      C.x -= (p.x - was.x) / s; C.y -= (p.y - was.y) / s; clampC();
    } else if (mode.kind === 'edge') {
      dragEdge(p.x, p.y, mode.h);
    } else {
      const n = pinchOf();
      C.x -= (n.x - mode.x) / s; C.y -= (n.y - mode.y) / s; clampC();
      if (mode.d > 8) zoomAt(n.x, n.y, n.d / mode.d);
      Object.assign(mode, n);
    }
    syncZoom(); kick();
  });
  function lift(e) {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size === 1) { mode = { kind: 'pan' }; return; }
    if (mode && mode.kind === 'edge') { settle(); tick(); }
    mode = null; guideTo = 0; kick();
  }
  view.addEventListener('pointerup', lift);
  view.addEventListener('pointercancel', lift);
  view.addEventListener('wheel', (e) => {
    if (!img) return;
    e.preventDefault();
    const p = local(e), dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    zoomAt(p.x, p.y, Math.exp(-dy * 0.0018));
    syncZoom(); kick();
  }, { passive: false });

  // ---------------------------------------------------------------- shapes
  function setShape(a, quiet) {
    shapes.forEach((b) => { const on = +b.dataset.a === a; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (quiet) { lock = a; return; }
    const o = origin(), again = a === lock;
    lock = a;
    if (a) {
      // about as much of the photo as before, around the same middle
      let w = Math.sqrt(C.w * C.h * a), h = w / a;
      const k = Math.min(1, iw / w, ih / h); w *= k; h *= k;
      C = { x: C.x + C.w / 2 - w / 2, y: C.y + C.h / 2 - h / 2, w, h };
    } else if (again) C = { x: 0, y: 0, w: iw, h: ih }; // free, chosen again: the whole photo
    else return;
    clampC();
    F = { x: o.x + C.x * s, y: o.y + C.y * s, w: C.w * s, h: C.h * s };
    settle(); syncZoom(); tick();
  }
  shapes.forEach((b) => { b.onclick = () => img && setShape(+b.dataset.a); });

  // ---------------------------------------------------------------- drawing
  function kick() { if (!raf && img) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (!img) return;
    if (tween) {
      const t = Math.min(1, (now - tween.t0) / 260), e = 1 - Math.pow(1 - t, 3);
      const a = tween.from, b = tween.to;
      F = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e, h: a.h + (b.h - a.h) * e };
      s = F.w / C.w;
      if (t >= 1) tween = null;
    }
    guide += (guideTo - guide) * 0.2;
    if (Math.abs(guideTo - guide) < 0.02) guide = guideTo;
    draw();
    if (tween || guide !== guideTo) kick();
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const o = origin();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, o.x, o.y, iw * s, ih * s);
    // a dusk veil over everything left out
    g.fillStyle = 'rgba(3,22,30,.68)';
    g.beginPath(); g.rect(0, 0, W, H); g.rect(F.x, F.y, F.w, F.h); g.fill('evenodd');
    // the frame: a fine line with a soft glow
    g.save();
    g.shadowColor = 'rgba(255,220,145,.6)'; g.shadowBlur = 14;
    g.strokeStyle = 'rgba(255,241,205,.92)'; g.lineWidth = 1;
    g.strokeRect(F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1);
    g.restore();
    if (guide > 0.01) {
      g.strokeStyle = `rgba(255,241,205,${0.38 * guide})`; g.lineWidth = 0.75;
      g.beginPath();
      for (let i = 1; i < 3; i++) {
        g.moveTo(F.x + F.w * i / 3, F.y); g.lineTo(F.x + F.w * i / 3, F.y + F.h);
        g.moveTo(F.x, F.y + F.h * i / 3); g.lineTo(F.x + F.w, F.y + F.h * i / 3);
      }
      g.stroke();
    }
    // gold corners, and small marks on the sides of a free frame
    const L = Math.min(22, F.w / 3, F.h / 3), d = 1.5;
    g.strokeStyle = '#ffdc91'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (const [cx, sx] of [[F.x - d, 1], [F.x + F.w + d, -1]]) for (const [cy, sy] of [[F.y - d, 1], [F.y + F.h + d, -1]]) {
      g.moveTo(cx + sx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * L);
    }
    if (!lock) {
      const mx = F.x + F.w / 2, my = F.y + F.h / 2, m = Math.min(9, F.w / 8, F.h / 8);
      g.moveTo(mx - m, F.y - d); g.lineTo(mx + m, F.y - d);
      g.moveTo(mx - m, F.y + F.h + d); g.lineTo(mx + m, F.y + F.h + d);
      g.moveTo(F.x - d, my - m); g.lineTo(F.x - d, my + m);
      g.moveTo(F.x + F.w + d, my - m); g.lineTo(F.x + F.w + d, my + m);
    }
    g.stroke();
  }

  // ---------------------------------------------------------------- open and close
  function finish(v) {
    root.classList.remove('on');
    cancelAnimationFrame(raf); raf = 0;
    pts.clear(); mode = null; img = null; tween = null;
    const r = resolve; resolve = null;
    if (r) r(v);
  }
  done.onclick = () => {
    if (!img) return;
    const x = Math.round(C.x), y = Math.round(C.y);
    finish({ x, y, w: Math.max(1, Math.min(iw - x, Math.round(C.w))), h: Math.max(1, Math.min(ih - y, Math.round(C.h))) });
  };
  close.onclick = () => finish(null);
  addEventListener('resize', () => { if (img) { measure(); settle(false); } });

  return {
    get open() { return !!img; },
    // resolves with the part of the photo to keep, or null if the sheet was closed
    edit(image, w, h, crop) {
      if (resolve) finish(null);
      img = image; iw = w; ih = h;
      C = crop ? { ...crop } : { x: 0, y: 0, w, h };
      clampC();
      F = null; guide = guideTo = 0;
      setShape(0, true);
      root.classList.add('on');
      measure(); settle(false); syncZoom();
      return new Promise((r) => { resolve = r; });
    },
    cancel: () => finish(null),
    accept: () => done.onclick(),
  };
}
