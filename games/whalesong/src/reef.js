// The two halves of a row are read from the shore towards the well.
// Keep the stone sequence, not screen coordinates, so a colony can be
// re-grown on a different shore when the phone turns.
import { PAL } from './stones.js?v=b868c493';

const { sin, cos, PI, min, max } = Math;
const clamp = u => max(0, min(1, u));
const smooth = u => clamp(u) ** 2 * (3 - 2 * clamp(u));
const hue = (h, l, a = 1, s = 68) => `hsla(${h},${s}%,${l}%,${a})`;
const pearl = '#fff4c7';
const seasons = 8;

function line(g, color, width) {
  g.strokeStyle = color; g.lineWidth = width; g.stroke();
}
function dot(g, x, y, r, color, ry = r, tilt = 0) {
  g.fillStyle = color; g.beginPath(); g.ellipse(x, y, r, ry, tilt, 0, 2 * PI); g.fill();
}
function light(g, x, y, r, h, a) {
  const v = g.createRadialGradient(x, y, 0, x, y, r);
  v.addColorStop(0, hue(h, 83, a)); v.addColorStop(.35, hue(h, 62, a * .42)); v.addColorStop(1, hue(h, 55, 0));
  g.fillStyle = v; g.fillRect(x-r, y-r, 2*r, 2*r);
}
function stroke(g, d, ink, w, fill) {
  const p = new Path2D(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  g.lineWidth = w; g.strokeStyle = ink; g.stroke(p);
}

// Seven ways for a stone to flower. I: glass pipes, O: roe, T: a gorgonian,
// S and Z: opposing combs, J and L: opposite-handed trumpet sponges.
function polyp(g, k, scale) {
  const h = PAL[k].h, rim = hue(h, 83), wash = hue(h, 49, .75), ink = hue(h, 24);
  g.save(); g.scale(scale, scale);
  light(g, 0, -22, 38, h, .44);
  if (k === 1) {
    for (let j = -1; j <= 1; j++) {
      const x = j*7, y = -42 + Math.abs(j)*12 + j*4;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x, -8, x, y);
      line(g, wash, 5); line(g, rim, 1.25);
      dot(g, x, y, 2.5, pearl, 4);
    }
  } else if (k === 2) {
    for (const [x,y,r] of [[-6,-15,8],[6,-16,8],[0,-27,10]]) {
      dot(g, x,y,r,ink); line(g,rim,1.3);
      dot(g, x,y,r*.83,wash); dot(g,x-2,y-2,r*.53,pearl);
    }
  } else if (k === 3) {
    stroke(g, 'M0 0 Q-7 -20 -21 -24 Q0 -45 21 -24 Q7 -20 0 0', rim, 1, wash);
    for (let j=-4;j<=4;j++) {
      const x = j*5, y = -35 + j*j*.63;
      g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(x*.37,-22,x,y); line(g,rim,1);
      dot(g,x,y,1.6,pearl);
    }
  } else if (k === 4 || k === 5) {
    if (k === 5) g.scale(-1,1);
    stroke(g,'M0 0 C-24 -32 19 -17 6 -40',rim,2.2);
    for (let j=0;j<6;j++) {
      const x = 6*sin(j*.9-2), y = -8-j*5;
      dot(g,x-5,y-4,3.2,wash,8,-.82); line(g,rim,.85);
      dot(g,x+4,y-2,2,rim,6,.92);
    }
  } else {
    if (k === 6) g.scale(-1,1);
    stroke(g,'M-3 0 Q-3 -15 -8 -20 Q-12 -29 1 -39 Q0 -28 19 -27 Q9 -22 6 -16 L2 0',rim,1.4,wash);
    dot(g,9,-33,12,ink,4,.59); line(g,rim,2);
    for (let i=-1;i<=1;i++) {
      const x = 14+i*6, y = -42+i*3;
      g.beginPath(); g.moveTo(8+i*5,-32+i*3); g.quadraticCurveTo(x,y+6,x,y); line(g,rim,1);
      dot(g,x,y,2,pearl);
    }
  }
  g.restore();
}

