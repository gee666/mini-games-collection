// A petal lifts out of the carving on a new stone. Its wings and the next
// whorl of the flower use the same pigment. Only the best rank is permanent.
import { kind, glow, spiral, TAU } from './glyphs.js?v=b8463963';

const gold = '#ffdf91', cream = '#fff6cf', ink = '#103040';
function smooth(x) {
  x = Math.min(1, Math.max(0, x));
  return x*x*(3-2*x);
}
const mix = (a,b,u) => a+(b-a)*u;
const pigment = rank => `rgb(${kind(rank).glow})`;
const paint = new Map();
function shape(g, d, fill, line, width = 1) {
  if (!paint.has(d)) paint.set(d, new Path2D(d));
  const path = paint.get(d);
  if (fill) { g.fillStyle = fill; g.fill(path); }
  if (line) { g.lineWidth = width; g.strokeStyle = line; g.stroke(path); }
}
function pearl(g,x,y,r,col) {
  g.fillStyle = col; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill();
}

// Anchor the stem in the corner spiral, or on the puffin's rock sideways.
function site(L) {
  const {bx,by,m,H,S,hor} = L;
  if (L.portrait) return {x:bx-.23*m,y:by-.26*m,dir:1,
    scale:Math.min(S*.229, (by-m-hor)*1.18, 114)/100};
  const side = bx-m, bird = Math.min(side*.34, H*.22, 138);
  return {x:side*.54-bird*.51,y:H*.908,dir:-1,scale:Math.min(side*.385,H*.208,126)/100};
}

function stem(g,x,y,t,rank) {
  // Trailing tip of a frond curls back into the slab's spiral.
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(51,-10,3,y+14,x,y);
  for (const [width,col] of [[5,ink],[2.6,'#9acaa1'],[.85,gold]]) {
    g.lineWidth=width; g.strokeStyle=col; g.stroke();
  }
  for (const sign of [-1,1]) {
    g.save(); g.translate(18,-18); g.scale(sign,1);
    g.rotate(.06*Math.sin(t*1.3+sign) + (sign<0 ? -.48 : .28));
    shape(g,'M0 0Q6 -28 34 -31Q21 -26 15 -10Q9 1 0 0',sign<0?'#438984':'#337772','#8dd5b6',1.2);
    shape(g,'M0 0Q6 -28 34 -31Q15 -25 0 0','#81bc91');
    shape(g,'M0 0Q14 -24 28 -28M8 -12L9 -21M13 -17L20 -21',null,'#cce1ac',.9);
    g.restore();
  }
  g.save(); g.translate(5,-5); g.rotate(.035*Math.sin(t));
  shape(g,'M0 0C20 -13 35 1 62 -17',null,'#99c39e',1.5);
  g.strokeStyle = '#ded599'; spiral(g,-3,-1,7.5,1.45,.3); g.stroke();
  for (let i=0;i<5;i++) {
    g.save(); g.translate(25+i*8,-6-i*i*.37); g.rotate(-.07+i*.18);
    const s = 1-i*.11; g.scale(s,s);
    shape(g,'M0 0Q-5 -10 2 -17Q9 -8 0 0',i%2?'#569b8b':'#9dc99f',ink,.65);
    shape(g,'M0 0Q3 -7 2 -14',null,'#e6db98'); g.restore();
  }
  g.restore();
  // The little pendant seeds retain the colours of earlier stones.
  for (let i=0;i<3;i++) {
    const s = smooth(rank-3-i*2); if (!s) break;
    g.save(); g.translate(46+i*7,-13-i*1.25); g.rotate(.43+i*.45+.09*Math.sin(t*1.9+i)); g.scale(s,s);
    shape(g,'M0 0Q-4 -8 0 -18',null,'#d2d596',1.5);
    pearl(g,0,-18,4,ink); pearl(g,0,-18,3.1,pigment(3+i*2)); pearl(g,-1,-19,1.15,cream);
    g.restore();
  }
}

