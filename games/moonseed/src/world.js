// The place the game is set in: a cove at night. Two headlands, a lighthouse, keeper’s cottages, three standing stones, the sea between them, a meadow, and
// the carved slab the stones slide on.
//
// The land is painted once per screen size (paintLand). What moves is drawn
// every frame on two other canvases: the heaven (stars, moon, waves) sits
// behind the land, and the rest (mist, smoke, fireflies, grass) in front of it.
//
// The world answers to the game through one number, `prog`: the rank of the
// best stone so far. Stars come out, the moon fills, the carvings on the
// standing stones start to glow and the bellflowers light up as it grows.

import { TAU, rng, spiral, glow } from './glyphs.js?v=6323fd27';

const PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hsl = (c, dl = 0, a = 1) => `hsla(${c[0]},${c[1]}%,${clamp(c[2] + dl, 0, 100)}%,${a})`;
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Fills a shape the way a wet brush would: one flat colour, then lighter and
// darker blooms inside it.
function wash(g, path, col, rnd, box, n = 14, strength = 0.1) {
  path(g); g.fillStyle = hsl(col); g.fill();
  g.save(); path(g); g.clip();
  const [bx, by, bw, bh] = box, big = Math.max(bw, bh);
  for (let i = 0; i < n; i++) {
    const x = bx + rnd() * bw, y = by + rnd() * bh, r = big * (0.12 + rnd() * 0.3), up = rnd() < 0.5;
    const b = g.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, hsl(col, up ? 9 : -6, strength)); b.addColorStop(0.75, hsl(col, up ? 9 : -6, strength * 0.6)); b.addColorStop(1, hsl(col, 0, 0));
    g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.restore();
}

function standingStone(g, x, y, w, h, tilt, rnd, spots) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  const path = (c) => {
    c.beginPath(); c.moveTo(-w * 0.5, w * 0.3); c.lineTo(-w * 0.42, -h + w * 0.45);
    c.quadraticCurveTo(-w * 0.34, -h, 0, -h); c.quadraticCurveTo(w * 0.42, -h, w * 0.45, -h + w * 0.55);
    c.lineTo(w * 0.5, w * 0.3); c.closePath();
  };
  wash(g, path, [216, 24, 21], rnd, [-w / 2, -h, w, h], 8, 0.16);
  g.save(); path(g); g.clip();
  const side = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  side.addColorStop(0, 'rgba(170,220,230,.3)'); side.addColorStop(0.35, 'rgba(170,220,230,0)'); side.addColorStop(1, 'rgba(0,0,10,.3)');
  g.fillStyle = side; g.fillRect(-w / 2, -h, w, h + w);
  g.restore();
  const a0 = rnd() * 6, r = w * 0.32, cy = -h * 0.62;
  g.strokeStyle = 'rgba(8,10,24,.5)'; g.lineWidth = 1.2; spiral(g, 0, cy, r, 2.2, a0); g.stroke();
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(8,10,24,.45)'; circle(g, 0, cy + r * 1.5 + i * r * 0.62, r * 0.14); g.fill(); }
  g.restore();
  spots.stones.push({ x: x + -cy * Math.sin(tilt), y: y + cy * Math.cos(tilt), r, a0: a0 + tilt });
}

// points along a rounded square, evenly spaced, with the outward normal at each
function perimeter(x, y, s, r, n) {
  const straight = s - 2 * r, total = 4 * straight + TAU * r, pts = [];
  const corners = [[x + s - r, y + r, -PI / 2], [x + s - r, y + s - r, 0], [x + r, y + s - r, PI / 2], [x + r, y + r, PI]];
  const starts = [[x + r, y, 1, 0], [x + s, y + r, 0, 1], [x + s - r, y + s, -1, 0], [x, y + s - r, 0, -1]];
  for (let i = 0; i < n; i++) {
    let d = (i / n) * total, side = 0;
    const seg = straight + (PI / 2) * r;
    while (d >= seg) { d -= seg; side++; }
    const [sx, sy, dx, dy] = starts[side];
    if (d < straight) pts.push([sx + dx * d, sy + dy * d, dy, -dx]);
    else {
      const [cx, cy, a0] = corners[side], a = a0 + (d - straight) / r;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
    }
  }
  return pts;
}

