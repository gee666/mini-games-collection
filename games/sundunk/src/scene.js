// Everything in front of the sky, drawn every frame on a 2D canvas: the pier,
// the two poles and their hoops, the string of bulbs, the pigeons, the ball.
// The context is scaled so that one unit here is one game unit (see game.js).
//
// Nothing has a fixed colour. palette(day) gives the light for the moment and
// every shape is mixed from it, so the pier goes from afternoon to night with
// the sky behind it.

import { R, WALL, BOARD, RIM, NC, NR } from './game.js?v=ec11d64a';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, m) => [(a[0] * m[0]) / 255, (a[1] * m[1]) / 255, (a[2] * m[2]) / 255];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const WHITE = [255, 255, 255], BLACK = [0, 0, 0];

// night, dusk, sunset, golden hour, afternoon: the same steps as in sky.js
function key(n, k0, k1, k2, k3, d) {
  let c = mix(n, k0, ss(-1, 0, d));
  c = mix(c, k1, ss(0, 0.3, d));
  c = mix(c, k2, ss(0.3, 0.6, d));
  return mix(c, k3, ss(0.6, 1, d));
}

export function palette(d) {
  const low = 1 - ss(0, 0.7, d), bulb = ss(0.6, 0.05, d);
  return {
    d, low, bulb,
    night: ss(0.1, -0.9, d),
    glow: ss(-0.75, 0.12, d),
    rim: ss(-0.1, 0.5, d) * (0.4 + 0.5 * low) + 0.18 * bulb,
    sun: key([150, 140, 220], [255, 87, 77], [255, 138, 61], [255, 204, 122], [255, 242, 204], d),
    sil: key([10, 11, 28], [22, 15, 42], [36, 21, 50], [50, 34, 54], [34, 46, 64], d),
    roof: key([26, 26, 56], [60, 38, 80], [114, 62, 94], [140, 98, 100], [96, 108, 124], d),
    amb: key([128, 132, 196], [180, 144, 192], [255, 188, 160], [255, 228, 196], [255, 250, 240], d),
  };
}

const BULBS = [[255, 210, 122], [255, 150, 110], [255, 236, 190], [255, 122, 140], [150, 226, 208]];

export function wirePoint(v, u, t) {
  const k = 4 * u * (1 - u);
  return { x: WALL + u * (v.VW - 2 * WALL), y: v.wireY + v.sag * k + Math.sin(t * 0.7 + u * 5) * 0.03 * k };
}

export function drawScene(c, v, g, fx, P, t) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  farLanterns(c, fx, P);
  pier(c, v, P, t);
  wire(c, v, fx, P, t);
  for (const h of g.hoops) hoopBack(c, g, h, P);
  if (g.lantern) lantern(c, g.lantern, P);
  // the ball goes round behind the poles, so it is only seen between them
  c.save(); c.beginPath(); c.rect(0, -2, v.VW, v.VH + 4); c.clip();
  ball(c, v, g, fx, P, t);
  c.restore();
  poles(c, v, P);
  for (const h of g.hoops) hoopFront(c, g, h, P);
  particles(c, fx);
  pops(c, v, fx);
}

