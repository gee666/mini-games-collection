// Distances are CSS pixels. The first nudge is deliberately much shorter
// than each subsequent step. A drag is never reclassified as a tap, even
// if it hits the wall or the thumb rolls back to its starting point.
const TAP_RADIUS = 5, TAP_MS = 310, NUDGE = 7;
const VERTICAL = 11, FLICK = 38;

export function gesture(start, cell, { shift, sink, turn, keep, drop }) {
  const x0 = start.clientX, y0 = start.clientY, t0 = start.timeStamp;
  const stride = Math.max(26, Math.min(40, cell));
  const row = Math.max(18, Math.min(34, cell * .8));
  let axis = '', tap = true, direction = 0, next = 0, peak = 0, sunk = 0;
  let samples = [[t0, 0]];

  function slide(x) {
    if (!direction) {
      direction = Math.sign(x);
      next = direction * NUDGE;
    }
    // Leave some slack for jitter, but allow a deliberate reversal without
    // retracing all the extra distance dragged past a wall.
    if ((peak - x) * direction >= stride * .62) {
      direction *= -1;
      next = peak + direction * stride * .62;
    }
    if ((x - peak) * direction > 0) peak = x;
    while ((x - next) * direction >= 0) {
      if (!shift(direction)) { next = x + direction * stride; break; }
      next += direction * stride;
    }
  }

  // Process pointerup as a real sample too. Some phones deliver a whole
  // short swipe as down/up with no intervening pointermove.
  return function sample(event, end = false) {
    const dx = event.clientX - x0, dy = event.clientY - y0;
    const x = Math.abs(dx), y = Math.abs(dy), ms = event.timeStamp - t0;
    if (Math.hypot(dx, dy) > TAP_RADIUS) tap = false;
    if (!axis) {
      if (x >= NUDGE && x >= y) axis = 'x';
      else if (y >= VERTICAL && y > x) axis = 'y';
    }
    if (axis === 'x') return slide(dx);
    if (axis !== 'y') {
      if (end && tap && ms < TAP_MS) turn();
      return;
    }

    samples.push([event.timeStamp, dy]);
    samples = samples.filter(([t]) => event.timeStamp - t <= 100);
    const [t, lastY] = samples[0];
    const speed = (dy - lastY) / Math.max(1, event.timeStamp - t);
    if (end && y >= FLICK && y > x * 1.2) {
      if (dy > 0 && (ms < 225 || speed > .9)) return drop();
      if (dy < 0 && !sunk && (ms < 290 || speed < -.55)) return keep();
    }
    // Reserve the start of a fast flick for dropping, not soft-drop points.
    if (!end && ms < 225 && speed > .35) return;
    while (dy >= (sunk + 1) * row && sink()) sunk++;
  };
}