function slab(g, L, rnd, spots) {
  const { bx, by, S, m, pad, gap, cell } = L;
  const x = bx - m, y = by - m, w = S + 2 * m, R = S * 0.08;
  for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(1,3,10,.075)'; rr(g, x - i * 1.6, y + S * 0.022 - i * 0.5, w + i * 3.2, w + i * 3.2, R + i * 1.6); g.fill(); }
  wash(g, (c) => rr(c, x, y, w, w, R), [193, 46, 17], rnd, [x, y, w, w], 63, 0.27);
  g.strokeStyle = 'rgba(254,215,152,.83)'; g.lineWidth = 1.4; rr(g, x + 1, y + 1, w - 2, w - 2, R - 1); g.stroke();
  g.strokeStyle = 'rgba(2,4,12,.8)'; g.lineWidth = 1.2; rr(g, x, y, w, w, R); g.stroke();

  // Twin gilt rules with a hand-cut leaf chain at the compass points.
  const inset=m*.5;
  spots.rim=perimeter(x+inset,y+inset,w-m,R-inset,960);
  for(const f of [.14,.86]) {
    const d=m*f;rr(g,x+d,y+d,w-2*d,w-2*d,R-d);
    g.strokeStyle='#e2c082ae';g.lineWidth=Math.max(.7,m*.036);g.stroke();
  }
  g.save();g.translate(x+w/2,y+w/2);
  for(let side=0;side<4;side++) {
    g.rotate(PI/2);
    g.save();g.translate(0,(-w+m)/2);g.scale(m,m);
    for(const sign of [1,-1]) {
      g.save();g.scale(sign,1);
      path(g,'M.52 0Q2.6 -.05 4.8 0M5.5 0H10',null,'#c0cfb2a6',.035);
      for(let j=0;j<6;j++) {
        g.save();g.translate(.6+j*.64,0);g.scale(1-j*.07,1-j*.08);
        path(g,'M0 0Q.25 -.29 .68 -.25Q.41 .01 0 0M.23 0Q.6 .31 .92 .24Q.66 .02 .23 0',j%2?'#8bb8a4':'#c6be8e');g.restore();
      }
      for(const dx of [5.12,10.25,10.51]) {circle(g,dx,0,.06);g.fillStyle='#f0ce89';g.fill();}
      g.restore();
    }
    path(g,'M-.45 0Q-.08 -.04 0 -.36Q.08 -.05 .45 0Q.08 .05 0 .36Q-.08 .04 -.45 0','#ffdc94');
    g.restore();
    g.save();g.translate(-w/2+m*.77,-w/2+m*.77);g.scale(m,m);
    g.strokeStyle='#daba81';g.lineWidth=.055;spiral(g,0,0,.42,1.65,PI*.2);g.stroke();g.restore();
  }
  g.restore();

  // the bed the stones lie in
  rr(g, bx, by, S, S, S * 0.055); g.fillStyle = 'rgba(6,25,38,.84)'; g.fill();
  g.strokeStyle = 'rgba(140,195,205,.14)'; g.lineWidth = 1; g.stroke();
  for (let i = 0; i < 16; i++) {
    const cx = bx + pad + (i % 4) * (cell + gap), cy = by + pad + ((i / 4) | 0) * (cell + gap);
    wash(g, c => rr(c, cx, cy, cell, cell, cell * .18), [201 + rnd() * 3, 43, 19], rnd, [cx,cy,cell,cell], 19, .155);
    const edge = g.createLinearGradient(cx, cy, cx + cell, cy + cell);
    edge.addColorStop(0, 'rgba(0,0,6,.6)'); edge.addColorStop(0.5, 'rgba(0,0,6,0)'); edge.addColorStop(1, 'rgba(150,205,220,.16)');
    g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = 'rgba(150,205,220,.14)'; g.lineWidth = 1;
    g.save();g.translate(cx+cell/2,cy+cell/2);g.scale(cell/100,cell/100);
    path(g,'M-7 0Q-1 -1 0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0','#a5d0cf23');
    g.restore();
  }
}