// The pier is a strip of sun-bleached boards with a painted centre circle.
// Sea pinks and reeds grow between the stones at either end.
function pier(c, v, P, t) {
  const {left:L,right:H,gy:y,VW} = v;
  const timber = mix([160,94,68],P.sil,.16+.65*P.night);
  c.fillStyle=css(P.sil); c.fillRect(L,y,H-L,v.VH-y);
  for (let i=Math.floor(L/1.35); i*1.35<H; i++) {
    const x=i*1.35, grain=Math.sin(i*177);
    c.fillStyle=css(mix(timber,P.sun,.35+grain*.055)); c.fillRect(x,y,1.33,.48);
    c.fillStyle=css(mix(timber,P.sil,.35+grain*.13)); c.fillRect(x,y+.5,1.33,.28);
    c.fillStyle=css(P.sil,.58);
    c.fillRect(x+.08,y+.61,.06,.06); c.fillRect(x+1.19,y+.61,.06,.06);
    c.fillStyle=css(P.sun,.16);
    c.fillRect(x+.14,y+.12,.6+.25*grain,.021); c.fillRect(x+.48,y+.32,.76,.026);
    c.fillStyle=css(mix(P.sil,P.roof,.4)); c.fillRect(x+.08,y+.88,.23,v.VH-y);
    c.strokeStyle=css(P.roof,.42); c.lineWidth=.065;
    c.beginPath(); c.moveTo(x+.26,y+1.4); c.lineTo(x+.93,y+.85); c.stroke();
  }
  c.strokeStyle=css(P.amb,.74); c.lineWidth=.04;
  c.beginPath(); c.ellipse(VW/2,y+.24,1.48,.18,0,0,TAU); c.stroke();
  c.beginPath(); c.moveTo(VW/2,y); c.lineTo(VW/2,y+.48); c.stroke();
  c.fillStyle=css(P.sun,.67); c.fillRect(L,y,H-L,.052);
  for (const dir of [1,-1]) {
    c.save(); c.translate(dir===1?L:H,y+.04); c.scale(dir,1);
    const width=-L+.94;
    for(let i=0;i<14+width*8;i++) {
      const x=width*((i*.618)%1), a=1-x/width;
      const z=(.24+.71*a)*(1+.57*Math.sin(i*134));
      c.save(); c.translate(x,0); c.rotate(.46*Math.sin(i*7)+.085*Math.sin(t+i));
      c.fillStyle=css(mix([33,93,86],P.sil,P.night*.7+.16*(i%3)));
      c.beginPath(); c.moveTo(-.1,0); c.quadraticCurveTo(-.12,-z*.68,0,-z);
      c.quadraticCurveTo(.18,-z*.4,.07,0); c.fill();
      c.fillStyle=css(P.sun,.32); c.fillRect(-.01,-z*.8,.017,z*.74);
      if(i%4===0) {
        c.fillStyle=css(mix(i%8?[250,147,102]:[255,223,139],P.sil,P.night*.4));
        for(let j=0;j<5;j++) {
          c.beginPath(); c.arc(.066*Math.cos(j*1.257),-z+.066*Math.sin(j*1.257),.059,0,TAU); c.fill();
        }
        c.fillStyle=css(P.sil); c.beginPath(); c.arc(0,-z,.037,0,TAU); c.fill();
      }
      c.restore();
    }
    c.restore();
  }
}

function poles(c, v, P) {
  for (const s of [-1,1]) {
    c.save(); c.translate(s<0?0:v.VW,v.gy); c.scale(-s,1);
    const y=v.wireY-v.gy-.35;
    c.fillStyle=css(mix(P.sil,P.roof,.35)); c.fillRect(0,y,WALL,-y);
    c.fillStyle=css(P.sun,.43); c.fillRect(WALL-.044,y,.044,-y);
    c.fillStyle=css(P.sil); c.fillRect(-.075,y,.4,.12);
    c.fillRect(-.07,-.6,.4,.6);
    c.fillStyle=css(mix(P.sun,P.amb,.32)); c.beginPath(); c.arc(.125,y-.13,.145,0,TAU); c.fill();
    for(const knot of [y+.25,-.9]) {
      c.strokeStyle=css(mix(P.amb,P.roof,.42)); c.lineWidth=.052;
      for(let j=0;j<4;j++) {
        c.beginPath(); c.moveTo(-.026,knot+j*.065); c.lineTo(.27,knot+j*.065+.04); c.stroke();
      }
    }
    c.restore();
  }
}

