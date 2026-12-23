// All sound is made here.
//
// Background: a small harp turning over four chords in six-eight, a low drone
// under it, a whistle that has a tune of its own, and a frame drum that comes in
// with the run and quickens with it. Over the sky the drum and the drone stop
// and the harp goes up among glass. Wind all day, a bird or two, crickets
// at night, when the harp also plays less. Each world beyond the green country
// adds a voice of its own and changes the air: waves and gulls at the shore,
// glass in the snow, everything muffled under the sea, drips and echoes in the
// hollow, a hand drum in the dunes, embers that crackle, voices of glass over the
// painted page. Game sounds: the stars, which climb
// a scale while they are picked up in a row, and the hare's jumps and landings.
//
// The two go through separate gains, `bg` and `fx`; see shared/sound-panel.js.

const BEAT = 0.27;   // one eighth note
// D, B minor, G, A: bass note, then the notes the harp picks from (semitones above D2)
const CHORDS = [[0, [12, 16, 19, 24, 28]], [-3, [9, 12, 16, 21, 24]], [-7, [5, 12, 17, 21, 24]], [-5, [7, 11, 16, 19, 23]]];
const PENTA = [0, 2, 4, 7, 9];
// The whistle's tune, a bar to a line: [step of the scale, eighths]
const TUNE = [
  [[5, 2], [4, 1], [3, 2], [2, 1]], [[4, 3], [2, 2], [4, 1]], [[4, 2], [5, 1], [4, 2], [3, 1]], [[1, 3], [3, 3]],
  [[2, 1], [3, 1], [5, 1], [7, 2], [6, 1]], [[5, 2], [4, 1], [2, 3]], [[4, 1], [5, 1], [6, 1], [5, 2], [4, 1]], [[3, 2], [1, 1], [3, 3]],
];
// air: how much of the high end comes through. wind, surf: how loud. birds and
// crickets: whether there are any
const HOME = { air: 18000, wind: .03, pitch: 520, surf: 0, wild: true };
const AIRS = {
  shore: { ...HOME, wind: .024, surf: .075, wild: false },
  snow: { ...HOME, wind: .05, pitch: 900, wild: false },
  amber: { ...HOME, wind: .036, pitch: 700 },
  deep: { air: 1500, wind: .034, pitch: 190, surf: 0, wild: false },
  hollow: { air: 7000, wind: .012, pitch: 260, surf: 0, wild: false },
  blossom: { ...HOME, wind: .02, pitch: 640 },
  dunes: { ...HOME, wind: .05, pitch: 380, wild: false },
  ember: { air: 9000, wind: .045, pitch: 130, surf: .05, wild: false },
  aloft: { ...HOME, wind: .06, pitch: 1100, wild: false },
  vellum: { air: 12000, wind: .01, pitch: 420, surf: 0, wild: false },
};
const D2 = 73.42;
const hz = (semi) => D2 * 2 ** (semi / 12);

export class Sound {
  constructor() {
    this.ctx = null; this.music = 0; this.level = 0; this.night = 0; this.running = false; this.dreaming = false; this.drive = 0; this.world = '';
  }