// Two facing headlands. The tide line is the origin of each little painting.
function path(g, d, fill, ink, weight = .65) {
  const p = new Path2D(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (ink) { g.strokeStyle = ink; g.lineWidth = weight; g.stroke(p); }
}

function beacon(g, x, y, s, spots) {
  g.save(); g.translate(x,y); g.scale(s,s);
  spots.window = { x, y:y-45*s, r:4*s };
  spots.chimney = { x:x-23*s, y:y-15*s };
  const ink = '#102035';
  path(g,'M-8 2L-4 -39H4L8 2Z','#d6d6ad');
  path(g,'M-8 2L-4 -39H0Q-4 -13 1 2','#59727a');
  path(g,'M-5 -30H5L6 -23H-6Z M-7 -12H7L8 -4H-8Z','#934e3a');
  path(g,'M-7 -43H7L4 -38H-4Z M-5 -43V-49H5V-43Z M-7 -49L0 -55L7 -49Z',ink);
  path(g,'M0 -53V-58 M-7 -42V-46H7V-42',null,ink,.85);
  path(g,'M-4 -43V-48H4V-43Z M1 -20H3V-16H1Z M0 -35H2V-32H0Z','#ffde83');
  path(g,'M-4 -48H4M5 -38L9 1',null,'#ffefbd');
  for (const [dx,dy,z] of [[-26,3,.72],[15,2,.7],[-14,1,1]]) {
    g.save(); g.translate(dx,dy); g.scale(z,z);
    path(g,'M-11 2V-7L-6 -13H6L11 -7V2Z','#889a92');
    path(g,'M1 2V-7L6 -13L11 -7V2Z','#e0ce9c');
    path(g,'M-13 -7L-7 -14H6L13 -6L6 -12L2 -6Z M-9 -10V-17H-6V-10 M5 2V-5H8V2',ink);
    path(g,'M-9 -5H-6V-2H-9Z M-4 -5H-1V-2H-4Z','#ffcd74');
    g.restore();
  }
  g.restore();
}

function cliffs(g,L,rnd,spots) {
  const {W,H,hor,shore,portrait} = L, rail = portrait ? W*.43 : L.bx-L.m;
  const u = L.k;
  const y = hor + 6*u;
  const x = Math.min(rail*.38, .98*u*82);
  beacon(g,x,y,u,spots);
  const rx = W-28*u, base = hor+13*u;
  for (const [dx,h,w,a] of [[-22,19,8,-.12],[-9,32,10,.05],[5,25,9,.18]])
    standingStone(g,rx+dx*u,base+(dx===-22?6:2)*u,w*u,h*u,a,rnd,spots);

  for (const right of [false,true]) {
    g.save(); g.translate(right?W:0,hor); g.scale(right?-u:u,u);
    const brow = right ? 'M-5 9Q23 7 48 15L69 26L73 43L85 45L88 53H-5Z' :
      'M-5 -4Q14 -1 39 4Q80 3 100 10L102 16L111 18L115 39L129 43L130 49L144 52L147 56H-5Z';
    path(g,brow,'#102539','#71aaa0',.9);
    g.save(); g.clip(new Path2D(brow));
    for (let i=0;i<43;i++) {
      const a = rnd()*145;
      g.fillStyle = ['#43767c50','#091c324f','#040f2340'][i%3];
      g.beginPath();g.moveTo(a,0);g.lineTo(a+9*rnd(),54);g.lineTo(a-12*rnd(),55);g.fill();
    }
    path(g,right?'M0 8L72 25Q37 20 -4 39Z':'M-6 -7L108 9Q77 12 46 22L29 21L-5 38Z','#265258');
    path(g,right?'M0 11Q36 12 62 24':'M0 -3Q32 8 80 7Q28 12 9 30',null,'#9bc8a787',1.2);
    g.restore();
    path(g,'M0 54L23 47L37 49L61 61L89 61L97 68H0Z M102 67L109 60L117 61L122 67Z','#102639');
    path(g,'M12 69Q88 66 158 69M53 57H168M128 59H140',null,'#9fd4ca96',.95);
    g.restore();
  }
  // Sweeping banks of black rock leave a pool of open water under the lamp.
  for(const right of [false,true]) {
    g.save(); g.translate(right?W:0,hor);g.scale((right?-1:1)*rail/200,(shore-hor)/140);
    const bank = portrait ? 'M-4 68Q65 99 118 99H243' : right ? 'M-4 -14C57 1 40 48 102 51S172 33 215 49' :
      'M-4 64Q38 66 61 92Q95 121 152 102Q186 84 250 86';
    const d = bank+`V${(H-hor)*140/(shore-hor)+2}H-5Z`;
    const shade = g.createLinearGradient(0,42,0,220);
    shade.addColorStop(0,'#173e4c'); shade.addColorStop(.48,'#102636'); shade.addColorStop(1,'#081426');
    path(g,d,shade);path(g,bank,null,'#639792',.8);
    for (let j=0;j<4;j++) {
      g.translate(0,3+j*3);path(g,bank,null,'#71bbb52e',.8);
    }
    g.restore();
  }
  const under = g.createLinearGradient(0,shore,0,H);
  under.addColorStop(0,'#102737');under.addColorStop(1,'#071221');
  g.fillStyle=under;g.fillRect(0,shore-1,W,H-shore+1);
}

// Pigment granulation, built once at several scales. A repeating sheet keeps
// the cost independent of screen density and leaves lettering untouched.
function paper(g,W,H) {
  const rnd=rng(773), tile=document.createElement('canvas');tile.width=tile.height=384;
  const c=tile.getContext('2d');
  const layer=document.createElement('canvas');
  for (const size of [8,24,64,192,384]) {
    layer.width=layer.height=size;
    const q=layer.getContext('2d'), data=q.createImageData(size,size);
    for(let i=0;i<data.data.length;i+=4) {
      const n=rnd()*255;
      data.data.set([n,n,n,255],i);
    }
    q.putImageData(data,0,0);
    c.globalAlpha=size===8?1:.35;
    c.drawImage(layer,0,0,384,384);
  }
  g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=.085;
  g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,W,H);g.restore();

}

export function paintLand(cv, L) {
  const { W,H,dpr } = L;
  cv.width = Math.round(W*dpr);cv.height = Math.round(H*dpr);
  const g=cv.getContext('2d');g.scale(dpr,dpr);
  const rnd=rng(4242),spots={stones:[]};
  cliffs(g,L,rnd,spots);
  slab(g,L,rnd,spots);
  paper(g,W,H);
  // A thin scattering of star dust between the two banks of cloud.
  g.fillStyle='#fbf2c9';
  for(let i=0;i<Math.min(580,W*.68);i++) {
    const u=rnd(), v=rnd()+rnd()+rnd()-1.5, d=.28+rnd()*.85;
    if (!L.portrait && Math.abs(W*u-W/2)<L.S/2+L.m) continue;
    g.globalAlpha=.12+rnd()*.42;
    g.fillRect(W*u,L.hor*(.05+.38*Math.sin(PI*u)+.21*v),d,d);
  }
  g.globalAlpha=1;
  return spots;
}

