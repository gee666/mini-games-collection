// The hart carries four seasons of moths. Keep the lines, not screen positions:
// even a flight in progress can turn with the phone.
import { col, row, N, WILD } from './rules.js?v=284237ff';

const { sin, cos, PI } = Math, tau = 2 * PI;
const mix = (a,b,u) => a+(b-a)*u;
function ease(u) {
  u = Math.max(0,Math.min(1,u));
  return u*u*(3-2*u);
}
const paths = new Map();
function shape(d) {
  if (!paths.has(d)) paths.set(d,new Path2D(d));
  return paths.get(d);
}
function ink(g,d,c,width=0) {
  if (width) { g.lineWidth=width; g.strokeStyle=c; g.stroke(shape(d)); }
  else { g.fillStyle=c; g.fill(shape(d)); }
}
function oval(g,x,y,w,h,c,r=0) {
  g.beginPath(); g.ellipse(x,y,w,h,r,0,tau); g.fillStyle=c; g.fill();
}
const ivory='#fff8d4', amber='#fed688', jade='#499793', blue='#123549';
// Points in the coordinate system of the skull, from old wood to new.
const tines=[[-100,-52],[-58,-57],[-25,-66],[11,-54]];

export function hart(g,t,bow,flowers,pal,breath) {
  const milk='#ddf6df', shade='#80cabb';
  g.lineJoin='round'; g.lineCap='round';
  // The far legs disappear into the blue of the hill.
  ink(g,'M-61 -68Q-34 -63 -41 -41L-36 -27 -44 -4 -39 -1 -49 -1 -43 -26 -57 -43Z M22 -65L37 -57 31 -36 19 -6 23 -1H14L24 -36Z',jade);
  ink(g,'M-61 -64Q-80 -78 -87 -94Q-64 -93 -61 -75Z',milk);
  ink(g,'M-82 -90Q-66 -81 -64 -69',amber,2);
  // Near hock and fetlock.
  ink(g,'M-68 -70Q-75 -56 -64 -42L-68 -29 -74 -5 -69 -1H-79L-75 -31 -78 -52Q-83 -81 -65 -85L-43 -81Z',shade);
  ink(g,'M34 -65L47 -61 44 -37 47 -6 53 0H42L39 -34 33 -44Z',milk);
  ink(g,'M-79 -4L-69 -1H-79ZM42 -4L53 0H42ZM15 -5L23 -1H14Z',amber);
  g.save();g.translate(0,breath);
  ink(g,'M-78 -60C-85 -91 -60 -95 -30 -89Q2 -84 21 -96L49 -87Q61 -45 23 -42Q-16 -47 -35 -54Q-54 -58 -65 -40Z',shade);
  ink(g,'M-78 -66C-78 -92 -55 -94 -30 -89Q7 -84 24 -98L48 -89Q32 -61 10 -60C-24 -57 -48 -90 -78 -66Z',milk);
  ink(g,'M-77 -71C-65 -103 -22 -79 13 -93',ivory,2.1);
  ink(g,'M-68 -46C-80 -93 -28 -87 -38 -65C-46 -50 -64 -66 -53 -73Q-45 -77 -45 -69M-31 -76Q-6 -52 20 -70M-35 -70Q-4 -45 24 -65',jade,1.6);
  for(let i=0;i<9;i++) oval(g,-34+i*6,-82+4*sin(i*.53),1.4,1.4,ivory);
  // Neck and crown pivot together as the moth touches down.
  g.translate(28,-78); g.rotate(bow);
  ink(g,'M-30 -9C7 -11 11 -33 22 -54L43 -46C23 -32 39 6 8 33L9 20 0 29Q8 10 -30 -9Z',milk);
  ink(g,'M-31 -9Q9 -9 22 -54Q12 -17 18 -12L23 -18Q20 -1 7 5Z',shade);
  ink(g,'M5 -20Q8 -8 2 -3M14 -28Q11 -8 19 -5L14 2',jade,1.25);
  g.translate(32,-48);
  ink(g,'M-4 -3C-28 -45 -79 -6 -100 -52C-72 -21 -26 -52 0 -10Z',amber);
  ink(g,'M-4 -6C-10 -30 28 -26 11 -54C40 -21 1 -28 3 -2Z',ivory);
  ink(g,'M0 -3C-6 -29 -33 -36 -25 -66M-39 -30C-61 -31 -60 -45 -58 -57M-68 -29Q-84 -41 -78 -61M-21 -29C-40 -52 -22 -63 -38 -70M-54 -33C-46 -39 -47 -50 -54 -46Q-58 -42 -53 -40M-4 -16Q-6 -40 1 -44',ivory,2.7);
  ink(g,'M-79 -54C-82 -82 -114 -73 -107 -58C-100 -46 -91 -61 -98 -63M-38 -34C-87 -14 -54 1 -53 -15Q-54 -21 -60 -16M6 -22Q33 -29 32 -44',amber,1.65);
  // Velvet ears, small flick out of phase with the blink.
  g.save(); g.rotate(.15*sin(t*2)+.42*Math.pow(Math.max(0,sin(t*3)),18));
  ink(g,'M2 -1Q6 -16 21 -22Q20 -7 2 -1Z',shade);
  ink(g,'M-2 -2Q-18 -18 -37 -16Q-21 5 -2 2Z',ivory);
  ink(g,'M-4 0L-29 -12Q-22 0 -4 0Z',jade); g.restore();
  ink(g,'M-12 7Q-9 -18 13 -7L27 6 42 10Q42 21 29 21L8 17 -4 23Z',ivory);
  ink(g,'M-10 4Q-6 17 29 21L8 17 -4 23Z',shade);
  ink(g,'M33 10Q37 16 41 15L44 10Z',blue);
  ink(g,'M3 1Q9 8 17 3Q12 13 3 1Z',blue);
  oval(g,11,5,3.25,3.8*(1-Math.pow(Math.max(0,cos(t*1.43)),110)),blue);
  oval(g,12,4,1,1,ivory);
  ink(g,'M-6 3L-2 -5 1 3 -2 9Z',amber);
  for(const {slot,beams,u} of flowers) {
    const [x,y]=tines[slot];
    g.save();g.translate(x,y);g.scale(u,u);g.rotate(.14*sin(t*2+slot));
    for(let i=0;i<5;i++) {
      const p=pal[beams[i%beams.length].kind];
      g.rotate(tau/5);
      ink(g,'M0 0Q-10 -6 0 -18Q10 -6 0 0',i%2?p.light:p.base);
      ink(g,'M0 0V-13',ivory,1.4);
    }
    oval(g,0,0,4,4,ivory);g.restore();
  }
  g.restore();
}