// Draw a tapered folded ribbon between the two banks of a sampled curve.
// Tint the flutes individually, like the chambers in a sectioned shell.
function ribbon(g, points, h, unit, fluted) {
  const edge = (p, sign) => [p.x + sign*p.dx, p.y + sign*p.dy];
  g.beginPath();
  for (const p of points) g.lineTo(...edge(p, 1));
  for (let i=points.length-1;i>=0;i--) g.lineTo(...edge(points[i],-1));
  g.closePath(); g.fillStyle = '#0a1835'; g.fill();
  g.fillStyle = hue(h, 38, .63, 51); g.fill(); line(g,hue(h,75,.64),unit*.016);
  // Pools of pigment collect against the outside edge of each fold.
  g.save(); g.clip();
  for (let i=2;i<points.length;i+=3) {
    const p = points[i], s = sin(i*19.71);
    const radius = Math.hypot(p.dx,p.dy)*(.49+.35*cos(i*7));
    dot(g,...edge(p,s),radius,i%2 ? '#c7fff926' : '#11193b38',radius*1.6,s);
  }
  g.restore();
  for (let i=1;i<points.length;i++) {
    const a = points[i-1], b = points[i];
    g.beginPath(); g.moveTo(...edge(a,1)); g.lineTo(...edge(b,1));
    g.lineTo(b.x,b.y); g.lineTo(a.x,a.y); g.closePath();
    g.fillStyle = hue(h,76,.18+.12*sin(i*.49)+.09*sin(i*5)); g.fill();
    if (fluted && i%3===0) {
      g.beginPath(); g.moveTo(...edge(b,-.83)); g.quadraticCurveTo(a.x,a.y,...edge(b,.96));
      line(g,hue(h,86,.5),unit*.014);
    }
  }
  g.beginPath(); for (const p of points) g.lineTo(...edge(p,.7)); line(g,hue(h,83,.87),unit*.024);
}

// Lace between five ribs. The edges stretch at different rates as the
// membrane opens; sister ribs share their veins all the way to the foot.
function lace(g, kinds, h, r, age, twist) {
  const open = smooth(age/1.22);
  if (!open) return;
  g.save(); g.scale(r*open,r*open); g.rotate(.26*twist);
  const rib = (a,v) => {
    const length = 1.65 + .16*sin(5*a+twist) + .09*cos(7*a);
    return [length*v*sin(a*(.7+.45*open)) + .17*sin(v*5)*twist*v,
      -length*v*(.55+.55*cos(a))];
  };
  light(g,0,-1,2,h,.28);
  for (let j=0;j<4;j++) {
    const a = (j-2)*.52;
    g.beginPath(); g.moveTo(0,0);
    for (let i=0;i<=15;i++) g.lineTo(...rib(a+.52*i/15,1-.05*sin(i*PI/15)));
    g.closePath(); g.fillStyle=hue(h,43,.23); g.fill(); line(g,hue(h,81,.44),.014);
    for (let i=1;i<9;i++) {
      const v = i/9;
      g.beginPath(); g.moveTo(...rib(a,v));
      for (let s=0;s<6;s++) {
        const b = a+.52*s/6;
        g.quadraticCurveTo(...rib(b+.043,v-.086),...rib(b+.087,v));
      }
      line(g,hue(h,78,.49),.014);
    }
    for(let i=1;i<6;i++) {
      const b = a+.52*i/6;
      g.beginPath(); g.moveTo(...rib(a,.24)); g.quadraticCurveTo(...rib(b,.57),...rib(b,.98));
      line(g,hue(h,80,.55),.012);
      dot(g,...rib(b,.98),.021,pearl);
    }
  }
  kinds.forEach((k,j)=>{
    const a = (j-2)*.52, [x,y] = rib(a,1);
    g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(...rib(a,.46),x,y);
    line(g,hue(h,32),.065); line(g,hue(h,84),.022);
    g.save(); g.translate(x,y); g.rotate(a*.83);
    polyp(g,k,.015*smooth((age-.43-j*.074)/.55)); g.restore();
  });
  g.restore();
}

