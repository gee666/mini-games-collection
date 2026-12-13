// The last train home. Draw the shadow players in the local coordinates
// of a carriage (100 to a court unit). Their feet are at y = 0.
const shapes = new Map();
function shape(c, d) {
  if (!shapes.has(d)) shapes.set(d, new Path2D(d));
  c.fill(shapes.get(d));
}
function oval(c, x, y, a, b, angle = 0) {
  c.beginPath(); c.ellipse(x, y, a, b, angle, 0, Math.PI * 2); c.fill();
}
function line(c, w, x, y, u, v, a = u, b = v) {
  c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.lineTo(a, b); c.stroke();
}
function hat(c, x, y, tilt) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  shape(c, 'M-12 -5 Q-10 -16 0 -12 L10 -14 13 -1 10 1 14 6 10 7 Q10 17 6 16 L2 15 1 25 -12 21 -8 10Z');
  oval(c, 1, -2, 23, 3); c.restore();
}
function trumpet(c, beat, lift) {
  c.save(); c.translate(-19, -33); c.rotate(-.07 * beat - lift * .16);
  shape(c, 'M-30 40 L-24 -25 Q-23 -47 -6 -48 L5 -45 19 39Z');
  c.translate(1, -55); c.rotate(-.12 - .12 * beat - lift * .41);
  hat(c, 0, -4, -.08);
  line(c, 9, -10, 19, 14, 43, 39, 10);
  line(c, 6, 4, 19, 31, 34, 53, 9);
  shape(c, 'M10 2 L57 2 Q82 2 91 -15 L91 25 Q78 7 58 7 L10 6Z');
  oval(c, 91, 5, 4, 21);
  for (let i = 0; i < 3; i++) line(c, 3, 40 + i * 6, -3, 40 + i * 6, 17);
  c.beginPath(); c.roundRect(29, 4, 42, 12, 6); c.lineWidth = 3; c.stroke();
  c.restore();
}
function bass(c, beat, lift, pluck) {
  c.save(); c.translate(-27, 0); c.rotate(.08 * beat - lift * .15);
  shape(c, 'M-25 0 L-15 -70 Q-14 -91 4 -88 Q20 -88 20 -62 L31 0Z');
  hat(c, 4, -101, .25 + .15 * beat);
  line(c, 7, 12, -78, 40, -67, 68, -98 + beat * 8);
  c.translate(47, -6); c.rotate(.15 + beat * .08);
  shape(c, 'M0 1 C-36 1 -32 -28 -20 -36 Q-11 -45 -19 -56 Q-25 -75 -4 -80 L-3 -122 4 -122 5 -80 Q27 -74 19 -56 Q11 -43 21 -36 C36 -22 30 3 0 1');
  line(c, 3, 0, -5, 0, 17);
  oval(c, 0, -124, 6, 8); line(c, 3, -7, -117, 7, -119);
  line(c, 8, -62, -61, -40, -26, -2, -46 - 6 * pluck);
  c.strokeStyle = '#faba7566'; line(c, 2, 0, -111, 0, -17);
  c.restore();
}
function keys(c, beat, lift, pluck) {
  c.save(); c.translate(-38, -17 + beat * 3); c.rotate(.13 + beat * .11 - lift * .24);
  shape(c, 'M-27 28 Q-21 -49 -7 -52 Q11 -59 15 -28 L23 28Z');
  oval(c, 2, -64, 14, 17); oval(c, -6, -76, 19, 11); oval(c, -20, -82, 11, 11);
  line(c, 8, 2, -41, 18, -15, 53, -21 - 7 * pluck);
  c.restore();
  shape(c, 'M-6 -42 H34 V-68 H90 V1 H5 V-32 H-6Z M25 -73 L98 -101 100 -97 28 -68Z');
  line(c, 3, 78, -92, 70, -64);
}
function crowd(c, beat, lift) {
  for (let i = 0; i < 4; i++) {
    c.save(); c.translate(-63 + i * 42, (i % 2) * 15); c.rotate((i % 2 ? -1 : 1) * (.05 + beat * .06));
    shape(c, 'M-22 1 Q-24 -59 -10 -61 L-6 -72 6 -74 8 -62 Q26 -56 20 1Z');
    if (i === 2) hat(c, 0, -78, -.12);
    else { oval(c, 0, -75, 13, 17); oval(c, -5, -86, 15, 10); }
    if (i === 0 || i === 3) {
      const y = -74 - 47 * lift;
      line(c, 7, 9, -49, 30, -46 - 34 * lift, 24 + beat * 7, y);
      oval(c, 24 + beat * 7, y, 5, 9, -.4);
    }
    c.restore();
  }
}
function dancers(c, beat, lift) {
  c.save(); c.translate(-34, 0); c.rotate(-.09 + beat * .11);
  shape(c, 'M-26 1 L-15 -69 Q-8 -83 12 -76 L21 0Z');
  hat(c, 4, -91, .13); c.restore();
  const sway = beat * 10;
  line(c, 8, -30, -62, -7, -84 - 19 * lift, 21 + sway, -111 - lift * 15);
  c.save(); c.translate(37 + sway, 0); c.rotate(.13 + .14 * beat);
  shape(c, 'M-50 1 Q-6 -23 -13 -54 Q-24 -70 -4 -71 L-3 -85 5 -85 5 -71 Q20 -67 11 -51 Q4 -30 48 1Z');
  oval(c, 1, -83, 12, 15); oval(c, 12, -93, 10, 10);
  line(c, 5, 6, -65, 32, -49, 56, -68 - 17 * lift);
  c.restore(); line(c, 6, 43 + sway, -62, 54 + sway, -105, 21 + sway, -111 - lift * 15);
}
function reader(c, beat, lift) {
  // Above the broadsheet he looks up for a made shot.
  c.save(); c.translate(-28, 0);
  shape(c, 'M-40 0 L-30 -50 Q-29 -73 0 -76 L15 -75 33 -1Z');
  hat(c, 0, -85 - lift * 7, .28 + .04 * beat - .5 * lift);
  c.translate(2, -14); c.rotate(.09 * beat + lift * .49);
  shape(c, 'M-5 -4 L-22 -53 26 -65 83 -80 56 -16 22 -4Z');
  c.strokeStyle = '#ffca8b88'; line(c, 2, 25, -65, 22, -4);
  for (let i = 0; i < 4; i++) line(c, 2, 32, -55 + i * 5, 68 - i * 2, -64 + i * 5);
  c.restore();
}
function cat(c, beat, lift) {
  c.save(); c.translate(-14, -3);
  c.lineWidth = 8; c.beginPath(); c.moveTo(-5, -5);
  c.bezierCurveTo(-72, 9, -81, -26, -55 + beat * 6, -32 - 19 * lift); c.stroke();
  shape(c, 'M-25 3 Q-35 -33 -10 -38 Q3 -41 11 -61 L31 -57 Q26 -45 22 -28 L29 2Z');
  c.translate(20, -59); c.rotate(beat * .12 - .39 * lift);
  shape(c, 'M-16 1 L-16 -24 -3 -13 8 -15 17 -25 17 -7 22 -3 Q16 13 0 13Z');
  c.fillStyle = '#ffe5a0'; oval(c, 10, -5, 2, 2);
  c.restore();
}
function driver(c, beat) {
  shape(c, 'M-14 0 Q-25 -64 -3 -65 Q18 -69 21 0Z M24 0 L51 -37 H86 V0Z');
  hat(c, 3, -80, .14 + beat * .05); line(c, 9, 4, -51, 24, -27, 55, -41);
}
function glow(c, x, y, r, color) {
  const haze = c.createRadialGradient(x, y, 0, x, y, r);
  haze.addColorStop(0, color); haze.addColorStop(1, 'rgba(255,159,67,0)');
  c.fillStyle = haze; c.fillRect(x - r, y - r, r * 2, r * 2);
}
const cast = [[crowd, dancers, driver], [keys, bass, trumpet], [reader, cat, driver]];
function carriage(c, i, t, city, ink, shell, edge, lamp, center) {
  const cab = i !== 1;
  c.fillStyle = ink; c.fillRect(-325, -29, 620, 16);
  for (const x of [-235, 217]) {
    c.fillRect(x - 55, -16, 110, 10);
    oval(c, x - 31, -11, 11, 11); oval(c, x + 31, -11, 11, 11);
  }
  // The two end cars have a raked cab and a fan of brass pinstripes.
  c.fillStyle = shell;
  if (cab) shape(c, 'M-330 -22 V-193 Q-330 -214 -300 -214 H214 Q257 -214 278 -172 L326 -71 Q345 -22 293 -22Z');
  else { c.beginPath(); c.roundRect(-330, -214, 660, 192, 18); c.fill(); }
  c.fillStyle = ink; c.fillRect(-291, -220, 84, 7); c.fillRect(-150, -222, 143, 9);
  c.strokeStyle = edge; line(c, 3, -308, -211, cab ? 222 : 309, -211);
  for (let j = 0; j < 3; j++) {
    const y = -34 - j * 6;
    line(c, j === 2 ? 4 : 2, -322, y, 230, y, cab ? 319 : 321, cab ? y - 27 : y);
  }
  const answer = Math.max(0, t - city.basket - (i - 1) * .12 * city.side * city.direction);
  const cheer = Math.min(1, answer * 6) * Math.exp(-answer * 1.45) * 1.5;
  const accent = Math.exp(-7 * (t - city.hop));
  for (let j = 0; j < 3; j++) {
    const driverBay = cab && j === 2, x = driverBay ? 185 : (j - 1) * 210;
    c.save(); c.translate(x, -57);
    const swing = Math.sin(city.beat * Math.PI - j * .49 + i);
    const w = driverBay ? 127 : 184;
    c.beginPath(); c.roundRect(-w / 2, -139, w, 139, 10);
    c.lineWidth = 4; c.strokeStyle = ink; c.stroke(); c.clip();
    c.fillStyle = lamp; c.fillRect(-100, -140, 200, 140);
    c.fillStyle = `rgba(255,247,190,${.4 * cheer + .09 * accent})`; c.fillRect(-100, -140, 200, 140);
    c.fillStyle = '#ab545046'; c.fillRect(-100, -135, 200, 12);
    c.fillStyle = c.strokeStyle = ink;
    cast[i][j](c, swing, cheer + .27 * accent, Math.sin(city.beat * 2 * Math.PI));
    // Raking light on glass, slipping across each bay at the same speed.
    const glint = ((center * .37 + x + i * 83) % 415 + 415) % 415 - 212;
    c.translate(glint, 0); c.fillStyle = '#fff2c820';
    shape(c, 'M-62 0 L-5 -140 H25 L-32 0Z M-24 0 L33 -140 H39 L-18 0Z');
    c.restore();
  }
  if (!cab) return;
  c.fillStyle = ink; oval(c, 316, -83, 12, 14);
  glow(c, 320, -83, 65, i ? '#ff473dad' : '#ffdc86c9');
  c.fillStyle = i ? '#ff7259' : '#fff5c2'; oval(c, 321, -83, 6, 9);
  if (!i) {
    const beam = c.createLinearGradient(320, 0, 670, 0);
    beam.addColorStop(0, '#fff5bf80'); beam.addColorStop(1, '#ffd37900');
    c.fillStyle = beam; shape(c, 'M320 -91 L670 -148 V3 L320 -74Z');
  }
}