function blossom(g, rank, open, t) {
  const col = pigment(rank), petals = rank+1;
  const r = (27+rank*.98) * open;
  g.save(); g.rotate(Math.sin(t*.86)*.065+(1-open)*.6);
  if (rank===1) {
    // A folded lantern before the first merge.
    g.scale(open,open); g.rotate(.32);
    shape(g,'M0 16C-24 9 -18 -12 0 -26C18 -12 24 9 0 16',gold,ink,1.6);
    shape(g,'M0 13Q-16 3 0 -24Q14 2 0 13',cream);
    for (const sign of [1,-1]) {
      g.scale(sign,1);
      shape(g,'M0 20Q-23 14 -21 -8Q-4 0 0 20','#599f90',ink,1.8);
      shape(g,'M0 20L-21 -8Q-5 0 0 20','#b4e2b0');
    }
    g.restore(); return;
  }
  for(let i=0;i<petals;i++) {
    g.save(); g.rotate(TAU*(i+.5)/petals);
    const length = r * (1+.046*Math.sin(t*1.4+i*2.1));
    g.scale(length/32,length/32);
    if (rank>=6) {
      shape(g,'M0 0Q-5 -14 0 -28',null,gold,1.15);
      pearl(g,0,-28,1.85,cream);
    } else {
      shape(g,'M0 0Q-14 -12 0 -24Q14 -12 0 0','#559a88','#b1dfbd',1);
      shape(g,'M0 -5V-22',null,'#d3dfa5');
    }
    g.restore();
  }
  for(let i=0;i<petals;i++) {
    g.save(); g.rotate(TAU*i/petals + .08*Math.sin(t+i)*(1-open));
    const length = r * (1+.05*Math.sin(t*1.4+i*2.1));
    g.scale(length/32*Math.min(1.52,8/petals),length/32);
    const cup = rank===2 || rank===4 || rank===5 || rank===8;
    shape(g,cup ? 'M0 1C-5 -3 -16 -16 -9 -27Q-5 -33 0 -30Q6 -33 9 -27C16 -16 5 -3 0 1' :
      'M0 1C-4 -4 -16 -16 -5 -27L0 -33L5 -27C16 -16 4 -4 0 1',col,ink,1.35);
    shape(g,'M0 0Q-17 -19 0 -32Q-7 -21 0 0','#fffde99c');
    shape(g,'M0 0Q14 -15 4 -26Q8 -16 0 -10M0 1Q-10 -8 0 -20Q10 -8 0 1','#153b546e');
    shape(g,'M0 -6Q-3 -13 0 -23',null,cream,1.2);
    pearl(g,0,-25,2.2,'#18435591'); pearl(g,0,-25,1.38,cream); g.restore();
  }
  g.restore();
}

function flower(g,rank,old,age,t,away) {
  const open = smooth(age/1.18), pulse = age<1.55 ? Math.sin(Math.PI*smooth(age/1.55)) : 0;
  const growth = mix(old,rank,open);
  const x = 36+2.4*Math.sin(t*1.12)+pulse*3, y = -55-12*smooth((growth-1)/6)-2*Math.cos(t*.96)-5*pulse;
  stem(g,x,y,t,growth);
  g.translate(x,y);
  glow(g,kind(rank).glow,0,0,77+pulse*35,.45+.35*pulse+.12*Math.sin(t*2));
  const size = 1-away*.38;
  if (old===rank) blossom(g,rank,size+.15*pulse,t);
  else {
    if (open<1) blossom(g,old,1-open,t);
    if (open>0) blossom(g,rank,open*(size+.19*pulse),t);
  }
  // A tiny copy of the moon waxes in the flower's eye.
  const heart = (8.8+growth*.42)*smooth((growth-1)*2);
  if (heart>0) {
    pearl(g,0,0,heart+1.3,ink); pearl(g,0,0,heart,gold); pearl(g,0,0,heart*.85,ink);
    const phase = Math.min(1,growth/11), r = heart*.69;
    g.fillStyle=cream; g.beginPath(); g.arc(0,0,r,-TAU/4,TAU/4);
    g.ellipse(0,0,r*Math.abs(1-2*phase),r,0,TAU/4,-TAU/4,phase<.5); g.fill();
  }
  if (pulse) {
    glow(g,[255,224,141],0,0,42,pulse*.94);
    for(let j=0;j<9;j++) {
      const a = j*TAU/9+open*.55, d = (34+8*Math.sin(j))*smooth(age/1.55)+14;
      pearl(g,d*Math.cos(a),d*Math.sin(a),pulse*(1.4+j%3*.55),cream);
    }
  }
  return [x,y];
}

function moth(g,x,y,angle,r,rank,t) {
  g.save(); g.translate(x,y); g.rotate(angle); g.scale(r/32,r/32);
  glow(g,kind(rank).glow,0,0,66,.75);
  const flap = .23+.77*(.5+.5*Math.cos(18*t+1.8*Math.sin(3*t)))**.56;
  for (const sign of [-1,1]) {
    g.save(); g.scale(sign*flap,1);
    shape(g,'M1 1Q24 -8 18 10C14 21 8 19 17 31Q-1 20 1 1',pigment(rank),ink,1.4);
    shape(g,'M1 1C4 -16 25 -21 33 -22Q29 10 1 5Z',pigment(rank),ink,1.6);
    shape(g,'M1 1Q11 -18 33 -22Q10 -6 1 1M1 4Q11 14 16 5Q13 20 1 4',cream);
    shape(g,'M2 4Q20 6 29 -13M1 -6Q2 -15 10 -18',null,gold,1.6);
    pearl(g,17,-5,5.6,ink); pearl(g,18,-6,3.5,gold); pearl(g,19,-7,2,cream);
    g.restore();
  }
  shape(g,'M0 -9Q6 -7 0 14Q-6 -7 0 -9',gold,ink,1.15); pearl(g,0,-7,2.7,cream); g.restore();
}

