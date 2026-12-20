// Distances are CSS pixels. The first nudge is deliberately much shorter
// than each subsequent step. A drag is never reclassified as a tap, even
// if it hits the wall or the thumb rolls back to its starting point.
const TAP_RADIUS = 5, TAP_MS = 310, NUDGE = 7;
const VERTICAL = 11, FLICK = 38;
// While sinking, the thumb drifts sideways a little; only a clear sideways
// move from where the sink began steers the stone.
const STEER = 16;
// A sharp move counts as "down" within about 32° of straight down.
// While the thumb moves that way faster than RUSH, its sideways drift is
// ignored, so a quick flick never walks the stone into another column.
const SLOPE = 1.6, RUSH = .6;
// A drop can also finish a slower drag: the last ~100 ms must be a sharp
// downward stroke of at least SNAP pixels.
const SHARP = .9, SNAP = 30, QUICK_MS = 225;

export function gesture(start, cell, { shift, sink, turn, keep, drop }) {
  const x0 = start.clientX, y0 = start.clientY, t0 = start.timeStamp;
  const stride = Math.max(26, Math.min(40, cell));
  const row = Math.max(18, Math.min(34, cell * .8));
  let axis = '', tap = true, direction = 0, next = 0, peak = 0, sunk = 0;
  let samples = [[t0, 0, 0]];
  let anchor = 0, steered = false, drift = 0, lastX = 0;
  const moves = [];

  function move(dir, time) {
    if (!shift(dir)) return false;
    moves.push([time, dir]);
    return true;
  }

  function slide(x, time) {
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
      if (!move(direction, time)) { next = x + direction * stride; break; }
      next += direction * stride;
    }
  }

  // Land the stone where the flick began: take back any sideways steps the
  // flick itself made, then drop.
  function land(since) {
    while (moves.length && moves[moves.length - 1][0] > since) {
      if (!shift(-moves.pop()[1])) break;
    }
    drop();
  }

  // Process pointerup as a real sample too. Some phones deliver a whole
  // short swipe as down/up with no intervening pointermove.
  return function sample(event, end = false) {
    const now = event.timeStamp;
    const rx = event.clientX - x0, dy = event.clientY - y0;
    const ms = now - t0;
    if (Math.hypot(rx, dy) > TAP_RADIUS) tap = false;

    samples.push([now, rx, dy]);
    samples = samples.filter(([t]) => now - t <= 100);
    const [t, sx, sy] = samples[0];
    const dt = Math.max(1, now - t);
    const vx = (rx - sx) / dt, vy = (dy - sy) / dt;
    const rushing = vy > RUSH && vy >= Math.abs(vx) * SLOPE;
    if (rushing) drift += rx - lastX;
    lastX = rx;

    // The clear command: a sharp move roughly down lands the stone,
    // whatever the thumb did sideways on the way.
    if (end && dy > 0) {
      const x = Math.abs(rx), y = dy;
      if (ms < QUICK_MS && y >= FLICK && y >= x * SLOPE) return land(t0);
      if (vy > SHARP && vy >= Math.abs(vx) * SLOPE && dy - sy >= SNAP) return land(t);
    }

    const dx = rx - drift;
    const x = Math.abs(dx), y = Math.abs(dy);
    if (!axis) {
      if (x >= NUDGE && x >= y) axis = 'x';
      else if (y >= VERTICAL && y > x) { axis = 'y'; anchor = dx; }
    }
    if (axis === 'x') return slide(dx, now);
    if (axis !== 'y') {
      if (end && tap && ms < TAP_MS) turn();
      return;
    }

    // Sinking and steering share one touch: drag down, then slide sideways
    // without lifting the finger.
    // The first step needs a clear sideways move; after that it steps like
    // an ordinary slide.
    if (!steered) {
      const steer = Math.max(STEER, stride * .5);
      if (Math.abs(dx - anchor) >= steer) {
        steered = true;
        anchor += Math.sign(dx - anchor) * (steer - NUDGE);
      }
    }
    if (steered) slide(dx - anchor, now);

    if (end && !steered && dy < 0 && !sunk && y >= FLICK && y > x * 1.2
      && (ms < 290 || vy < -.55)) return keep();
    // Reserve the start of a fast flick for dropping, not soft-drop points.
    if (!end && ms < QUICK_MS && vy > .35) return;
    while (dy >= (sunk + 1) * row && sink()) sunk++;
  };
}
