// For the three games with an open soundscape. A low voice walks the scale;
// the upper voice answers the last four moves, in the same key as the FX.
// One clock per game, not per action. Fast cascades change the phrase rather
// than queuing a pile of notes that would drown out the next move.
export function counterpoint(ac, output, { root, scale, pulse, pattern, partial, enabled }) {
  const motif = [0, 2, 4, 3];
  let next = ac.currentTime + .08, step = 0, energy = 0, cursor = 0;
  let last = -1, cadence = 0;

  function voice(degree, time, peak, duration, attack) {
    const f = root() * 2 ** (Math.floor(degree / 5) + scale[(degree % 5 + 5) % 5] / 12);
    const envelope = ac.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(peak, time + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    envelope.connect(output);
    for (const [ratio, amount] of [[1, 1], [partial, .16]]) {
      const osc = ac.createOscillator(), gain = ac.createGain();
      osc.frequency.value = f * ratio;
      gain.gain.value = amount;
      osc.connect(gain).connect(envelope);
      osc.start(time); osc.stop(time + duration + .02);
    }
  }

  function schedule() {
    const now = ac.currentTime;
    if (!enabled() || document.hidden || ac.state !== 'running') {
      next = now + .08;
      return;
    }
    if (next < now) next = now + .03;
    while (next < now + .18) {
      const i = step % pattern.length;
      const bar = Math.floor(step / pattern.length);
      const bass = [0, -2, -1, 0][bar % 4];
      if (i === 0) voice(bass, next, .051, pulse * 7, .12);
      const degree = pattern[i];
      if (degree != null) voice(degree + (bar % 2 ? 1 : 0), next, .036, pulse * 4, .025);
      if (cadence) {
        voice([5, 7, 9, 10][4 - cadence], next, .039, pulse * 5, .07);
        cadence--;
      } else if (energy > .09 && (i % 2 || energy > .7)) {
        voice(5 + motif[(cursor + step) % 4], next, .018 + .024 * energy, pulse * 3, .04);
      } else if (i === pattern.length - 1 && bar % 2) {
        voice(5 + motif[(cursor + 3) % 4], next, .025, pulse * 5, .11);
      }
      step++;
      next += pulse * (1 - .12 * energy);
      energy *= .87;
    }
  }
  setInterval(schedule, 90);
  return {
    answer(degree, strength = .3) {
      if (!enabled()) return;
      if (ac.currentTime - last >= .08) {
        motif[cursor] = degree % 5;
        cursor = (cursor + 1) % 4;
        last = ac.currentTime;
      }
      energy = Math.min(1, energy + strength);
    },
    resolve() { if (enabled()) cadence = 4; },
    rest() { energy = 0; cadence = 0; },
  };
}

// Never start a new context when returning to the page. Only wake a mixer
// that was already playing and hasn't been silenced in the meantime.
export function quietWhenHidden(ac, enabled) {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ac.suspend();
    else if (enabled()) ac.resume().catch(() => {});
  });
}