// Follow a seam between stones while crossing the board. Only spread the
// wings fully over the cove. Recompute from cell coordinates after rotation.
function journey(L,flight,u,x,y,s) {
  const {cell,gap,pad,bx,by,m,portrait} = L;
  const j = flight.at;
  const lift = Math.sin(u*Math.PI), wave = Math.sin(u*TAU)*lift;
  if (j==null) {
    const reach = portrait ? Math.min(L.W*.52, s*4.2) : (bx-m-x)*.8;
    const high = portrait ? Math.min(y*.53,s*1.75) : L.H*.34;
    return [x+reach*lift**2+s*.36*wave,y-high*lift**.76+s*.43*wave];
  }
  const sx = bx+pad+(j%4)*(cell+gap), sy = by+pad+Math.floor(j/4)*(cell+gap);
  const climb = smooth(u/.54), arc = smooth((u-.43)/.57);
  const flutter = Math.sin(u*TAU*3)*cell*.052*lift, tip = cell*(.16-.21*smooth(u/.18));
  const ax = portrait ? sx+tip+flutter : mix(sx+tip,bx-m-s*.41,climb);
  const ay = portrait ? mix(sy+tip,by-m-Math.max(74,s*.98),climb) : sy+tip+flutter;
  const bow = Math.sin(arc*Math.PI)*s;
  // Curl inwards when taking off from the leftmost column. Sideways,
  // descend beside the rim before banking under the score.
  if (portrait) return [mix(ax,x,arc)+bow*(j%4===0 ? .79 : -.31),mix(ay,y,arc)-bow*.73];
  const bank = smooth((arc-.25)/.75);
  return [mix(ax,x,bank),mix(ay,y,arc)-bow*(j<8 ? .15 : .82)];
}

export function moonflower(initial) {
  let rank=initial, old=rank, opened=-10, centre=null;
  const flights=[];
  return {
    grow(at,next,t) {
      // A visit can finish after the next stone is made. It carries no
      // rank change, so it can never turn the flower back a stage.
      flights.push({at,rank:next,start:t,duration:1.95});
    },
    visit(x,y,t) {
      if (!centre || flights.length || Math.hypot(x-centre.x,y-centre.y)>centre.radius) return false;
      flights.push({rank,start:t,duration:2.65}); return true;
    },
    draw(g,L,t) {
      let away=0;
      for (let i=0;i<flights.length;) {
        const f=flights[i], age=t-f.start;
        if (age<f.duration) {
          if (f.at==null) away=smooth(age/.35)*smooth((f.duration-age)/.38);
          i++; continue;
        }
        flights.splice(i,1);
        if (f.at==null && (f.rank!==rank || flights.length)) continue;
        old=rank; rank=f.rank; opened=f.start+f.duration;
      }
      const siteHere=site(L), {dir,scale} = siteHere, s=100*scale;
      g.save(); g.translate(siteHere.x,siteHere.y); g.scale(dir*scale,scale);
      if (!L.portrait) glow(g,[4,23,38],36,-55,99,.96);
      const [dx,dy]=flower(g,rank,old,t-opened,t,away); g.restore();
      const x=siteHere.x+dx*dir*scale,y=siteHere.y+dy*scale;
      centre={x,y,radius:Math.max(23,s*.38)};
      for(const f of flights) {
        const u=(t-f.start)/f.duration;
        const point = a=>journey(L,f,a,x,y,s);
        const [px,py]=point(u),[qx,qy]=point(Math.max(0,u-.018));
        const spread = f.at==null ? 1 : smooth((u-.43)/.21);
        const r=mix(L.cell*.15,Math.min(36,s*.355),spread)*smooth(u/.11)*smooth((1-u)/.13);
        for(let i=1;i<8 && u>i*.014;i++) {
          const [a,b]=point(u-i*.014); pearl(g,a,b,r*.078*(1-i/8),i%2 ? cream : pigment(f.rank));
        }
        if (r>.1) moth(g,px,py,Math.atan2(px-qx,qy-py),r,f.rank,t);
      }
    },
  };
}