// A colony of bell-shaped floats on bowed threads.
function bells(g, kinds, h, r, age, twist) {
  g.save(); g.scale(r,r);
  kinds.forEach((k,i)=>{
    const u = smooth((age-i*.09)/.84);
    if (!u) return;
    const x = (i-2)*.63*u, y = (-1.1+.22*Math.abs(i-2)+.35*sin(i*4+twist))*u;
    g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(0,-.57*u,x,y-1.34*u,x,y);
    line(g,hue(h,39),.075); line(g,hue(h,79),.02);
    g.save(); g.translate(x,y); g.scale(u,u);
    const tint = PAL[k].h;
    light(g,0,.25,.84,tint,.7);
    stroke(g,'M0 0 Q.24 .14 .29 .53 Q0 .64 -.29 .53 Q-.24 .14 0 0',hue(tint,81),.022,hue(tint,39,.89));
    for (let j=-2;j<=2;j++) {
      g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(.09*j,.32,.105*j,.57); line(g,hue(tint,80),.018);
    }
    dot(g,0,.54,.26,pearl,.067); g.translate(0,.55); g.rotate(PI);
    polyp(g,k,.011*smooth((age-.45-i*.09)/.5)); g.restore();
  });
  g.restore();
}

function paintScroll(g, branch, age) {
  const {x,y,r,h,dir,root,kinds,twist,form} = branch;
  const stem = smooth(age/.78), coil = smooth((age-.46)/1.35);
  if (!stem) return;
  g.save(); g.translate(x,y); g.scale(dir,1); g.lineCap = 'round';
  const base = (root-x)*dir;
  const path = [];
  for (let i=0;i<=44;i++) {
    const u = i/44*stem, v = 1-u;
    const px = base*v*v*(1+2*u) - (form ? 0 : r*u*u*(1+2*v)) + r*twist*sin(u*PI*2)*v*1.55;
    const py = -y*v, width = r*((form ? .075 : .15) + v*v*.36 + .034*sin(u*9));
    path.push({x:px,y:py,dx:-width,dy:0});
  }
  ribbon(g,path,h,r,false);
  // The sheaths unfurl in succession, from the foot upwards.
  for (let i=3;i<path.length-4;i+=4) {
    const p = path[i], d = i%8===3 ? -1:1, length = r*(.33+.45*sin(i*.074))*stem;
    g.save(); g.translate(p.x,p.y); g.scale(length*d,length);
    stroke(g,'M0 0 Q.56 -.14 .72 -1 Q.13 -.82 0 0',hue(h,72,.6),.023,hue(h,41,.72));
    stroke(g,'M0 0 Q.42 -.49 .59 -.79',hue(h,78,.58),.017);
    g.restore();
  }
  if (form === 1) lace(g,kinds,h,r,age-.5,twist);
  else if (form === 2) bells(g,kinds,h,r,age-.5,twist);
  else if (coil) {
    const arc = u => {
      const a = PI+u*(9.65+twist), radius = r*(1-.93*u), w = r*(.18-.16*u);
      return {x:cos(a)*radius,y:sin(a)*radius,dx:w*cos(a),dy:w*sin(a),a};
    };
    ribbon(g,Array.from({length:112},(_,i)=>arc(i/111*coil)),h,r,true);
    for (let i=0;i<5;i++) {
      const u = .027+i*.073, open = smooth((age-.62-i*.13)/.64);
      if (u>coil || !open) continue;
      const p = arc(u);
      g.save(); g.translate(p.x+p.dx*.83,p.y+p.dy*.83); g.rotate(p.a+PI/2);
      polyp(g,kinds[i],r*(.017+.004*sin(i*2+twist))*open); g.restore();
    }
    const tip = arc(coil); light(g,tip.x,tip.y,r*.55,h,.85); dot(g,tip.x,tip.y,r*.079,pearl);
  }
  g.restore();
}