export function makeHeaven(L) {
  const rnd = rng(99);
  const stars = Array.from({ length: 240 }, (_, i) => ({ x: rnd(), y: rnd() ** 1.35, s: 0.5 + rnd() ** 3 * 1.4, sp: 0.5 + rnd() * 2.2, ph: rnd() * TAU, big: i % 17 === 5, warm: rnd() < 0.22 }));
  let shoot = null, nextShoot = 6, pulses = [];
  const MOONLIGHT = [255, 240, 200];

  function star(g, x, y, s, a, warm, big) {
    g.fillStyle = warm ? `rgba(255,228,185,${a})` : `rgba(228,238,255,${a})`;
    if (!big) { g.fillRect(x - s / 2, y - s / 2, s, s); return; }
    circle(g, x, y, s * 0.9); g.fill();
    g.strokeStyle = g.fillStyle; g.lineWidth = 0.7;
    const l = s * 4.5 * (0.6 + a * 0.6);
    g.beginPath(); g.moveTo(x - l, y); g.lineTo(x + l, y); g.moveTo(x, y - l); g.lineTo(x, y + l); g.stroke();
    g.strokeStyle = warm ? `rgba(255,228,185,${a * 0.25})` : `rgba(228,238,255,${a * 0.25})`;
    circle(g, x, y, s * 3.2); g.stroke();
  }

  function moon(g, t, lit) {
    const { x, y, r } = L.moon;
    g.save(); g.translate(x, y);
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = `rgba(255,244,210,${(0.2 + 0.12 * lit) * (1 - i * 0.28) * (0.7 + 0.3 * Math.sin(t * 0.5 + i * 2))})`;
      circle(g, 0, 0, r * (1.55 + i * 0.6 + 0.05 * Math.sin(t * 0.4 + i))); g.stroke();
    }
    // dots on the outer ring, turning slowly
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 + t * 0.03;
      g.fillStyle = `rgba(255,244,210,${0.1 + 0.25 * lit})`;
      circle(g, Math.cos(a) * r * 2.15, Math.sin(a) * r * 2.15, 1.1); g.fill();
    }
    glow(g,MOONLIGHT,0,0,r*2.5,.24);
    g.rotate(.48);
    g.fillStyle = 'rgba(70,96,135,.4)'; circle(g, 0, 0, r); g.fill();
    g.strokeStyle = 'rgba(200,220,240,.28)'; g.stroke();
    const f = .29 + .71 * lit;
    g.beginPath(); g.arc(0, 0, r, -PI / 2, PI / 2);
    if (f < 0.5) g.ellipse(0, 0, r * (1 - 2 * f), r, 0, PI / 2, -PI / 2, true);
    else g.ellipse(0, 0, r * (2 * f - 1), r, 0, PI / 2, PI * 1.5, false);
    const gr = g.createRadialGradient(r * 0.3, -r * 0.3, r * 0.05, 0, 0, r);
    gr.addColorStop(0, '#fffdf0'); gr.addColorStop(0.7, '#f8e6b0'); gr.addColorStop(1, '#ffdd94');
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    g.fillStyle = 'rgba(196,150,90,.2)';
    for (const [cx, cy, cr] of [[0.35, -0.3, 0.2], [0.5, 0.35, 0.13], [-0.25, 0.3, 0.24], [-0.4, -0.35, 0.12], [0.05, 0.62, 0.09]]) { circle(g, cx * r, cy * r, cr * r); g.fill(); }
    g.restore();
    g.restore();
  }

  const strokes=Array.from({length:180},()=>({x:rnd(),y:rnd(),p:rnd()*TAU,l:2+16*rnd()}));
  const cloud = new Path2D('M-38 19Q-18 0 6 10C0 -7 33 -15 38 4C48 -3 62 2 62 9C80 5 84 19 127 18Q104 23 58 19Q15 16 -38 19');
  const curl = new Path2D('M-19 17Q-8 14 16 16C37 17 39 -4 23 -4C11 -4 11 10 21 10C28 10 28 3 23 3Q20 3 21 6M33 14C41 0 57 2 55 11C54 15 46 15 48 10M58 14Q78 14 89 18');
  function wind(g,t,rail) {
    const {W,hor} = L;
    // Fine trails of cloud wind through the moon rings.
    const u=Math.min(hor/164,rail/168);
    for(const [x,y,z,dir] of [[0,.56,1,1],[W,.61,.78,-1],[W-rail*.89,.71,.5,1],[rail*.82,.81,.46,-1]]) {
      g.save();g.translate(x+Math.sin(t*.075+y*9)*u*11,hor*y);g.scale(u*z*dir,u*z*.78);
      g.fillStyle='#a3cfca22';g.fill(cloud);g.lineWidth=.68;g.strokeStyle='#c5ebd75e';g.stroke(curl);g.restore();
    }
    // A few shearwaters tack against the wind, beyond the lantern.
    g.strokeStyle='#0c2337';g.lineWidth=u*1.05;
    for(let i=0;i<4;i++) {
      const x=rail*.69+Math.sin(t*.105)*rail*.094+i*u*10;
      const y=hor*.83+u*(Math.sin(t*.88+i)*2+Math.cos(i*2)*5);
      const a=u*(3+1.25*Math.sin(i*4)),lift=a*Math.sin(t*3.25+i);
      g.beginPath();g.moveTo(x-a,y-lift);g.quadraticCurveTo(x-a*.5,y-a*.65,x,y);
      g.quadraticCurveTo(x+a*.45,y-a*.8,x+a,y-lift);g.stroke();
    }
  }

  function waves(g,t,rail) {
    const {W,hor,shore} = L, sea = shore-hor;
    const u=L.k;
    const lamp=Math.min(rail*.38,.98*u*82);
    g.save();g.translate(lamp,hor-39*u);
    g.rotate(.075+.06*Math.sin(t*.27));
    const light=g.createLinearGradient(0,0,rail*.73,0);
    light.addColorStop(0,'#ffe89668');light.addColorStop(1,'#ffebaf00');
    g.fillStyle=light;g.beginPath();g.moveTo(0,0);g.lineTo(rail*.76,-13*u);g.lineTo(rail*.76,18*u);g.fill();
    g.restore();
    glow(g,[255,201,119],lamp,hor-39*u,u*25,.63);
    for(const right of [false,true]) {
      g.save();g.translate(right?W:0,hor);g.scale(right?-1:1,1);
      g.fillStyle='#285366';
      g.beginPath();g.moveTo(rail*.44,1);
      for(const [a,b] of [[.62,-3],[.71,-4],[.74,-13],[.79,-15],[.79,-7],[.85,-5],[.89,-21],[.93,-24],[.98,-19],[1.12,-9],[1.3,1]])
        g.lineTo(a*rail,b*u*(right?.7:1));
      g.fill();g.restore();
    }
    for(const s of strokes) {
      const y=hor+s.y*sea, x=s.x*W+Math.sin(t*.65+s.p)*u*6;
      const k=Math.sin(t*1.2+s.p),length=s.l*u*(.75+.45*k);
      g.fillStyle=Math.abs(x-L.moon.x)<u*(8+s.y*40)?'#ffe9a88c':'#ade6d751';
      g.beginPath();g.ellipse(x,y+u*k,length,.22+u*.35,0,0,TAU);g.fill();
    }
  }

  return {
    resize(layout) { L = layout; },
    pulse(t) { pulses.push(t); },
    // wished: stars the player put there, as { x, y } shares of the sky
    draw(g, t, dt, prog, lit, wished) {
      const { W, hor } = L;
      const n = Math.min(stars.length, Math.round(118 + prog * 11));
      for (let i = 0; i < n; i++) {
        const s = stars[i], a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))) * (s.big ? 0.95 : 0.8) * Math.min(1, 1.25 - s.y * 0.7);
        star(g, s.x * W, s.y * hor * 0.96, s.s * (s.big ? 1.3 : 1), a, s.warm, s.big);
      }
      for (const w of wished) {
        const a = 0.75 + 0.25 * Math.sin(t * 1.7 + w.x * 40);
        g.globalCompositeOperation = 'lighter'; glow(g, [255, 232, 180], w.x * W, w.y * hor, 9, 0.5 * a); g.globalCompositeOperation = 'source-over';
        star(g, w.x * W, w.y * hor, 2.1, a, true, true);
      }
      // a shooting star now and then
      nextShoot -= dt;
      if (nextShoot <= 0 && !shoot) { shoot = { x: (0.1 + Math.random() * 0.8) * W, y: Math.random() * hor * 0.4, a: PI * (0.12 + Math.random() * 0.2) * (Math.random() < 0.5 ? 1 : -1) + PI / 2, t0: t }; nextShoot = 9 + Math.random() * 16; }
      if (shoot) {
        const e = (t - shoot.t0) / 0.9;
        if (e >= 1) shoot = null;
        else {
          const d = hor * 0.55, hx = shoot.x + Math.cos(shoot.a) * d * e, hy = shoot.y + Math.sin(shoot.a) * d * e, tl = d * 0.22 * Math.sin(e * PI);
          const gr = g.createLinearGradient(hx, hy, hx - Math.cos(shoot.a) * tl, hy - Math.sin(shoot.a) * tl);
          gr.addColorStop(0, `rgba(255,250,230,${Math.sin(e * PI)})`); gr.addColorStop(1, 'rgba(255,250,230,0)');
          g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round';
          g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - Math.cos(shoot.a) * tl, hy - Math.sin(shoot.a) * tl); g.stroke();
        }
      }
      moon(g, t, lit);
      // rings of light that leave the moon when it comes home
      pulses = pulses.filter((p) => t - p < 4);
      for (const p of pulses) {
        const e = (t - p) / 4, r = L.moon.r * (1 + e * 16);
        g.strokeStyle = `rgba(255,244,210,${(1 - e) ** 2 * 0.6})`; g.lineWidth = 2.5 * (1 - e) + 0.5;
        circle(g, L.moon.x, L.moon.y, r); g.stroke();
        g.globalCompositeOperation = 'lighter'; glow(g, MOONLIGHT, L.moon.x, L.moon.y, L.moon.r * (3 + e * 6), (1 - e) * 0.5); g.globalCompositeOperation = 'source-over';
      }
      const rail = L.portrait ? W*.43 : L.bx-L.m;
      wind(g, t, rail);
      waves(g, t, rail);
    },
  };
}

