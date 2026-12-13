// A hidden tab can lose the contents of its drawing surfaces without a
// resize, and without a context event on the visible canvas. Repaint from
// game state after the page is visible and has a usable viewport again.
// Pass a function for detached sprite sheets that are replaced on rebuild.
export function onGraphicsRestore(rebuild, surfaces = []) {
  const watched = new WeakSet();
  let pending = false, frame = 0;

  function watch() {
    const sheets = typeof surfaces === 'function' ? surfaces() : surfaces;
    for (const canvas of sheets) {
      if (!canvas || watched.has(canvas)) continue;
      watched.add(canvas);
      canvas.addEventListener('contextrestored', request);
      canvas.addEventListener('webglcontextlost', allowRestore);
      canvas.addEventListener('webglcontextrestored', request);
    }
  }
  function allowRestore(event) {
    // Unlike a 2D loss, WebGL requires opting in to restoration.
    event.preventDefault();
  }
  function paint() {
    frame = 0;
    if (document.hidden) return;
    if (!innerWidth || !innerHeight) { request(); return; }
    pending = false;
    rebuild();
    watch();
  }
  function request() {
    pending = true;
    if (!document.hidden && !frame) frame = requestAnimationFrame(paint);
  }
  function away() {
    pending = true;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  document.addEventListener('visibilitychange', () => document.hidden ? away() : request());
  document.addEventListener('freeze', away);
  document.addEventListener('resume', request);
  window.addEventListener('pagehide', away);
  window.addEventListener('pageshow', e => { if (pending || e.persisted) request(); });
  window.addEventListener('blur', away);
  window.addEventListener('focus', () => { if (pending) request(); });
  document.addEventListener('contextrestored', request, true);
  document.addEventListener('webglcontextlost', allowRestore, true);
  document.addEventListener('webglcontextrestored', request, true);
  watch();
  return request;
}