// A glass cuttlefish swims mantle first, stops to taste a new colony, then
// backs away. Its skirt ripples faster than the mantle contracts.
function cuttle(g, x, y, size, angle, t, h, reach) {
  g.save(); g.translate(x,y); g.rotate(angle); g.scale(size/100,size/100);
  const beat = sin(t*3), rim = hue(h,81), deep = hue(h,29), milk = '#fff2ca';
  light(g,0,-12,86,h,.38);
  for (const d of [-1,1]) {
    g.save(); g.scale(d,1);
    for (let j=0;j<3;j++) {
      const w = sin(t*2.5+j*1.7+d)*8;
      g.beginPath(); g.moveTo(6+j*4,9);
      g.bezierCurveTo(j*12,42, -8+w+j*16,48+reach*13, j*15+w,60-j*8+reach*23);
      line(g,deep,5-j); line(g,rim,2-j*.4);
    }
    const a = sin(t*2+d)*.45, end = 81+reach*29;
    g.beginPath(); g.moveTo(16,8); g.bezierCurveTo(57,39,0,49,30+a*19,end);
    line(g,rim,1.5); dot(g,30+a*19,end,2.7,milk,7,-.65);
    g.beginPath(); g.moveTo(0,-75);
    for(let i=0;i<=30;i++) {
      const u=i/30; g.lineTo((40+5*sin(u*14-t*6+d))*sin(PI*u)**.65,-75+83*u);
    }
    g.closePath();g.fillStyle=hue(h,58,.53);g.fill();line(g,rim,1.4);
    g.restore();
  }
  g.save(); g.scale(1+.055*beat,1-.046*beat);
  stroke(g,'M0 -80 C-20 -65 -40 -26 -20 0 Q0 16 20 0 C40 -26 20 -65 0 -80',rim,1.8,deep);
  for(let i=0;i<8;i++) {
    const w = 23*sin(.36+i*.29), v = -66+i*7;
    g.beginPath(); g.moveTo(-w,v); g.quadraticCurveTo(0,v+19+beat*4,w,v);
    line(g,hue(h,77,.56+.36*sin(i-t*3)),3.7);
    dot(g,0,v+7,1.9,milk);
  }
  g.restore();
  dot(g,0,4,22,deep,13); line(g,rim,1.3);
  for (const d of [-1,1]) {
    dot(g,d*16,5,8,milk,6.7); dot(g,d*16-1,6,5,'#05122b',4);
    dot(g,d*16-3,4,1.35,'white');
  }
  g.restore();
}

// Each new fork occupies a different stretch of water. Upright phones have
// room for a climbing colony; on the broad bank it fans out over the ruins.
const broad = [[.77,.39,.165],[.23,.37,.177],[.53,.23,.15],[.85,.64,.114],
  [.1,.62,.108],[.38,.45,.104],[.66,.58,.092],[.31,.23,.09]];
const narrow = [[.55,.22,.32],[.34,.38,.28],[.59,.51,.28],[.38,.14,.22],
  [.35,.66,.27],[.58,.77,.23],[.58,.32,.2],[.34,.55,.19]];