// ------------------------------------------------------------- what moves on the land
// Sea campion. Draw the stems separately so their tips can bend in the breeze.
const leaf = new Path2D('M0 0Q-8 -11 1 -25Q9 -9 0 0');
const midrib = new Path2D('M0 0Q-1 -9 1 -19');
const blossom = new Path2D('M0 1C-2 -3 -8 -4 -5 -9Q-3 -11 0 -8Q2 -11 5 -9C8 -5 2 -4 0 1');
function campion(g,L,t) {
  const {W,H,bx,m,by,S,portrait}=L;
  const h=portrait?Math.min(W*.32,H-by-S-m):Math.min((bx-m)*.73,H*.4);
  for(const right of [false,true]) {
    g.save(); g.translate(right?W:0,H);g.scale((right?-1:1)*h/140,h/140);
    for(const [i,[x,len,angle]] of [[27,135,-.04],[7,117,.5],[15,106,.21],[28,85,.84],[58,70,.56],[8,61,.12]].entries()) {
      g.save();g.translate(x,6);g.rotate(angle+.026*Math.sin(t*1.12+i*.5+(right?1.8:0)));
      g.strokeStyle='#467777';g.lineWidth=1.25;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-25,-len*.6,1,-len);g.stroke();
      for(let j=1;j<=6;j++) {
        const p=j*.137;
        for(const sign of [-1,1]) {
          g.save();g.translate(-50*p+51*p*p,-len*p*(1.2-.2*p));
          g.rotate(sign*(1.16-.5*p)+p*.36);
          const z=(1.34-p)*len/130;g.scale(z,z);
          g.fillStyle=['#1d4c56','#346a69','#27535d','#2c6263'][(j+i+(sign+1))%4];g.fill(leaf);
          g.strokeStyle='#95c59e80';g.lineWidth=.8;g.stroke(midrib);g.restore();
        }
      }
      g.translate(1,-len);
      g.save();g.rotate(Math.sin(t*1.4+i)*.13);
      if(i===1||i===4) {
        g.scale(.84,.84);
        for(let j=0;j<5;j++) {
          g.rotate(TAU/5);g.fillStyle=j%2?'#e7d9b7':'#fff1ca';g.fill(blossom);
        }
        circle(g,0,0,3);g.fillStyle='#dd9a5a';g.fill();
      } else {
        g.strokeStyle='#579185';g.lineWidth=.9;g.beginPath();
        g.moveTo(-2,2);g.lineTo(-3,7);g.lineTo(2,-4);g.moveTo(-3,7);g.lineTo(6,3);g.stroke();
        for(const [a,b] of [[-2,2],[2,-4],[6,3]]) {
          circle(g,a,b,2.6);g.fillStyle=i%2?'#89b2a1':'#d89c64';g.fill();
        }
      }
      g.restore();g.restore();
    }
    g.restore();
  }
}