  start() {
    if ((!this.music && !this.level) || document.hidden) return;
    if (this.ctx) {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createDynamicsCompressor(); this.master.threshold.value = -14; this.master.ratio.value = 4;
    const out = c.createGain(); out.gain.value = 0.9; this.master.connect(out); out.connect(c.destination);
    this.fx = c.createGain(); this.fx.gain.value = this.level; this.fx.connect(this.master);
    this.bg = c.createGain(); this.bg.gain.value = this.music;
    this.air = c.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 18000; this.air.Q.value = .3; this.bg.connect(this.air); this.air.connect(this.master);
    // a wide room for the stars and the harp
    this.wet = c.createGain(); this.wet.gain.value = 0.32;
    this.wetBg = c.createGain(); this.wetBg.gain.value = 0.4;
    for (const [src, dst] of [[this.wet, this.fx], [this.wetBg, this.bg]]) for (const [t, fb] of [[0.19, 0.34], [0.31, 0.3], [0.47, 0.22]]) {
      const d = c.createDelay(1); d.delayTime.value = t;
      const g = c.createGain(); g.gain.value = fb;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      src.connect(d); d.connect(lp); lp.connect(g); g.connect(d); lp.connect(dst);
    }
    this.ambience();
    this.stepAt = c.currentTime + 0.2; this.stepNo = 0;
    this.timer = setInterval(() => this.schedule(), 90);
    document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else this.start(); });
  }

  setLevels(music, level) {
    this.music = music; this.level = level;
    if (!this.ctx) return;
    if (!music && !level) {
      this.bg.gain.value = this.fx.gain.value = 0;
      this.ctx.suspend();
      return;
    }
    this.bg.gain.setTargetAtTime(music, this.ctx.currentTime, 0.08);
    this.fx.gain.setTargetAtTime(level, this.ctx.currentTime, 0.08);
  }

  // 0 day .. 1 night
  setNight(n) {
    this.night = n;
    if (!this.ctx || !this.crickets) return;
    this.crickets.gain.setTargetAtTime((AIRS[this.world] || HOME).wild ? 0.035 * Math.max(0, n - 0.4) / 0.6 : 0, this.ctx.currentTime, 0.6);
  }

  // the world the runner is in; its air drifts in over a second or two
  setLand(name) {
    if (name === this.world && this.settled) return;
    this.world = name; this.settled = !!this.ctx;
    if (!this.ctx) return;
    const a = AIRS[name] || HOME, t = this.ctx.currentTime;
    this.air.frequency.setTargetAtTime(a.air, t, .7); this.wind.gain.setTargetAtTime(a.wind, t, 1); this.windTone.frequency.setTargetAtTime(a.pitch, t, 1); this.surf.gain.setTargetAtTime(a.surf, t, 1);
    this.setNight(this.night);
  }

  noiseBuffer() {
    if (this.nb) return this.nb;
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (this.nb = b);
  }

  ambience() {
    const c = this.ctx;
    // wind over the hill: filtered noise that swells and falls
    const n = c.createBufferSource(); n.buffer = this.noiseBuffer(); n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.5;
    const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.03, c.currentTime, 2);
    const l = c.createOscillator(), lg = c.createGain(), lf = c.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.014; lf.gain.value = 180;
    l.connect(lg); lg.connect(g.gain); l.connect(lf); lf.connect(bp.frequency);
    n.connect(bp); bp.connect(g); g.connect(this.bg); n.start(); l.start();
    this.wind = g; this.windTone = bp;
    // surf: the same noise, lower, in long slow breaths
    const sf = c.createBiquadFilter(), breath = c.createGain(), sl = c.createOscillator(), sd = c.createGain(); this.surf = c.createGain(); this.surf.gain.value = 0;
    sf.type = 'lowpass'; sf.frequency.value = 760; breath.gain.value = .5; sl.frequency.value = .13; sd.gain.value = .45;
    n.connect(sf); sf.connect(breath); sl.connect(sd); sd.connect(breath.gain); breath.connect(this.surf); this.surf.connect(this.bg); sl.start();
    // crickets: a high tone chopped twice
    this.crickets = c.createGain(); this.crickets.gain.value = 0; this.crickets.connect(this.bg);
    const o = c.createOscillator(); o.frequency.value = 4100;
    const chop = c.createGain(); chop.gain.value = 0.5;
    const fast = c.createOscillator(), fg = c.createGain(); fast.type = 'square'; fast.frequency.value = 29; fg.gain.value = 0.5;
    const slow = c.createOscillator(), sg = c.createGain(), gate = c.createGain(); slow.type = 'square'; slow.frequency.value = 1.1; sg.gain.value = 0.5; gate.gain.value = 0.5;
    fast.connect(fg); fg.connect(chop.gain); slow.connect(sg); sg.connect(gate.gain);
    o.connect(chop); chop.connect(gate); gate.connect(this.crickets);
    o.start(); fast.start(); slow.start();
    this.birdIn = setInterval(() => { if (!this.music || c.state !== 'running' || this.dreaming) return; if (this.world === 'shore') { if (Math.random() < .3) this.gull(); } else if (this.world === 'deep') { if (Math.random() < .55) this.bubbles(); } else if (this.world === 'hollow') { if (Math.random() < .6) this.drip(); } else if (this.world === 'ember') { if (Math.random() < .7) this.crackle(); } else if (this.night < 0.4 && this.world !== 'snow' && Math.random() < 0.3) this.bird(); }, 1700);
  }

  // a tone that slides, for whatever lives in a world
  slideTone(t, from, to, len, vol, type = 'sine') {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .2); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(this.bg); g.connect(this.wetBg); o.start(t); o.stop(t + len + .02);
  }
  gull() { const t = this.ctx.currentTime + .05, n = 2 + Math.floor(Math.random() * 3), f = 1150 + Math.random() * 300; for (let i = 0; i < n; i++) this.slideTone(t + i * .27, f * (1.25 - i * .03), f * .82, .22, .009, 'triangle'); }
  bubbles() { const t = this.ctx.currentTime + .05; for (let i = 0; i < 5; i++) this.slideTone(t + i * .09 + Math.random() * .04, 260 + i * 60, 620 + i * 110, .07, .03); }
  crackle() { const c = this.ctx, t = c.currentTime + .05; for (let i = 0; i < 6; i++) { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), at = t + Math.random() * .9; n.buffer = this.noiseBuffer(); f.type = 'bandpass'; f.frequency.value = 1400 + Math.random() * 2600; f.Q.value = 4; g.gain.setValueAtTime(.05 * Math.random() + .01, at); g.gain.exponentialRampToValueAtTime(.0001, at + .035); n.connect(f); f.connect(g); g.connect(this.bg); n.start(at, Math.random()); n.stop(at + .05); } }
  drip() { const t = this.ctx.currentTime + .05, f = 900 + Math.random() * 900; for (let i = 0; i < 3; i++) this.slideTone(t + i * .31, f * .7, f * 1.5, .06, .022 / (1 + i * 1.6)); }

  bird() {
    const c = this.ctx, t0 = c.currentTime + 0.05, f0 = 2300 + Math.random() * 1500, n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * (0.11 + Math.random() * 0.04), o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(f0 * (1 + 0.12 * (i % 2)), t); o.frequency.exponentialRampToValueAtTime(f0 * (1.25 - 0.3 * (i % 2)), t + 0.07);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g); g.connect(this.bg); g.connect(this.wetBg); o.start(t); o.stop(t + 0.1);
    }
  }

  // --------------------------------------------------------------- the tune
  schedule() {
    const c = this.ctx;
    if (!this.music || !c || c.state !== 'running') return;
    if (this.stepAt < c.currentTime - 0.5) this.stepAt = c.currentTime + 0.05;
    while (this.stepAt < c.currentTime + 0.25) { this.playStep(this.stepNo++, this.stepAt); this.stepAt += BEAT * (this.running && !this.dreaming ? 1 - .2 * this.drive : 1); }
  }

  playStep(no, t) {
    if (!this.music) return;
    const s = no % 6, bar = Math.floor(no / 6), [bass, notes] = CHORDS[bar % 4], quiet = this.night > 0.5;
    if (this.dreaming) {
      const up = [0, 2, 4, 3, 1, 4][s];
      this.pluck(hz(notes[up] + 12), t, .042, 2.6);
      if (s % 3 === 0) { this.glass(hz(notes[(bar + s) % 5] + 24), t, 2.4); this.pluck(hz(bass + 24), t, .04, 2.6); }
      return;
    }
    if (this.running) {
      const hit = [1, 0, .34, .66, 0, .42][s] * (.55 + .45 * this.drive);
      if (hit) this.drum(t, hit, s === 0 ? 74 : s === 3 ? 92 : 118);
    }
    if (s === 0) { this.pluck(hz(bass + 12), t, 0.07, 2.4); if (bar % 2 === 0) this.drone(hz(bass), t, BEAT * 12); }
    // the harp rocks up and down the chord; some notes are left out
    const shape = [0, 2, 1, 3, 2, 4][s], lilt = s === 1 || s === 4 ? 0.02 : 0;
    if (s !== 0 && Math.random() < (quiet ? 0.5 : this.running ? 0.92 : 0.75)) this.pluck(hz(notes[shape]), t + lilt, s === 3 ? 0.05 : 0.036, 1.5);
    // the voice of the world
    if (this.world === 'snow' && s % 3 === 0) this.glass(hz(notes[(bar + s) % 5] + 24), t, 1.9);
    else if (this.world === 'deep' && s === 0) { this.glass(hz(notes[bar % 5] + 12), t, 2.6); this.glass(hz(notes[(bar + 2) % 5]), t + BEAT * 3, 2.6); }
    else if (this.world === 'hollow' && (s === 1 || s === 4)) for (let i = 0; i < 3; i++) this.pluck(hz(notes[(bar + s) % 5] + 24), t + i * BEAT * 1.5, .022 / (1 + i), 1.1);
    else if (this.world === 'amber' && s === 3) this.pluck(hz(bass + 19), t, .045, 1.8);
    else if (this.world === 'shore' && s === 5) this.pluck(hz(notes[4 - bar % 2] + 12), t, .026, 1.8);
    else if (this.world === 'blossom' && (s === 2 || s === 5)) { const f = hz(notes[(bar + s) % 5] + 24); this.pluck(f, t, .024, .7); if (s === 5) this.pluck(f * 1.122, t + .07, .016, .5); }
    else if (this.world === 'dunes') { if (s === 1 || s === 4) this.drum(t, .4, 150); if (s === 3) [0, 1, 0].forEach((n, i) => this.pluck(hz(notes[2] + n), t + i * .085, .03, .8)); }
    else if (this.world === 'ember' && s % 3 === 0) { this.drum(t, .5, 52); if (s) this.pluck(hz(notes[bar % 3]), t, .05, .9); }
    else if (this.world === 'aloft' && s % 2 === 0) { this.pluck(hz(notes[s / 2 + bar % 3] + 24), t, .02, 2.2); if (!s) this.glass(hz(notes[bar % 5] + 24), t, 3); }
    else if (this.world === 'vellum' && s === 0) for (const n of [0, 2, 3]) this.glass(hz(notes[n]), t, BEAT * 6.5);
    // A trail of stars draws a second harp above the running figure.
    if (this.running && this.reply > 0) {
      if (s % 2) this.pluck(hz(notes[4 - shape] + 12), t + lilt, .031, 1.25);
      this.reply--;
    }
    // the tune: eight bars of it, then eight without
    if (s === 0 && bar % 16 >= 4 && bar % 16 < 12) {
      let at = t; const low = quiet ? 12 : 24, beat = BEAT * (this.running ? 1 - .2 * this.drive : 1);
      for (const [k, n] of TUNE[bar % 16 - 4]) { this.whistle(hz(low + pent(k)), at, beat * n * .92); at += beat * n; }
    }
  }

  // a frame drum: skin and a little stick
  drum(t, vol, f) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .05);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.13 * vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(g); g.connect(this.bg); o.start(t); o.stop(t + .24);
    const n = c.createBufferSource(), b = c.createBiquadFilter(), ng = c.createGain(); n.buffer = this.noiseBuffer(); b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = .8;
    ng.gain.setValueAtTime(.016 * vol, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .035); n.connect(b); b.connect(ng); ng.connect(this.bg); n.start(t, Math.random()); n.stop(t + .05);
  }

  // a wet finger on the rim of a glass
  glass(f, t, len) {
    const c = this.ctx;
    for (const d of [-3, 4]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; o.detune.value = d;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.013, t + len * .35); g.gain.linearRampToValueAtTime(.0001, t + len);
      o.connect(g); g.connect(this.bg); g.connect(this.wetBg); o.start(t); o.stop(t + len + .05);
    }
  }

  pluck(f, t, vol, len) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.setValueAtTime(0.4, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.bg); g.connect(this.wetBg);
    o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + 0.35);
  }

  drone(f, t, len) {
    const c = this.ctx;
    for (const [m, d] of [[1, -4], [1.5, 3], [2, 5]]) {
      const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = f * m; o.detune.value = d; lp.type = 'lowpass'; lp.frequency.value = 420 - 120 * this.night;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 1.2); g.gain.setValueAtTime(0.022, t + len - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + len + 1.2);
      o.connect(lp); lp.connect(g); g.connect(this.bg); o.start(t); o.stop(t + len + 1.3);
    }
  }

  whistle(f, t, len) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.05);
    v.frequency.value = 5.2; vg.gain.value = f * 0.006; v.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 0.04); g.gain.setValueAtTime(0.03, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.08);
    o.connect(g); g.connect(this.bg); g.connect(this.wetBg); o.start(t); v.start(t); o.stop(t + len + 0.1); v.stop(t + len + 0.1);
  }

  // ------------------------------------------------------------- game sounds
  ok() { return this.ctx && this.level > 0; }

  burst(t, type, freq, q, vol, len) {
    const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noiseBuffer();
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(f); f.connect(g); g.connect(this.fx); n.start(t, Math.random() * 1.5); n.stop(t + len + 0.05);
    return f;
  }

  // a harp string with a little glass in it
  chime(step, vol = 0.1, delay = 0, long = 1) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime + delay, f = hz(36 + pent(step));
    for (const [m, a, len] of [[1, 1, 0.95], [2, 0.42, 0.55], [3, 0.16, 0.32], [4, 0.1, 0.2]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len * long);
      o.connect(g); g.connect(this.fx); g.connect(this.wet); o.start(t); o.stop(t + len * long + 0.02);
    }
  }

  // the stars climb a run of thirteen steps and then start again from the bottom
  // each of them with a glint an octave up
  star(run) { this.reply = Math.min(12, 2 + run); this.chime(run % 13, 0.085); this.chime(run % 13 + 5, 0.022, 0.06, 0.6); }

  jump() {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.13);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + 0.2);
    this.burst(t, 'bandpass', 800, 0.7, 0.03, 0.14).frequency.exponentialRampToValueAtTime(2400, t + 0.12);
  }

  land(v = 8) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime, k = Math.min(1, v / 14), o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.1);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 + 0.12 * k, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + 0.18);
    this.burst(t, 'lowpass', 900, 0.5, 0.03 + 0.04 * k, 0.08);
  }

  slide() { if (this.ok()) this.burst(this.ctx.currentTime, 'bandpass', 2400, 0.8, 0.07, 0.34).frequency.exponentialRampToValueAtTime(700, this.ctx.currentTime + 0.3); }
  move() { if (this.ok()) this.burst(this.ctx.currentTime, 'bandpass', 1300, 1.2, 0.03, 0.1).frequency.exponentialRampToValueAtTime(2300, this.ctx.currentTime + 0.09); }

  bump() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.burst(t, 'bandpass', 300, 2.5, 0.2, 0.09); this.burst(t, 'bandpass', 1100, 3, 0.05, 0.04);
  }

  crash(kind) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime;
    if (kind === 'brook') {
      this.burst(t, 'lowpass', 2600, 0.6, 0.3, 0.5).frequency.exponentialRampToValueAtTime(420, t + 0.45);
      this.burst(t + 0.05, 'bandpass', 3400, 2, 0.06, 0.3);
    } else {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.2);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + 0.36);
      this.burst(t, 'bandpass', 420, 1.4, 0.24, 0.16);
    }
    [9, 7, 4, 2, 0, -3].forEach((s, i) => this.chime(s, 0.07, 0.35 + i * 0.2, 1.7));
  }

  saved() { if (!this.ok()) return; this.burst(this.ctx.currentTime, 'highpass', 3000, 0.5, 0.08, 0.3); [2, 4, 7].forEach((s, i) => this.chime(s + 5, 0.08, i * 0.06)); }
  gift() { [0, 2, 4, 7, 9, 12].forEach((s, i) => this.chime(s + 5, 0.075, i * 0.05, 1.3)); }
  // a leveret squeaks, twice, and the stars answer
  friend(n) {
    if (!this.ok()) return;
    const c = this.ctx, t0 = c.currentTime;
    for (const i of [0, 1]) {
      const t = t0 + i * .11, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle';
      o.frequency.setValueAtTime(900 + n * 120, t); o.frequency.exponentialRampToValueAtTime(1500 + n * 160 + i * 200, t + .06);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
      o.connect(g); g.connect(this.fx); g.connect(this.wet); o.start(t); o.stop(t + .1);
    }
    [0, 2, 5].forEach((s, i) => this.chime(s + 3 + n, .07, .2 + i * .07));
  }
  moon(n) { [0, 4, 7].slice(0, n).concat(n > 2 ? [9, 12, 14] : []).forEach((s, i) => this.chime(s + 2, .08, i * .11, 2.2)); }
  close() { if (!this.ok()) return; this.burst(this.ctx.currentTime, 'bandpass', 2600, 1.4, .09, .2).frequency.exponentialRampToValueAtTime(700, this.ctx.currentTime + .18); this.chime(11, .05, .05); }
  gate() { if (!this.ok()) return; const t = this.ctx.currentTime; this.burst(t, 'bandpass', 500, .8, .16, 1.1).frequency.exponentialRampToValueAtTime(5200, t + .9); for (let i = 0; i < 10; i++) this.chime(i + 2, .05, i * .055, 2); }
  // through an arch into the next world
  cross() { if (!this.ok()) return; const t = this.ctx.currentTime; this.burst(t, 'bandpass', 700, .7, .07, .9).frequency.exponentialRampToValueAtTime(3600, t + .8); [0, 2, 4, 7, 9, 11, 14].forEach((s, i) => this.chime(s, .042, i * .075, 2)); }
  begin() { this.reply = 0; [0, 2, 4, 7].forEach((s, i) => this.chime(s, 0.07, i * 0.07)); }
}

// the k-th note of the pentatonic scale, in semitones
function pent(k) { return PENTA[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5); }
