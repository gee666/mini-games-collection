// The whale road. Everything is painted once. The current bends the flats in
// the vertex shader, so even the long streamers need no new pixels per frame.
const tau = Math.PI * 2;
const ink = '#102238', ivory = '#ffe5a1', jade = '#74c4bb';

function mark(c, d, fill, stroke, width = 2) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p); }
  return p;
}
function bead(c, x, y, r, color, ry = r) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, tau); c.fill();
}
function curl(c, x, y, r, angle, dir, color, width) {
  c.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = angle + dir * i * .116, rad = r * (1 - i / 94);
    c.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a));
  }
  c.lineWidth = width; c.strokeStyle = color; c.stroke();
}
function pigment(P, c, path, n, x, y, w, h) {
  c.save(); c.clip(path);
  for (let i = 0; i < n; i++) {
    const a = x + P.r(w), b = y + P.r(h), r = P.r(12, 70);
    P.wash(P.arc(a, b, r, 0, tau, 9), P.pick(['#061335', '#77c5ac', '#307b92']),
      { layers: 3, depth: 1, alpha: .06, amt: .18 });
  }
  c.restore();
}

// The little harbour is built along the curve of the animal's spine.
const towers = [[539, 200, 43], [591, 188, 83], [642, 173, 52], [690, 169, 122],
  [746, 166, 77], [789, 167, 53], [841, 170, 89], [888, 175, 44]];
function leviathan(P, c) {
  c.lineCap = 'round';
  for (const [x, y, h] of towers) {
    const w = h > 80 ? 18 : 23, t = y - h * .6;
    mark(c, `M${x-w} ${y+30}L${x-w+3} ${t}H${x+w-3}L${x+w} ${y+30}Z`, '#1a4052');
    mark(c, `M${x-w-6} ${t}Q${x-5} ${t-h*.09} ${x} ${y-h}Q${x+6} ${t-h*.09} ${x+w+6} ${t}Z`, ink, '#63968a');
    c.fillStyle = ink; c.fillRect(x-w+4, t, w-3, y-t+20);
    for (let j = t + 12; j < y + 3; j += 19) {
      for (const dx of [-8, 5]) {
        c.fillStyle = P.pick([ivory, '#ce904b', '#fff8c0']); c.fillRect(x+dx-3, j-5, 6, 10);
      }
    }
    bead(c, x, y-h, 3.5, ivory);
    if (h > 100) mark(c, `M${x} ${y-h}v-30q-16 10 -63 8q22 9 63 5`, '#eebc68', ivory, 1);
  }
  const body = mark(c, `M1190 264 C1190 173 968 151 774 158
    C618 158 537 197 420 221 Q379 227 343 204 Q343 217 357 233
    C225 251 199 229 160 175 C146 75 74 85 16 36 Q28 147 129 186
    Q43 163 4 230 Q67 211 102 215 Q134 216 151 196
    C228 323 398 276 557 345 C800 455 1129 410 1183 298 Q1191 287 1190 264Z`, '#16435a', '#87c5bd', 4);
  c.save(); c.clip(body);
  mark(c, 'M45 148 Q173 254 306 245 C558 233 699 107 1211 235 L1240 431H24Z', '#102841');
  pigment(P, c, body, 142, 0, 110, 1200, 300);
  // Pleated throat, each cut following a different arc of the jaw.
  const throat = mark(c, 'M432 304 Q716 401 922 303 C991 281 1104 310 1196 266L1200 440H450Z', '#86b9ac');
  c.save(); c.clip(throat);
  for (let i = 0; i < 21; i++) {
    const x = 550 + 32*i;
    mark(c, `M${x} 280 Q${x-27} 404 ${x-256} 429`, null, '#315564', 3);
  }
  pigment(P, c, throat, 50, 600, 290, 600, 140); c.restore();
  mark(c, 'M955 298 C1028 285 1139 314 1197 261', null, ink, 7);
  mark(c, 'M970 303 C1028 290 1139 318 1197 267', null, '#f2db98', 3);
  // Traces of gold leaf and a tide line winding into opposing volutes.
  mark(c, 'M65 100 C219 322 243 235 454 251 S624 338 757 248 C865 176 943 257 1083 216', null, '#72aea9', 3);
  curl(c, 538, 286, 39, -.24, 1, jade, 4);
  curl(c, 678, 249, 51, .66, -1, '#dcc288', 5);
  curl(c, 801, 260, 37, 3.7, -1, jade, 4);
  curl(c, 425, 276, 21, 4.8, 1, '#e5c27f', 3);
  for (let i = 0; i < 100; i++) {
    const x = P.r(200, 1170), y = 219 + Math.sin(x*.006)*32 + P.g()*23;
    bead(c, x, y, P.r(.6, 3.4), P.pick([jade, '#98bfb7', ivory]));
  }
  for (const [x,y,r] of [[346,264,6],[601,236,12],[749,206,8],[869,264,11],[1042,212,8]]) {
    mark(c, `M${x} ${y-r*1.6}q0 ${r*1.5} ${r} ${r*1.6}q${-r} 0 ${-r} ${r*1.6}q0 ${-r*1.6} ${-r} ${-r*1.6}q${r} 0 ${r} ${-r*1.6}`, ivory);
  }
  c.restore();
  bead(c, 942, 290, 22, ink); bead(c, 942, 290, 15, ivory);
  bead(c, 945, 288, 10, '#112034'); bead(c, 949, 284, 3.5, '#fffada');
  mark(c, 'M903 283 Q929 250 977 270', null, jade, 3);
  P.grain(.5);
}