const shapes = {
  tail: new Path2D('M-17 -28 Q-36 -9 -51 -18 Q-43 -4 -14 -8Z'),
  bib: new Path2D('M-4 -54 Q33 -49 29 -21 Q25 -2 1 -4 Q-22 -9 -14 -34Z'),
  wing: new Path2D('M2 -47 Q-16 -56 -29 -33 Q-34 -21 -42 -13 Q-21 -9 -9 -19 Q6 -28 2 -47'),
  beak: new Path2D('M27 -76 Q47 -73 52 -55 Q37 -62 25 -56 Q30 -66 27 -76'),
  stripe: new Path2D('M33 -74 Q38 -72 39 -71 Q42 -66 38 -58 L33 -58 Q37 -66 33 -74'),
  heart: new Path2D('M0 6 Q-12 -2 -6 -6 Q-3 -8 0 -4 Q4 -9 7 -5 Q11 -1 0 6'),
};

function puffin(g,b,t,joy,prog) {
  const {x,y,size,face}=b, ink='#112537', cream='#fff0c7', coral='#f38048';
  const hop = joy < 1 ? Math.abs(Math.sin(joy*TAU)) * (1-joy) : 0;
  const oval = (c,x,y,w,h,a=0) => {
    g.fillStyle=c; g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill();
  };
  const paint = (key,c) => { g.fillStyle=c;g.fill(shapes[key]); };
  g.save();g.translate(x,y);g.scale(face*size/90,size/90);
  oval('#06152588',0,1,33,4);
  g.translate(0,-hop*18);
  for (const foot of [-11,10]) oval(coral,foot,-2,9,3.4,-.06);
  paint('tail',ink);
  g.scale(1,1+Math.sin(t*2.4)*.014);
  oval('#436379',-1,-33,33,34);oval(ink,0,-32,33,33);
  paint('bib',cream);
  g.save();g.translate(0,-44);g.rotate(hop*.96);g.translate(0,44);
  paint('wing','#29495e');
  g.strokeStyle='#598991';g.lineWidth=1.35;spiral(g,-15,-33,10,1.6,-1.7);g.stroke();
  g.restore();
  g.translate(3,-62); g.rotate(.055*Math.sin(t*1.6) - hop*.28);g.translate(-3,62);
  oval('#7b9ea1',3,-64,30,27);
  oval(ink,4,-63,30,27);
  oval(cream,9,-62,23,20,-.14);
  oval('#f8bb89',8,-53,5.5,2.9);
  const blink = Math.max(.06,Math.min(1,Math.abs((t+.7)%4.7-2.35)*9));
  oval(ink,12,-66,5.4,6*blink);
  if(blink>.6) oval('#fffaf0',14,-68,1.6,1.6);
  oval('#ffcb6c',26,-64,5,10,.1);
  paint('beak',coral);paint('stripe','#ffcb6c');
  g.beginPath();g.moveTo(28,-61);g.quadraticCurveTo(39,-63,51,-56);g.strokeStyle='#993c34';g.lineWidth=1.4;g.stroke();
  if (prog>5.5) {
    // A wreath of tiny sea pinks for the first 64.
    for (let j=0;j<6;j++) {
      const x=j*7-16, y=-87+Math.pow(j-3,2);
      oval('#74af8f',x-3,y-3,5,2,.6);oval('#ffb293',x,y,4,4);oval('#fff0aa',x,y,1.8,1.8);
    }
  }
  if (joy<1.45) {
    g.translate(23+joy*9,-95-joy*15);
    g.globalAlpha=Math.min(1,(1.45-joy)*2);
    paint('heart','#ff9680');
  }
  g.restore();
}