export function moth(g,x,y,s,t,p,tilt) {
  g.save(); g.translate(x,y);g.rotate(tilt);g.scale(s,s);
  ink(g,'M0 -5Q1 -13 6 -14M0 -5Q-1 -13 -6 -14',ivory,.8);
  for(const side of [-1,1]) {
    g.save();g.scale(side*(.64+.35*cos(t*10)),1);
    ink(g,'M0 0Q19 -8 13 9Q9 19 22 26Q8 25 6 12Q0 11 0 0',p.base);
    ink(g,'M0 3Q-1 -14 24 -18Q23 8 0 3',p.light);
    ink(g,'M1 2Q8 -10 21 -15Q16 2 1 2',p.glow);
    ink(g,'M0 0Q7 3 13 8M1 0Q14 -1 23 -16',ivory,1);
    oval(g,12,-6,3.6,3.6,p.deep); oval(g,13,-7,1.9,1.9,ivory);g.restore();
  }
  oval(g,0,0,1.8,9,ivory);g.restore();
}

// The long axis of each loop is parallel to its line. Short and long clears
// leave different numbers of seed pearls along the two strands of silk.
export function silk(g,point,u,p,size,count) {
  g.save();g.globalCompositeOperation='lighter';
  for(const side of [-1,1]) {
    g.beginPath();
    for(let j=0;j<=40;j++) {
      const f=j/40, a=u-.32*f;
      if(a<0) break;
      const [x,y]=point(a), r=side*size*5*sin(f*PI)*sin(f*8+u*16);
      g.lineTo(x+r,y-r);
      if(side>0 && j%5===0 && j/5<count) {
        g.fillStyle=p.light; const w=size*(3-1.8*f);
        g.fillRect(x+r-w/2,y-r-w/2,w,w);
      }
    }
    g.strokeStyle=side>0?p.glow:p.light;g.globalAlpha*=.63;
    g.lineWidth=Math.max(.65,size*1.34);g.stroke();
  }
  g.restore();
}