// Brake through the station, then pull away.
function position(half, age) {
  const u = (age - 4) / 4;
  return 410 * u + (half + 650) * u ** 3;
}

export function reflectedLight(c, v, city, t) {
  const age = t - city.departure;
  if (age >= 8) return;
  const center = position(50 * (v.right - v.left), age);
  c.save(); c.translate(v.VW / 2, v.gy); c.scale(city.direction * .01, .01);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = .22;
  for (let i = -1; i <= 1; i++) {
    const x = center + 679 * i;
    for (let j = -1; j <= 1; j++) {
      c.save(); c.translate(x + j * 210, 4); c.scale(1, .24);
      glow(c, 0, 0, 142, '#ffb25e'); c.restore();
    }
  }
  c.restore();
}

export function express(c, v, city, t, ink, shell, edge, daylight) {
  const age = t - city.departure, half = 50 * (v.right - v.left);
  c.save(); c.translate(v.VW / 2, v.gy - .73); c.scale(.01 * city.direction, .01);
  // Lattice girders against the light in the street below.
  c.fillStyle = c.strokeStyle = shell;
  for (let x = -Math.ceil(half / 400) * 400; x < half; x += 400) {
    c.save(); c.translate(x, 0);
    shape(c, 'M0 12 H400 V19 Q268 19 214 63 V75 H186 V63 Q132 19 0 19Z');
    for (let k = 10; k < 400; k += 40) line(c, 3, k - 10, 0, k + 10, 13, k + 30, 0);
    c.restore();
  }
  c.fillRect(-half, -2, 2 * half, 5);
  c.fillStyle = edge; c.fillRect(-half, -3, 2 * half, 1.8);
  if (age >= 0 && age < 8) {
    const center = position(half, age);
    const lamp = c.createLinearGradient(0, -139, 0, 0);
    lamp.addColorStop(0, '#c57252'); lamp.addColorStop(.45, daylight); lamp.addColorStop(1, '#ffb569');
    c.fillStyle = ink; c.fillRect(center - 700, -153, 1400, 110);
    for (let i = 0; i < 3; i++) {
      const x = center + (1 - i) * 679;
      if (x < -half - 680 || x > half + 340) continue;
      c.save(); c.translate(x, Math.sin(age * 14 + i) * .85);
      if (i === 2) c.scale(-1, 1);
      carriage(c, i, t, city, ink, shell, edge, lamp, center); c.restore();
    }
  }
  c.restore();
}
