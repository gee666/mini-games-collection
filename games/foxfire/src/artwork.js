// Sheets are created lazily, including after a skin change or resize.
// Detached canvases don't send their restoration events to the document.
let requestRestore;
export function watchArtwork(request) {
  requestRestore = request;
}

export function artwork() {
  const c = document.createElement('canvas');
  c.addEventListener('contextrestored', requestRestore);
  return c;
}