function flipper(P,c) {
  const p = mark(c, 'M296 15 Q231 -8 194 39 Q107 140 6 167 Q181 192 296 15Z', '#163855', '#93c4b3', 3);
  pigment(P,c,p,30,0,0,300,180);
  mark(c, 'M30 165 Q118 154 258 36', null, jade, 3);
  curl(c, 216, 53, 22, .6, -1, '#caaf75', 3);
  P.grain(.4);
}

function kelp(P, c, W, H) {
  for (let i = 0; i < 8; i++) {
    const root = P.r(75, W-75), h = P.r(240, H-120), a = P.r(tau);
    const x = u => root + Math.sin(a+u*6)*56 + 32*u;
    const color = P.pick(['#0c293e', '#12374a', '#184a56', '#0a2136']);
    const path = [];
    for (let j = 0; j <= 32; j++) {
      const u = j/32, y = H-u*h;
      path.push([x(u),y]);
      if (j%2 || j < 4) continue;
      const s = (j%4 ? 1 : -1) * P.r(.55,1.15);
      c.save(); c.translate(x(u),y); c.scale(s, h/H);
      mark(c,'M0 0C-3 -63 56 -28 70 -117Q96 -30 0 0',color, '#68ab9b55', 2);
      mark(c,'M0 0Q48 -39 58 -75',null,'#7cae9a55'); c.restore();
    }
    P.stroke(path, 6, color, {alpha: .95, dry:0});
    curl(c,x(1)-16,H-h,16,0,-1,color,4);
  }
  P.grain(.32);
}

// The bell and its streamers share one deforming mesh. The pulse contracts
// the bell first and travels down to the tips in the following beat.
function medusa(P,c) {
  for (let i = 0; i < 13; i++) {
    const x = 92 + 18*i, h = P.r(360, 660), a = P.r(tau);
    const pts = [];
    for (let j = 0; j <= 48; j++) {
      const u = j/48;
      pts.push([x + Math.sin(u*12 + a)*18*u + 53*Math.sin(u*5+a*.18)*u, 156+h*u]);
    }
    P.stroke(pts,i%3 ? 3 : 10,i%3 ? '#fbdb99' : '#efae66',{alpha:.62,dry:.09});
    if (i%3===0) for (let j=4;j<48;j+=5) bead(c,...pts[j],3,ivory);
  }
  const bell = mark(c,'M41 181C38 -25 362 -25 359 181Q213 142 41 181Z','#d49a61bb',ivory,4);
  pigment(P,c,bell,42,40,20,320,160);
  for(let i=-3;i<=3;i++) mark(c,`M200 26 Q${200+50*i} 61 ${200+36*i} 163`,null,'#ffe4aaad',3);
  for(let i=0;i<8;i++) {
    const x=40+i*40, y=158+(x-200)**2*.0008;
    mark(c,`M${x} ${y}q21 50 40 ${.06*(x-180)}`,'#f2ce8a',ivory,3);
  }
  curl(c,200,104,49,1.5,-1,ivory,5);
  P.grain(.34);
}

function sprat(P, c) {
  mark(c, 'M94 24Q68 -8 20 24L2 9Q8 24 2 39L20 24Q68 56 94 24', '#e8b361');
  mark(c, 'M94 24Q68 -8 20 24Q70 19 94 24', '#fff1b0');
  bead(c, 76, 21, 4, ink);
  P.grain(.5);
}