// ---------------------------------------------------- the bulbs and the birds
function wire(c, v, fx, P, t) {
  c.strokeStyle = css(mix(P.sil, BLACK, 0.2), 0.9); c.lineWidth = 0.035;
  c.beginPath();
  for (let i = 0; i <= 24; i++) { const p = wirePoint(v, i / 24, t); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }
  c.stroke();
  const n = Math.round((v.VW - 2 * WALL) / 0.85), age = t - fx.wave.t;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = wirePoint(v, u, t), col = BULBS[i % BULBS.length];
    const uu = fx.wave.side < 0 ? u : 1 - u;
    const pulse = age < 1.6 ? Math.exp(-((uu - age * 1.3) ** 2) * 30) : 0;
    const on = clamp(P.bulb * (0.86 + 0.14 * Math.sin(t * 3 + i * 2.4)) + pulse, 0, 1.3);
    const y = p.y + 0.16;
    if (i%2===0) {
      c.save(); c.translate(p.x,p.y);
      c.rotate(Math.atan((1-2*u)*4*v.sag/v.VW));
      const sway=.09*Math.sin(t*1.85+i*.4);
      c.fillStyle=css(mix([[211,80,67],[255,191,88],[49,123,125]][(i/2)%3],P.sil,P.night*.53));
      c.beginPath(); c.moveTo(-.29,0); c.lineTo(.29,0); c.lineTo(sway,.6); c.fill();
      c.fillStyle=css(P.amb,.86); c.beginPath(); c.arc(.4*sway,.19,.069,0,TAU); c.fill();
      c.restore();
      if (on<.02) continue;
    }
    c.fillStyle = css(mix(P.sil, BLACK, 0.2)); c.fillRect(p.x - 0.035, p.y, 0.07, 0.09);
    if (on > 0.02) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = css(col, 0.1 * on); c.beginPath(); c.arc(p.x, y, 0.48, 0, TAU); c.fill();
      c.fillStyle = css(col, 0.22 * on); c.beginPath(); c.arc(p.x, y, 0.24, 0, TAU); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
    c.fillStyle = css(mix(mix(col, P.sil, 0.55), mix(col, WHITE, 0.45), clamp(on, 0, 1)));
    c.beginPath(); c.ellipse(p.x, y, 0.085, 0.105, 0, 0, TAU); c.fill();
  }
  for (const b of fx.birds) bird(c, b, P);
}

function bird(c, b, P) {
  if (b.mode === 'gone') return;
  c.save(); c.translate(b.x, b.y); c.scale(b.dir, 1);
  c.fillStyle = css(mix(P.sil, BLACK, 0.15));
  const fly = b.mode !== 'sit';
  if (fly) c.rotate(-0.25);
  c.beginPath(); c.ellipse(0, -0.14, 0.2, 0.125, -0.25, 0, TAU); c.fill();
  c.beginPath(); c.arc(0.17, -0.28, 0.078, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(0.23, -0.31); c.lineTo(0.33, -0.27); c.lineTo(0.23, -0.24);
  c.moveTo(-0.14, -0.16); c.lineTo(-0.4, -0.05); c.lineTo(-0.16, -0.04); c.fill();
  if (fly) {
    const w = Math.sin(b.flap) * 0.42;
    c.beginPath(); c.moveTo(-0.12, -0.16); c.lineTo(0.12, -0.2); c.lineTo(-0.04, -0.2 - w); c.fill();
  } else {
    c.strokeStyle = css(P.sun, 0.5 * P.rim); c.lineWidth = 0.03;
    c.beginPath(); c.arc(0.17, -0.28, 0.078, -2.2, -0.6); c.stroke();
  }
  c.restore();
}

// --------------------------------------------------------------- the hoops
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function rimHalf(c, g, h, P, front) {
  if(h.fold>=.99) return;
  const a = g.hinge(h), t = g.tip(h), ang = Math.atan2(t.y - a.y, t.x - a.x);
  const flip = Math.cos(ang) < 0, ry = 0.17 * (1 - 0.45 * h.fold);
  // the half nearer to us is the lower one on screen
  const from = front !== flip ? 0 : Math.PI;
  const live = 1 - h.fold, base = mul([255, 86, 50], P.amb);
  const col = mix(mix(base, P.sil, 0.45), base, live);
  if (front && live > 0.5) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = css([255, 110, 60], 0.2 * live); c.lineWidth = 0.34;
    c.beginPath(); c.ellipse((a.x + t.x) / 2, (a.y + t.y) / 2, RIM / 2, ry, ang, 0, TAU); c.stroke();
    c.globalCompositeOperation = 'source-over';
  }
  c.strokeStyle = css(front ? col : mix(col, BLACK, 0.35)); c.lineWidth = 0.13;
  c.beginPath(); c.ellipse((a.x + t.x) / 2, (a.y + t.y) / 2, RIM / 2, ry, ang, from, from + Math.PI); c.stroke();
  if (front) {
    c.strokeStyle = css(mix(col, WHITE, 0.5), 0.7); c.lineWidth = 0.035;
    c.beginPath(); c.ellipse((a.x + t.x) / 2, (a.y + t.y) / 2 - 0.03, RIM / 2 - 0.03, ry, ang, from + 0.5, from + Math.PI - 0.5); c.stroke();
  }
}