export function createCrown(glowSprite) {
  let history=[];
  function remember(beams) {
    const slot=history.length%4;
    const flight={slot,beams,at:Infinity};
    if(history.length===8) history.splice(0,4);
    history.push(flight);
    return flight;
  }
  function saveCrown() { return history.map(f=>f.beams); }
  function restoreCrown(saved) {
    history=[];
    if(!Array.isArray(saved)) return;
    const cell=i=>Number.isInteger(i)&&i>=0&&i<N*N;
    for(const beams of saved.slice(-8)) {
      if(Array.isArray(beams)&&beams.length&&beams.every(b=>b&&cell(b.a)&&cell(b.b)&&Number.isInteger(b.kind)&&b.kind>=1&&b.kind<=WILD)) remember(beams).at=-Infinity;
    }
  }
  function awaken(flight,t) { flight.at=t; }
  function draw(g,t,E,moon,pal) {
    if(!history.length || history[0].at>t) return;
    const {w,h,wide,board:b,hz}=E, gap=h-b.y-b.s, edge=wide?b.x:w;
    const ground=wide?hz*1.14:b.y+b.s+gap*.515;
    const scale=wide?Math.min((ground-E.statsBottom-3)/212,edge*.0042):Math.min(gap*.00237,w*.00194);
    if(scale<=0) return;
    const first=ease((t-history[0].at)/1.7);
    const x=edge*(wide?.435:.292)-scale*42*(1-first);
    const y=ground+scale*12*(1-first);
    const flowers=[], flights=[];
    let nod=0, current=history[0].beams[0].kind;
    for(let i=0;i<history.length;i++) {
      const f=history[i], age=t-f.at;
      if(age<0) continue;
      const k=f.beams[0].kind;
      current=k;
      const last=history[i+3-f.slot];
      const release=last?t-last.at-5.1-.23*f.slot:-Infinity;
      const u=ease((age-3.4)/.78)*(1-ease(release/.55));
      if(u>0) flowers.push({slot:f.slot,beams:f.beams,u});
      nod+=ease((age-2.85)/.91)-ease((age-3.76)/1.05);
      if(age<4.2) f.beams.forEach((beam,j)=>flights.push({beam,slot:f.slot,j,age}));
      if(release>0) flights.push({beam:f.beams[0],slot:f.slot,j:0,age:release,out:true,old:i<4&&history.length===8});
    }
    const bow=.04*sin(t*1.32)+.19*Math.min(1,nod), breath=1.45*sin(t*1.9);
    function glow(x,y,r,c,a) {
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=a;
      g.drawImage(glowSprite(c),x-r,y-r,2*r,2*r);g.restore();
    }
    g.save();g.globalAlpha=first;
    glow(x,y-scale*94,scale*214,pal[current].glow,.55);
    g.save();g.translate(x,y);g.scale(scale,scale);
    oval(g,0,0,103,6,'#09263883');
    hart(g,t,bow,flowers,pal,breath);g.restore();g.restore();
    for(const {beam,slot,j,age,out,old} of flights) {
      const [tx,ty]=tines[slot], dx=tx+32,dy=ty-48;
      const tipX=x+scale*(28+dx*cos(bow)-dy*sin(bow));
      const tipY=y+scale*(breath-78+dx*sin(bow)+dy*cos(bow));
      const a=slot*PI/2+.22*sin(.48*t), orbit=moon.r*1.63;
      const mx=moon.x+orbit*cos(a), my=moon.y+orbit*sin(a);
      const p=pal[beam.kind];
      if(out && age>4.6) {
        if(!old) {
          // Each moth becomes a small enamel clasp on the lunar halo.
          g.save(); g.translate(moon.x,moon.y); g.rotate(a);
          g.scale(orbit/40,orbit/40);
          ink(g,'M28 -28Q43 -15 40 0Q37 17 28 28M28 -28Q37 -14 40 0Q43 15 28 28',p.glow,.87);
          ink(g,'M40 -10Q41 -3 47 0Q41 3 40 10Q39 3 33 0Q39 -3 40 -10',p.base);
          ink(g,'M40 -6L43 0 40 6 37 0Z',p.light);
          oval(g,36,18,1.45,1.45,ivory);g.restore();
          glow(mx,my,moon.r*.76,p.glow,.66);
        }
        continue;
      }
      const dc=col(beam.b)-col(beam.a),dr=row(beam.b)-row(beam.a);
      const count=Math.max(Math.abs(dc),Math.abs(dr))+1;
      const angle=Math.atan2(dr,dc), u=Math.min(1,age/(out?4.6:3.8));
      const size=Math.max(.41,scale*1.56)*(out?.75:j?.78:1)*(1+(count-5)*.09);
      const startX=wide?edge:edge*(.21+.075*(col(beam.a)+col(beam.b))/2);
      const startY=wide?ground-80*scale:b.y+b.s;
      const midX=wide?edge*.65:w*.62, midY=ground-scale*87;
      function point(v) {
        if(out) {
          // Fan down over the grass first, then disappear behind the slate.
          // On the far side the flock gathers around the moon.
          const sweep=ease(v/.42), cross=ease((v-.38)/.41), land=ease((v-.77)/.23);
          const middle=wide?edge*.77:w*.76;
          const start=mix(tipX,middle,sweep);
          const end=wide?w-edge*.93:mx;
          const arch=ground-scale*(90+49*cos(tau*v*2+slot*1.43));
          const px=mix(mix(start,end,cross),mx,land);
          const py=mix(mix(tipY,arch,ease(v/.19)),my+moon.r*1.2,cross);
          return [px+scale*35*sin(v*11+slot)*sin(PI*v),mix(py,my,land)];
        }
        const q=ease(v*2.35), r=ease((v-.54)/.46), amp=sin(PI*v);
        const turn=tau*(v*1.32+j*.32)+slot*.8;
        const l=cos(turn)*amp, m=sin(turn)*amp*scale*46;
        const px=mix(mix(startX,midX,q),tipX,r)+l*cos(angle)*(wide?edge*.255:w*.235)-m*sin(angle);
        const py=mix(mix(startY,midY,q),tipY,r)+l*sin(angle)*scale*76+m*cos(angle);
        return [px,py];
      }
      const [px,py]=point(u);
      g.save();g.globalAlpha=ease(age/.33)*(1-ease((age-(out?4.12:3.65))/.48));
      silk(g,point,u,p,size,count);
      glow(px,py,size*90,p.glow,.65);
      moth(g,px,py,size,t+j,p,.48*sin(u*9+slot));g.restore();
    }
  }
  return {draw,remember,saveCrown,restoreCrown,awaken};
}