export function* whaleRoad(S, { portrait, rowsToFloor }) {
  // Split the open water between the last hanging row and the launcher.
  const channel = -.35 + (rowsToFloor - 5) * .054;
  const depth = portrait ? -2.8 : -5;
  const narrow = portrait ? .82 : .98;
  for (const side of [-1,1]) {
    S.layer({cw:560,ch:1100,w:portrait ? .58 : .9,x:side*(portrait ? 1.045 : 1.24),y:-1.36,z:-19,sway:.45,speed:.38,seed:44+side},kelp).material.uniforms.uOpacity.value = .55;
    yield;
  }
  for (const [i,x,y,w,z] of [[0,-1.04,.45,.33,-17],[1,1.13,.12,.45,-13],[2,-.84,.12,.19,-11],[3,.89,.55,.21,-21]]) {
    const m = S.layer({cw:400,ch:850,w:portrait ? w*.66 : w,x,y,z,motion:'BELL',anchor:'top',seed:52+i,paint:.57},medusa);
    const glow = S.glow({parent:m,lx:0,ly:-.14,size:1.62,color:0xffb865});
    S.anim(t=>{
      const a=t*1.35+m.material.uniforms.uPhase.value;
      m.userData.spec.y=y+.12*Math.sin(a*.32)+.025*Math.cos(a);
      m.userData.spec.x=x*(portrait ? .89 : 1)+.061*Math.sin(t*.29+i);
      S.place(m); m.rotation.z=.12*Math.cos(a*.4);
      glow.material.opacity=.36+.16*Math.cos(a);
    });
    yield;
  }
  const whale = S.layer({cw:1200,ch:500,w:.93*narrow,tiles:1,x:0,y:channel,z:depth,anchor:'center',seed:81,paint:.58,motion:'FLUKES'},leviathan);
  const fin = S.layer({cw:300,ch:180,parent:whale,lx:.18,ly:-.18,w:.25,hh:.36,anchor:'right',paint:.7},flipper);
  const lamps = towers.map(([x,y,h])=>S.glow({parent:whale,lx:x/1200-.5,ly:.5-(y-h*.34)/500,size:.13,color:0xffb246}));
  let answer = 10;
  S.onMatch = () => { answer = 0; };
  S.anim((t,dt)=>{
    answer += dt;
    whale.userData.spec.x=(portrait ? -.024 : 0)+(portrait ? .04 : .09)*Math.sin(t*.21);
    whale.userData.spec.y=channel+.041*Math.sin(t*.56);
    S.place(whale); whale.rotation.z=.036*Math.cos(t*.56);
    fin.rotation.z=.14+.11*Math.sin(t*1.1+.8);
    fin.position.y=-.18-.16*Math.cos(fin.rotation.z);
    lamps.forEach((lamp,i)=>{
      const delay=answer-.14*(7-i);
      lamp.material.opacity=.24+.08*Math.sin(t*1.6+i*2)+1.6*Math.exp(-delay*delay*13);
    });
  });
  yield;
  for (const side of [-1,1]) {
    S.layer({cw:560,ch:1100,w:portrait ? .5 : .57,x:side*1.25,y:-1.22,z:-3,sway:.3,speed:.56,seed:72+side},kelp);
    yield;
  }
  // Small fish ride the wake in loose pairs. A match sends a startle
  // down the shoal, with the leading fish darting away first.
  for (let i=0; i<9; i++) {
    const m = S.layer({cw:96,ch:48,w:.034+.008*Math.cos(i*4),x:0,y:0,z:depth+1,anchor:'center',paint:.2},sprat);
    const phase = i*2.4;
    S.anim(t=>{
      const a=t*.67+phase, u=Math.max(0,answer-i*.062);
      const dart=4*u*Math.exp(-3.1*u);
      m.userData.spec.x=-.14-.043*i+.07*Math.sin(t*.29)+.14*dart;
      m.userData.spec.y=channel-(portrait ? .29 : .22)+.041*Math.cos(phase)+.026*Math.sin(a)+dart*.12*Math.sin(phase);
      S.place(m);
      m.rotation.z=.18*Math.cos(a)+dart*.57*Math.sin(phase);
      m.scale.x*=.93+.07*Math.sin(phase+t*9);
    });
  }
  S.motes({n:38,x0:-1.65,x1:1.65,y0:-.88,y1:1.24,z0:-24,z1:-3,size:.25,color:0xadfff3,alpha:.7,speed:.32});
}