function net(c, h, P, alpha) {
  if(alpha<=0) return;
  const n = h.net, at = (i, j) => n[j * NC + i];
  c.strokeStyle = css(mul([252, 247, 236], P.amb), alpha); c.lineWidth = 0.042;
  c.beginPath();
  for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NC - 1; i++) {
    const a = at(i, j), b = at(i + 1, j + 1), d = at(i + 1, j), e = at(i, j + 1);
    c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.moveTo(d.x, d.y); c.lineTo(e.x, e.y);
  }
  for (const i of [0, NC - 1]) { c.moveTo(at(i, 0).x, at(i, 0).y); for (let j = 1; j < NR; j++) c.lineTo(at(i, j).x, at(i, j).y); }
  c.moveTo(at(0, NR - 1).x, at(0, NR - 1).y); for (let i = 1; i < NC; i++) c.lineTo(at(i, NR - 1).x, at(i, NR - 1).y);
  if (alpha > .5) {
    c.strokeStyle = css(P.sil,.54*alpha); c.lineWidth=.085; c.stroke();
    c.strokeStyle = css([255,249,227],alpha); c.lineWidth=.041;
  }
  c.stroke();
}

function hoopBack(c, g, h, P) {
  if(h.fold>=.99) return;
  const s = h.side, VW = g.VW, a = g.hinge(h);
  const bx = s < 0 ? WALL : VW - WALL - BOARD, face = s < 0 ? bx + BOARD : bx;
  // the board, edge on
  const cream = mul([246, 236, 216], P.amb);
  c.fillStyle = css(mix(cream, P.sil, 0.25)); rr(c, bx, h.y - 1.9, BOARD, 2.2, 0.07); c.fill();
  c.fillStyle = css(cream); c.fillRect(s < 0 ? face - 0.09 : face, h.y - 1.84, 0.09, 2.08);
  c.fillStyle = css(mul([240, 80, 60], P.amb)); c.fillRect(s < 0 ? face - 0.09 : face, h.y - 0.85, 0.09, 0.8);
  c.fillStyle = css(P.sun, 0.55 * P.rim); c.fillRect(face - 0.02, h.y - 1.84, 0.04, 2.08);
  // the arm that carries the rim
  c.strokeStyle = css(mix(mul([200, 70, 44], P.amb), P.sil, 0.3)); c.lineWidth = 0.11;
  c.beginPath(); c.moveTo(face, h.y + 0.1); c.lineTo(a.x, a.y + 0.03); c.stroke();
  rimHalf(c, g, h, P, false);
  net(c, h, P, 0.42 * (1-h.fold));
}

function hoopFront(c, g, h, P) {
  // the collar that rides on the pole
  const s = h.side;
  c.fillStyle = css(mix(P.sil, P.roof, 0.4)); rr(c, s < 0 ? -0.06 : g.VW - WALL - 0.06, h.y - 0.6, WALL + 0.12, 0.95, 0.06); c.fill();
  if(h.fold >= .99) {
    const x=s<0?.16:g.VW-.16;
    c.fillStyle=css(P.sun); c.beginPath(); c.arc(x,h.y-.13,.105,0,TAU); c.fill();
    return;
  }
  if(h.fold < .95) {
    c.save(); c.translate(.022,.024);
    const knots=h.net;
    c.beginPath();
    for(const j of [0,NC-1]) for(let i=0;i<NR;i++) {
      const n=knots[i*NC+j]; if(!i)c.moveTo(n.x,n.y); else c.lineTo(n.x,n.y);
    }
    c.strokeStyle=css(P.sil,.72*(1-h.fold)); c.lineWidth=.081; c.stroke(); c.restore();
  }
  net(c, h, P, .92*(1-h.fold));
  rimHalf(c, g, h, P, true);
}

