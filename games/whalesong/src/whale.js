// Side view, in units of one thousandth of the distance from nose to tail.
// The tail stock and flukes share a tangent. The smaller flipper beats a
// little earlier than the one facing us.
const tau = Math.PI * 2;
function paint(g, path, color, edge, weight = 1.8) {
  const p = typeof path === 'string' ? new Path2D(path) : path;
  if (color) { g.fillStyle = color; g.fill(p); }
  if (edge) { g.strokeStyle = edge; g.lineWidth = weight; g.stroke(p); }
  return p;
}
function fleck(g,x,y,r,ink) {
  g.fillStyle=ink; g.beginPath(); g.ellipse(x,y,r*1.36,r,-.14,0,tau); g.fill();
}

// A single turning line of foam in the blue along the flank.
function scroll(g, x, y, size, angle, color) {
  g.save(); g.translate(x,y); g.rotate(angle); g.scale(size,size);
  paint(g,'M-113 14 C-54 12 -57 -38 -9 -38 C43 -38 44 32 -2 32 C-39 32 -40 -18 -8 -18 C13 -18 18 9 -3 10 C7 6 9 -8 -6 -8 C-26 -8 -25 21 -2 21 C32 21 30 -28 -8 -28 Q-29 -28 -51 -7 Q-71 14 -113 14Z',color);
  g.restore();
}

export function drawWhale(g, w, wash) {
  const phase = w.ph, lift = Math.sin(phase), tailY = -43 + 57*lift;
  g.save(); g.translate(w.x,w.y); g.scale(w.dir*w.len/1000,w.len/1000);
  g.globalAlpha = w.alpha; g.lineJoin = g.lineCap = 'round';
  g.rotate(.068 + .025*Math.sin(phase-.8));
  const mist = '#a3dad5', pearl = '#e7e5c8';
  // Far wing, seen below the pleats.
  g.save(); g.translate(271,113); g.rotate(.13*Math.sin(phase+.67));
  paint(g,'M-27 0 Q7 123 139 173 Q101 118 55 18Z','#245268','#649fa3');
  g.restore();

  // Flukes tilt independently of the slow swell of the back.
  g.save(); g.translate(952,tailY); g.rotate(-.25+.27*Math.cos(phase-.5));
  const tail = paint(g,'M-36 4 Q10 -2 22 -50 Q39 -124 147 -153 Q116 -124 112 -80 C109 -44 93 -15 61 -2 Q103 3 136 38 Q159 63 193 67 Q89 100 22 40 Q-7 12 -36 17Z','#326878',mist);
  g.save();g.clip(tail);g.drawImage(wash,-42,-156,346,290);g.restore();
  paint(g,'M-8 13 Q39 0 80 35 Q118 69 193 67 Q98 96 29 43 Q13 26 -8 13M25 -49 Q61 -112 147 -153 Q52 -124 25 -49','#7db7b6');
  paint(g,'M17 4 Q68 -8 84 -63 M33 12 Q71 8 112 42',null,'#bfe6d67a',2);
  g.restore();

  const spine = `M0 -13 C12 -91 149 -150 306 -132 C472 -114 554 -50 639 -39 Q672 -35 699 -49 Q683 -24 705 -19 C807 7 878 ${tailY+8} 957 ${tailY-6}`;
  const outline = spine + ` L964 ${tailY+19} C793 ${tailY+65} 731 146 407 182 C231 206 73 142 13 38 Q-3 11 0 -13Z`;
  const pigment=g.createLinearGradient(0,-137,0,174);
  pigment.addColorStop(0,'#578e9b');pigment.addColorStop(.32,'#276077');pigment.addColorStop(1,'#102d50');
  const body=paint(g,outline,pigment);
  g.save();g.clip(body);g.drawImage(wash,-5,-162,1010,370);
  paint(g,'M-14 -10 C101 1 165 101 344 109 Q530 126 790 41 Q690 139 466 199 L-15 235Z','#97c4bf');
  paint(g,'M-5 1 C102 23 169 113 340 123 Q503 138 690 82 Q460 248 90 186Z',pearl);
  g.globalAlpha=w.alpha*.37; g.drawImage(wash,0,10,733,203); g.globalAlpha=w.alpha;
  for(let i=0;i<7;i++) {
    const y=30+i*9;
    paint(g,`M${7+i*6} ${y} Q${235-i*17} ${182+i*13} ${565-i*24} ${128+i*15}`,null,'#34738293',2.7);
  }
  paint(g,'M0 -9 C76 1 126 52 194 61 Q221 64 234 50',null,'#102f47',5);
  // Broken pearl markings, clustered near the crown and thinning astern.
  for(let i=0;i<86;i++) {
    const u=(i*.61803)%1, x=24+u*635, y=-120+100*(u-.25)**2+65*Math.sin(i*41.7)**2;
    fleck(g,x,y,1.4+3.8*Math.sin(i*9.3)**4,'#cbefdd78');
  }
  scroll(g,424,-6,1.15,.07,'#9fd6cc91');
  scroll(g,514,32,.72,3.34,'#95d1bf88');
  paint(g,'M394 33 C451 79 539 58 588 34 Q635 12 728 26 Q659 25 596 46 C499 78 448 77 394 33','#93ccc771');
  for(let i=0;i<21;i++) {
    const x=266+i*25, y=46+36*Math.sin((x-302)*.009);
    fleck(g,x,y,2.3+1.6*Math.sin(i*.48),`rgba(235,241,198,${.45+.45*w.glow*Math.cos(phase*2-i*.4)**2})`);
  }
  g.restore();
  paint(g,spine,null,'#a0daddb5',3.2);
  paint(g,'M27 -52 Q111 -145 339 -127 Q185 -132 83 -75Z','#d4ede339');
  // The eye closes along an arc, not a change in the shape of the head.
  g.save();g.translate(225,25);g.scale(1,1-.94*Math.max(0,Math.cos(phase*.79))**80);
  fleck(g,0,0,12,'#153549');fleck(g,0,0,8.6,'#e3bc71');fleck(g,-1,0,6.8,'#081d35');fleck(g,-4,-3,2.6,'#fff8df');g.restore();
  paint(g,'M204 17 Q222 2 244 17 M206 36 Q220 50 245 36',null,'#acd3c5a3',2.2);
  // Humpback flipper: a broad root, scalloped leading edge and ivory tip.
  g.save();g.translate(313,101);g.rotate(.17*Math.sin(phase-.8));
  const wing=paint(g,'M0 7 C65 -20 116 54 185 110 Q227 148 314 165 Q255 194 183 176 Q145 166 130 151 Q111 150 99 136 Q79 133 66 112 Q48 109 40 87 Q16 76 0 7Z','#26576e');
  g.save();g.clip(wing);g.drawImage(wash,-8,-16,347,212);g.restore();
  paint(g,'M25 71 Q34 84 43 83 Q53 103 70 106 Q86 123 102 127 Q121 139 137 139 Q203 178 314 165 Q246 201 169 171 Q144 162 130 151 Q111 150 99 136 Q79 133 66 112 Q48 109 40 87Z','#bad6c7');
  paint(g,'M30 7 C125 27 154 141 314 165 M94 93 Q151 146 212 152',null,'#c9ebd681',2.5);
  g.restore();g.restore();
}