export function makeScene(L, spots, mist) {
  const { W, H, hor, shore } = L, GH = H - shore, rnd = rng(777);

  mist.width = 256; mist.height = 64;
  {
    const c = mist.getContext('2d'); c.scale(1, 0.25);
    const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(170,215,225,.5)'); gr.addColorStop(0.5, 'rgba(170,215,225,.2)'); gr.addColorStop(1, 'rgba(170,215,225,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  }
  const mists = [[0.0, 0.9, 7, 0.16], [0.16, 1.2, -5, 0.11], [0.42, 1.4, 4, 0.08]].map(([y, w, v, a], i) => ({ y: shore + GH * y, w: Math.max(420, W * w), v, a, off: i * 0.37 }));

  const flies = Array.from({ length: 34 }, () => ({ x: rnd() * W, y: hor * 0.85 + rnd() * (H - hor * 0.85), a: 0.2 + rnd() * 0.5, b: 0.15 + rnd() * 0.4, ph: rnd() * TAU, r: 14 + rnd() * 30, s: 1.6 + rnd() * 1.6, front: rnd() < 0.25 }));

  // grass along the bottom edge, tall in the corners and short under the wish button
  const maxH = Math.min(clamp(H * 0.12, 54, 124), L.portrait ? (H-L.by-L.S-L.m)*.46 : H), blades = [];
  for (let x = -6; x < W + 6; x += 5 + rnd() * 7) {
    const e = Math.abs((2 * x) / W - 1), h = maxH * (0.07 + 0.93 * e ** 2.8) * (0.45 + rnd() * 0.55);
    blades.push({ x, h, lean: (rnd() - 0.5) * 0.5, ph: rnd() * TAU, w: 2 + h * 0.035, tone: (rnd() * 3) | 0 });
  }
  const TONES = ['#040b14', '#07151f', '#0b2530'];

  // fern curls and bellflowers in the two corners
  const curls = [], bells = [];
  for (const side of [0, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side ? W - rnd() * W * 0.2 : rnd() * W * 0.2;
      curls.push({ x, h: maxH * (0.75 + rnd() * 0.6), dir: side ? -1 : 1, ph: rnd() * TAU });
    }
    for (let i = 0; i < 3; i++) {
      const x = side ? W - (0.03 + rnd() * 0.2) * W : (0.03 + rnd() * 0.2) * W;
      bells.push({ x, h: maxH * (0.8 + rnd() * 0.55), dir: side ? -1 : 1, ph: rnd() * TAU, need: 0 });
    }
  }
  bells.sort((a, b) => a.h - b.h).forEach((b, i) => { b.need = 1.5 + i * 1.5; });
  const BELL = [175, 195, 255], FLY = [215, 240, 150], WINDOW = [255, 200, 110], CARVE = [120, 235, 215], RIM = [150, 225, 230];

  function fliesDraw(g, t, prog, front) {
    const n = Math.min(flies.length, Math.round(9 + prog * 2.4));
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const f = flies[i];
      if (f.front !== front || Math.abs(f.x-W/2) < L.S/2+f.r) continue;
      const x = f.x + Math.sin(t * f.a + f.ph) * f.r + Math.sin(t * f.b * 2.3 + f.ph * 2) * f.r * 0.4;
      const y = f.y + Math.cos(t * f.b + f.ph * 1.7) * f.r * 0.7;
      const a = Math.max(0, Math.sin(t * (0.5 + f.a) + f.ph * 3)) ** 1.5;
      glow(g, FLY, x, y, f.s * 5.5, a * 0.75);
      g.fillStyle = `rgba(250,255,210,${a})`; g.fillRect(x - f.s * 0.4, y - f.s * 0.4, f.s * 0.8, f.s * 0.8);
    }
    g.globalCompositeOperation = 'source-over';
  }

  const side = L.bx - L.m;
  const bird = L.portrait ?
    { x:L.bx + L.S * .89, y:L.by - L.m + 2, size: Math.min(L.S*.178, (L.by - L.m) * .42, 86), face:-1 } :
    { x:side * .54, y:H * .904, size:Math.min(side*.34, H*.22, 138), face:1 };
  return {
    pet(x,y) { return Math.hypot(x - bird.x, y - bird.y + bird.size/2) < bird.size * .56; },
    // behind the stones: mist, the lit window, chimney smoke, carvings, fireflies
    back(g, t, prog) {
      for (const m of mists) {
        const x = (((t * m.v + m.off * (W + m.w)) % (W + m.w)) + (W + m.w)) % (W + m.w) - m.w;
        g.globalAlpha = m.a; g.drawImage(mist, x, m.y - m.w * 0.09, m.w, m.w * 0.18);
      }
      g.globalAlpha = 1;

      const win = spots.window, ch = spots.chimney;
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const e = (t * .1 + i / 5) % 1, r = L.k * (1.2 + e * 4.2);
        const x = ch.x + Math.sin(e * 5 + i * 1.3) * L.k * 2.4 - e * L.k * 22, y = ch.y - e * L.k * 26;
        g.strokeStyle = `rgba(200,215,235,${Math.sin(e * PI) ** 1.2 * 0.26})`; g.lineWidth = Math.max(1, L.k * 0.42);
        spiral(g, x, y, r, 1.4, -t * 0.5 - i * 1.9, i % 2 ? 1 : -1); g.stroke();
      }
      g.globalCompositeOperation = 'lighter';
      const flick = 0.72 + 0.14 * Math.sin(t * 5.3) * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 0.9);
      glow(g, WINDOW, win.x, win.y, win.r * 6, flick * 0.7);

      // each standing stone wakes at its own rank
      spots.stones.forEach((s, i) => {
        const lit = clamp(prog - (3.5 + i * 2.5), 0, 1) * (0.7 + 0.3 * Math.sin(t * 1.1 + i * 2));
        if (lit <= 0) return;
        glow(g, CARVE, s.x, s.y, s.r * 3.4, lit * 0.5);
        g.strokeStyle = `rgba(150,255,235,${lit})`; g.lineWidth = 1.4; spiral(g, s.x, s.y, s.r, 2.2, s.a0); g.stroke();
        for (let j = 0; j < 3; j++) { g.fillStyle = `rgba(150,255,235,${lit * (0.5 + 0.5 * Math.sin(t * 2 - j))})`; circle(g, s.x, s.y + s.r * 1.5 + j * s.r * 0.62, s.r * 0.14); g.fill(); }
      });
      // two lights walk round the gilt rim of the slab
      const rim = spots.rim;
      for (let j = 0; j < 2; j++) {
        const at = (((t * 0.022 + j * 0.5) % 1) * rim.length) | 0;
        for (let q = 0; q < 7; q++) {
          const p = rim[(at - q * 3 + rim.length * 2) % rim.length];
          glow(g, RIM, p[0], p[1], L.m * (1.1 - q * 0.1), 0.36 * (1 - q / 7));
        }
      }
      g.globalCompositeOperation = 'source-over';
      fliesDraw(g, t, prog, false);
    },

    // in front of everything: grass, fern curls, bellflowers
    front(g, t, prog, joy) {
      const wind = (x, ph) => Math.sin(t * 0.9 + x * 0.012 + ph) * 0.6 + Math.sin(t * 0.37 + x * 0.004) * 0.4;
      g.lineCap = 'round';
      g.save();
      // No blades in front of the bottom row, even on small phones.
      g.beginPath(); g.rect(0,0,W,H); g.rect(L.bx-L.m,L.by-L.m,L.S+2*L.m,L.S+2*L.m); g.clip('evenodd');
      campion(g,L,t);
      for (const c of curls) {
        const sw = wind(c.x, c.ph) * c.h * 0.05, tx = c.x + c.dir * c.h * 0.22 + sw, ty = H - c.h, r = c.h * 0.11;
        g.strokeStyle = '#143c44'; g.lineWidth = Math.max(2, c.h * 0.028);
        g.beginPath(); g.moveTo(c.x, H + 2); g.quadraticCurveTo(c.x - c.dir * c.h * 0.08, H - c.h * 0.6, tx, ty); g.stroke();
        spiral(g, tx + c.dir * r * 0.95, ty + r * 0.2, r, 1.6, c.dir > 0 ? PI + 0.2 : -0.2, c.dir); g.stroke();
      }
      for (const b of bells) {
        const sw = wind(b.x, b.ph) * b.h * 0.06, lit = clamp(prog - b.need, 0, 1);
        const tx = b.x + b.dir * b.h * 0.34 + sw, ty = H - b.h * 0.92;
        const at = (k) => { const u = 1 - k; return [u * u * b.x + 2 * u * k * (b.x - b.dir * b.h * 0.04) + k * k * tx, u * u * (H + 2) + 2 * u * k * (H - b.h * 1.08) + k * k * ty]; };
        g.strokeStyle = '#1b4a4c'; g.lineWidth = Math.max(1.6, b.h * 0.02);
        g.beginPath(); g.moveTo(b.x, H + 2); g.quadraticCurveTo(b.x - b.dir * b.h * 0.04, H - b.h * 1.08, tx, ty); g.stroke();
        for (let j = 0; j < 3; j++) {
          const [px, py] = at(0.62 + j * 0.18), s = b.h * (0.075 - j * 0.008), drop = s * 0.9;
          const swing = Math.sin(t * 1.3 + b.ph + j) * 0.12 + sw * 0.01;
          g.save(); g.translate(px, py); g.rotate(swing);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, drop); g.stroke();
          g.translate(0, drop);
          if (lit > 0) { g.globalCompositeOperation = 'lighter'; glow(g, BELL, 0, s * 0.7, s * 3.6, lit * (0.5 + 0.12 * Math.sin(t * 1.7 + j + b.ph))); g.globalCompositeOperation = 'source-over'; }
          g.fillStyle = `rgb(${Math.round(30 + lit * 184)},${Math.round(54 + lit * 170)},${Math.round(80 + lit * 175)})`;
          g.beginPath(); g.moveTo(-s * 0.3, 0); g.bezierCurveTo(-s * 0.75, s * 0.2, -s * 0.6, s * 0.9, -s * 0.85, s * 1.25);
          g.quadraticCurveTo(0, s * 1.05, s * 0.85, s * 1.25); g.bezierCurveTo(s * 0.6, s * 0.9, s * 0.75, s * 0.2, s * 0.3, 0); g.fill();
          g.restore();
        }
      }
      // The bird stands on the nearest rock, ahead of the taller flowers.
      if (!L.portrait) {
        const {x,y,size} = bird;
        g.save();g.translate(x,y);g.scale(size/100,size/100);
        path(g,'M-96 210L-79 24L-57 11L-47 1Q0 -8 44 3L59 21L77 25L91 210','#0b1b2e');
        path(g,'M-79 24L-57 11L-47 1Q0 -8 44 3L59 21L27 14L-37 18Z','#214351');
        path(g,'M-57 11L-47 1Q0 -8 44 3L59 21M39 24L47 41M-39 23L-46 44',null,'#508084',1.1);
        g.restore();
      }
      puffin(g, bird, t, joy, prog);
      for (let tone = 0; tone < 3; tone++) {
        g.fillStyle = TONES[tone]; g.beginPath();
        for (const b of blades) {
          if (b.tone !== tone) continue;
          const tx = b.x + b.lean * b.h + wind(b.x, b.ph) * b.h * 0.13, ty = H - b.h;
          g.moveTo(b.x - b.w, H + 2);
          g.quadraticCurveTo(b.x - b.w * 0.3 + b.lean * b.h * 0.25, H - b.h * 0.55, tx, ty);
          g.quadraticCurveTo(b.x + b.w * 0.6 + b.lean * b.h * 0.3, H - b.h * 0.5, b.x + b.w, H + 2);
        }
        g.fill();
      }
      g.restore();
      fliesDraw(g, t, prog, true);
    },
  };
}