// ------------------------------------------------------------- the lanterns
function lantern(c, l, P) {
  const k = l.gone ? 0.5 : 1;
  c.save(); c.translate(l.x, l.y); c.rotate(Math.sin(l.ph * 0.9 + 1) * 0.09);
  c.globalCompositeOperation = 'lighter';
  const f = (0.8 + 0.2 * Math.sin(l.ph * 9)) * (0.55 + 0.45 * P.low) * k;
  c.fillStyle = css([255, 160, 80], 0.07 * f); c.beginPath(); c.arc(0, 0, 1.5, 0, TAU); c.fill();
  c.fillStyle = css([255, 170, 90], 0.12 * f); c.beginPath(); c.arc(0, 0, 0.95, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over';
  const gr = c.createRadialGradient(0, 0.2, 0.04, 0, 0, 0.62);
  gr.addColorStop(0, '#fff6cf'); gr.addColorStop(0.45, '#ffc166'); gr.addColorStop(1, '#ee6a3c');
  c.fillStyle = gr; c.globalAlpha = k;
  c.beginPath(); c.moveTo(-0.36, -0.3); c.quadraticCurveTo(-0.34, -0.6, 0, -0.6); c.quadraticCurveTo(0.34, -0.6, 0.36, -0.3);
  c.lineTo(0.25, 0.42); c.lineTo(-0.25, 0.42); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(150,50,30,.35)'; c.lineWidth = 0.025;
  c.beginPath(); c.moveTo(-0.13, -0.57); c.lineTo(-0.09, 0.42); c.moveTo(0.13, -0.57); c.lineTo(0.09, 0.42); c.stroke();
  c.fillStyle = 'rgba(70,24,24,.9)'; c.fillRect(-0.26, 0.4, 0.52, 0.06);
  c.globalAlpha = 1; c.restore();
}

function farLanterns(c, fx, P) {
  if (!fx.far.length) return;
  c.globalCompositeOperation = 'lighter';
  for (const l of fx.far) {
    const a = l.a * P.night;
    if (a <= 0.01) continue;
    const x = l.x + Math.sin(l.ph) * 0.25;
    c.fillStyle = css([255, 150, 80], 0.12 * a); c.beginPath(); c.arc(x, l.y, l.r * 3.2, 0, TAU); c.fill();
    c.fillStyle = css([255, 200, 120], 0.85 * a); c.beginPath(); c.ellipse(x, l.y, l.r * 0.8, l.r, 0, 0, TAU); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}

// ------------------------------------------------------------------ the ball
function ball(c, v, g, fx, P, t) {
  const b = g.ball, hgt = v.gy - R - b.y;
  // its shadow on the pier
  const k = clamp(1 - hgt / 9, 0.2, 1);
  c.fillStyle = `rgba(0,0,0,${0.36 * k})`;
  c.beginPath(); c.ellipse(b.x, v.gy + 0.2, R * k + 0.12, 0.1 * k + 0.02, 0, 0, TAU); c.fill();

  // the path it came by
  const n = fx.trail.length, hot = fx.hot;
  if (n) {
    c.globalCompositeOperation = 'lighter';
    const tc = mix(mix(P.sun, WHITE, 0.4), [255, 130, 40], hot);
    for (let i = 0; i < n; i++) {
      const q = (i + 1) / (n + 1), p = fx.trail[i];
      c.fillStyle = css(tc, (0.1 + 0.16 * hot) * q * q);
      c.beginPath(); c.arc(p.x, p.y, R * (0.35 + 0.6 * q), 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (g.state === 'ready') {
    // nothing has happened yet: a ring breathes around the ball
    const q = (t * 0.8) % 1;
    c.strokeStyle = css(WHITE, 0.7 * (1 - q)); c.lineWidth = 0.06;
    c.beginPath(); c.arc(b.x, b.y, R + 0.15 + q * 0.9, 0, TAU); c.stroke();
  }
  if (hot > 0.02) {
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = css([255, 120, 40], 0.13 * hot); c.beginPath(); c.arc(b.x, b.y, R * 2.1, 0, TAU); c.fill();
    c.fillStyle = css([255, 160, 60], 0.2 * hot); c.beginPath(); c.arc(b.x, b.y, R * 1.45, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-over';
  }

  const sq = b.squash;
  // A small moving chevron marks the receiving basket.
  const goal=g.hoops[g.target];
  if(goal.open && goal.fold<.05 && g.state!=='title') {
    const cx=(g.hinge(goal).x+g.tip(goal).x)/2;
    if(Math.abs(b.x-cx)>1.55) {
      c.save(); c.translate(cx,goal.y-.93+.1*Math.sin(t*5));
      c.beginPath(); c.moveTo(-.25,-.17); c.lineTo(0,.025); c.lineTo(.25,-.17);
      c.lineWidth=.17; c.strokeStyle=css(P.sil,.8); c.stroke();
      c.lineWidth=.085; c.strokeStyle='#ffdf85'; c.stroke(); c.restore();
    }
  }
  c.save(); c.translate(b.x, b.y + sq * R); c.scale(1 + sq * 0.7, 1 - sq);
  // light comes from the sun
  let lx = fx.sun.x - b.x, ly = fx.sun.y - b.y; const ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
  if (P.d < 0) { lx = 0; ly = -1; }
  const gr = c.createRadialGradient(lx * R * 0.4, ly * R * 0.4, R * 0.05, 0, 0, R);
  gr.addColorStop(0, css(mul([255, 186, 110], P.amb))); gr.addColorStop(0.55, css(mul([236, 118, 44], P.amb))); gr.addColorStop(1, css(mul([160, 62, 26], mix(P.amb, P.sil, 0.35))));
  c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  c.lineWidth=.048; c.strokeStyle='#ffefba'; c.stroke();
  c.save(); c.clip(); c.rotate(b.rot);
  c.strokeStyle = css(mul([52, 22, 16], P.amb), 0.9); c.lineWidth = 0.05;
  c.beginPath(); c.moveTo(-R, 0); c.lineTo(R, 0); c.moveTo(0, -R); c.lineTo(0, R);
  c.moveTo(R * 0.72, -R * 0.72); c.arc(R * 1.28, 0, R * 0.92, Math.PI * 1.29, Math.PI * 0.71, true);
  c.moveTo(-R * 0.72, R * 0.72); c.arc(-R * 1.28, 0, R * 0.92, Math.PI * 0.29, Math.PI * 1.71, true);
  c.stroke(); c.restore();
  c.strokeStyle = css(mul([40, 16, 14], P.amb), 0.85); c.lineWidth = 0.045;
  c.beginPath(); c.arc(0, 0, R - 0.02, 0, TAU); c.stroke();
  const la = Math.atan2(ly, lx);
  c.strokeStyle = css(mix(P.sun, WHITE, 0.3), 0.25 + 0.6 * P.rim); c.lineWidth = 0.05;
  c.beginPath(); c.arc(0, 0, R - 0.07, la - 0.85, la + 0.85); c.stroke();
  c.restore();
}

// --------------------------------------------------------- sparks and words
function particles(c, fx) {
  for (const p of fx.parts) if (p.kind === 'dust') {
    const k = p.life / p.max;
    c.fillStyle = css(p.col, 0.3 * k); c.beginPath(); c.arc(p.x, p.y, p.r * (1.6 - 0.6 * k), 0, TAU); c.fill();
  }
  c.globalCompositeOperation = 'lighter';
  for (const p of fx.parts) if (p.kind !== 'dust') {
    const k = p.life / p.max;
    c.fillStyle = css(p.col, 0.25 * k); c.beginPath(); c.arc(p.x, p.y, p.r * 2.4 * k, 0, TAU); c.fill();
    c.fillStyle = css(mix(p.col, WHITE, 0.5), 0.9 * k); c.beginPath(); c.arc(p.x, p.y, p.r * k, 0, TAU); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}

function pops(c, v, fx) {
  if (!fx.pops.length) return;
  c.save(); c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of fx.pops) {
    const k = p.life / p.max, grow = Math.min(1, (1 - k) * 7), size = v.S * p.size * (0.6 + 0.4 * grow);
    c.font = `italic 900 ${size}px Fraunces, Georgia, serif`;
    c.globalAlpha = Math.min(1, k * 2.5);
    const x = v.x0 + p.x * v.S, y = (p.y - (1 - k) * 1.3) * v.S;
    c.lineWidth = size * 0.14; c.strokeStyle = 'rgba(40,14,40,.55)'; c.strokeText(p.text, x, y);
    c.fillStyle = p.col; c.fillText(p.text, x, y);
  }
  c.restore();
}