export function createReef() {
  let history = [], banks = [], layout, ratio, cover, expanded = false;
  let visitor = null;
  function rebuild(reuse = false) {
    const {W,H,bx,cs,land,surf,floor} = layout;
    const width = expanded ? W*.5 : cover ? min(.255*W,H*.53) : bx-.62*cs;
    const height = expanded ? min(floor-surf, H*(land ? .52 : .47)) : floor-surf;
    const upright = width < height*.45;
    // Keep every row in the save. On the gallery page frame the most
    // recent growth in separate patches with a channel of open water.
    const rows = cover ? [] : expanded ? history.slice(-3) : history;
    banks = [0,1].map(side => {
      const branches = rows.map(({row,n,born},i) => {
        const previous = reuse && banks[side].branches.find(b=>b.n===n);
        if (previous) return previous;
        const kinds = Array.from(row,Number);
        if (side) kinds.reverse();
        kinds.length = 5;
        const seed = kinds.reduce((s,k)=>s*8+k,0)+n*73;
        const slot = n%seasons;
        const patches = [[.17,.23,.105],[.8,.13,.08],[.47,.4,.133]];
        const [fx,fy,fr] = expanded ? patches[rows.length-1-i] : (upright?narrow:broad)[slot];
        const dir = (slot+side)%2 ? -1 : 1;
        // Later growth follows the second and fifth stones on this bank.
        const form = slot < 3 ? slot : (slot+kinds[1]+kinds[4])%3;
        const x = width*(fx+.03*sin(seed));
        const y = -height*(fy+.023*cos(seed*3)+(land && !expanded && !upright ? .044 : 0));
        const r = min(width,height)*fr*(.95+.1*sin(seed*2))*(upright && !expanded ? 1.16 : 1);
        const h = PAL[kinds[2]].h;
        return {x,y,r,h,dir,form,root:x-dir*r*(form ? .48 : .84),twist:sin(seed)*.81,kinds,born,n};
      });
      return {branches,width,height,side,upright};
    });
  }
  function drawBank(g, bank, t, song) {
    const {W,floor} = layout;
    const {side,width,height,branches,upright} = bank;
    g.save(); g.translate(side ? W : 0,floor); g.scale(side ? -1 : 1,1);
    g.beginPath();
    g.rect(0,-height,expanded ? W : cover ? width*1.52 : width+layout.cs*.62, height+2);
    g.clip();
    for (let i=0;i<branches.length;i++) {
      const b = branches[i], age = t-b.born, depth = branches.length-1-i;
      if (age<=0) continue;
      g.save();
      g.globalAlpha = expanded ? .9 - depth*.14 : .8*max(.18,1-depth*.2);
      g.transform(1,0,(upright ? .013 : .023)*sin(t*.76+b.n+side),1,0,0);
      if (age<1.85) paintScroll(g,b,age);
      else {
        // Cache only the occupied strip. The stem still sways as a whole.
        if (!b.sprite) {
          const cv = document.createElement('canvas');
          b.left = b.x-2.5*b.r; b.top = b.y-3.18*b.r;
          cv.width = Math.ceil(5*b.r*ratio); cv.height = Math.ceil(-b.top*ratio);
          const c = cv.getContext('2d'); c.scale(ratio,ratio); c.translate(-b.left,-b.top);
          paintScroll(c,b,2); b.sprite = cv;
          cv.addEventListener('contextrestored', () => { b.sprite = null; });
        }
        g.drawImage(b.sprite,b.left,b.top,b.sprite.width/ratio,b.sprite.height/ratio);
      }
      const beat = .5+.5*sin(t*2+i+side);
      light(g,b.x,b.y,b.r*(1.55+song),b.h,(.12+.22*beat+.58*song)*smooth(age));
      g.restore();
    }
    const last = branches[branches.length-1];
    if (last && (!side || branches.length>=2)) {
      const age = t-last.born, v = t*.63+side*3;
      const interest = smooth(age/2.6)*smooth((7-age)/3);
      const size = min(width*.42,height*.105)*(side ? .74 : 1);
      const drift = upright ? .5+.14*sin(v) : expanded ? .64+.19*sin(v*.71) : .777+.085*sin(v*.71);
      let x = width*drift*(1-interest)+last.x*interest;
      let y = max(-height+size,(-height*((expanded ? .78 : .72)+.085*cos(v)))*(1-interest)+(last.y-last.r*1.55-size*.89)*interest);
      if (expanded && visitor && visitor.side===side) {
        const elapsed = t-visitor.t;
        const swim = smooth(elapsed/1.25)*smooth((4.8-elapsed)/2);
        x += (visitor.x-x)*swim;
        y += (max(-height+size,visitor.y-size*.82)-y)*swim;
        light(g,visitor.x,visitor.y,size*.56,last.h,swim*.79);
      }
      const arrival = t-branches[side].born;
      g.globalAlpha = smooth(arrival/1.3)*(.9+.1*interest);
      cuttle(g,x,y,size,.22*sin(v*1.5)+.35*cos(v)*(1-interest),t+side*2,last.h,interest);
    }
    g.restore();
  }
  return {
    get count() { return history.length; },
    expand(on) { if (expanded !== on) { visitor = null; expanded = on; rebuild(); } },
    visit(x,y,t) {
      const side = x > layout.W/2 && history.length>1 ? 1 : 0;
      visitor = {side,x:side ? layout.W-x : x,y:y-layout.floor,t};
    },
    crown(side,n) {
      const b = banks[side].branches.find(branch=>branch.n===n);
      return b && {x:side ? layout.W-b.x : b.x, y:layout.floor+b.y};
    },
    resize(L,dpr,title) {
      if (layout?.W !== L.W || layout?.floor !== L.floor || cover !== title) visitor=null;
      layout=L; cover=title;
      // Limit the footprint of all sixteen tall strips on larger displays.
      ratio=min(dpr,1200/L.H);
      // Rebuild sprites even at the same size, keeping history and growth times.
      rebuild();
    },
    restore(rows,lines) {
      const valid = Array.isArray(rows) && lines>0 ? rows.slice(-min(seasons,lines)).filter(row=>typeof row==='string' && /^[1-7]{10}$/.test(row)) : [];
      history = valid.map((row,i)=>({row,n:lines-valid.length+i,born:-20}));
      if (layout) rebuild();
    },
    save() { return history.map(b=>b.row); },
    grow(rows,n,t) {
      rows.forEach((row,i)=>history.push({row,n:n+i,born:t+i*.36}));
      history = history.slice(-seasons); rebuild(true);
    },
    draw(g,t,song) { for(const bank of banks) drawBank(g,bank,t,song); },
  };
}
