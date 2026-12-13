// The lantern fish. A fixed plate of overlapping inked scales sits between
// two fans of moving silk. Each filament shares a root with the next one.
const tau = Math.PI * 2;
const gold = '#ffe6a2';
function oval(c, x,y,a,b,color, angle=0) {
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);c.fill();
}
function pen(c, path, fill, line, width=1) {
  const p=new Path2D(path);
  if(fill) { c.fillStyle=fill; c.fill(p); }
  if(line) { c.strokeStyle=line;c.lineWidth=width;c.stroke(p); }
  return p;
}
function curl(c,x,y,r,angle,dir) {
  c.beginPath();
  for(let i=0;i<=94;i++) {
    const u=i/94, a=angle+dir*u*11.7;
    c.lineTo(x+Math.cos(a)*r*u,y+Math.sin(a)*r*u);
  }
  c.strokeStyle='#ffefbfbd';c.lineWidth=1.45;c.stroke();
}
function plate() {
  const cv=document.createElement('canvas');cv.width=930;cv.height=420;
  const c=cv.getContext('2d');c.scale(4,4);c.translate(133,53);
  const g=c.createLinearGradient(-10,-44,0,44);
  for(const [f,col] of [[0,'#fff4bf'],[.25,'#f9ba65'],[.62,'#c4714c'],[.91,'#f5ba72'],[1,'#ffebb3']]) g.addColorStop(f,col);
  const shape=pen(c,'M-121 -5 C-104 -20 -90 -36 -43 -40 C12 -45 43 -9 78 -7 Q91 0 77 8 C34 13 21 43 -42 41 Q-91 40 -115 9 L-110 5 Q-119 3 -121 -5Z',g,gold,1.6);
  c.save();c.clip(shape);
  let seed=109;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<360;i++) oval(c,rnd()*204-120,rnd()*88-44,1+rnd()*19,1+rnd()*7,i%2?'#ffe7a717':'#7d25230d',rnd());
  for(let i=10;i>=0;i--) for(let j=-3;j<=3;j++) {
    const s=1-.048*i, x=-54+i*14+Math.abs(j)*-4, y=(j+(i%2)*.5)*16*s;
    c.save();c.translate(x,y);c.scale(s,s);
    const ink=['#c6573370','#ffc15c84','#f9cc8560','#85493178','#ffefb485'];
    pen(c,'M-4 -9 Q14 -10 15 0 Q12 10 -4 9',ink[Math.floor(rnd()*5)],'#ffe7a597',1.05);
    pen(c,'M1 -5 Q14 -1 3 5 Q9 0 1 -5','#fff4c363');
    if(rnd()<.2) oval(c,4,0,1.4,1.4,gold);
    c.restore();
  }
  pen(c,'M-108 -17 Q-65 -46 -1 -31 Q-23 -45 -68 -45Z','#fff1b99a');
  pen(c,'M-125 6 Q-58 56 39 13 L49 53H-109Z','#fff5cb9a');
  pen(c,'M-85 -36 C-44 -44 -42 14 -79 23 C-50 33 -27 3 -39 -19 Q-48 -48 -85 -36','#a74636a8',gold,1.1);
  curl(c,-55,-10,16,-.2,-1);curl(c,-67,5,9,1.1,1);
  for(let i=0;i<7300;i++) {
    c.fillStyle=i%2?'#fff6c039':'#68352f29';c.fillRect(rnd()*207-120,rnd()*88-44,.35+rnd(),.7);
  }
  c.restore();
  oval(c,-88,-7,10,10,'#fff2bd');oval(c,-89,-7,7.4,7.4,'#382a3c');
  oval(c,-92,-10,2.8,2.8,'#fff8d0');oval(c,-86,-4,1,1,'#e9b893');
  for(let i=0;i<7;i++)oval(c,-102+i*4,4+Math.sin(i*.48)*5,1,1,'#fff9cb');
  pen(c,'M-117 -2Q-114 -5 -111 -5M-112 5Q-104 7 -99 4',null,'#763a38',1.5);
  return cv;
}

// A cubic rib running from root to tip. The two lobes flex out of phase.
function fan(c,t,x,y,span,side,spread,ink,count) {
  c.save();c.translate(x,y);c.scale(span,side*span);
  const bend=Math.sin(t)*11, wave=Math.cos(t*.87)*17;
  const ribs=[];
  for(let j=0;j<=count;j++) {
    const u=j/count, d=spread*(1-u), v=Math.sin(u*3.14);
    const tipX=146-78*u+12*Math.sin(u*9+t), tipY=wave+d*1.17+v*9;
    ribs.push([26, bend+d*.13, 54+u*18, d*1.55+bend*1.3, tipX, tipY]);
  }
  c.beginPath();c.moveTo(0,-2);c.bezierCurveTo(...ribs[0]);
  for(const rib of ribs) c.lineTo(rib[4],rib[5]);
  const [a,b,d,e]=ribs[count];c.bezierCurveTo(d,e,a,b,0,-2);
  const wash=c.createLinearGradient(0,0,146,0);wash.addColorStop(0,ink);wash.addColorStop(.55,'#f7ab5f98');wash.addColorStop(1,'#ffe8bf33');
  c.fillStyle=wash;c.fill();
  for(let i=0;i<=count;i++) {
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(...ribs[i]);
    c.strokeStyle=i===0||i===count?'#ffe6acdc':'#ffe9b260';c.lineWidth=i===0?1.9:1;c.stroke();
  }
  c.restore();
}

export function lanternFish() {
  const body=plate();
  return function fish(c,x,y,size,t,tilt) {
    c.save();c.translate(x,y);c.scale(size/350,size/350);c.rotate(tilt);
    c.translate(-31,0);
    const glow=c.createRadialGradient(-27,0,16,-27,0,145);
    glow.addColorStop(0,'#ffc44b4e');glow.addColorStop(1,'#ffaf5300');
    c.fillStyle=glow;c.fillRect(-175,-145,295,290);
    const wave=t*1.85;
    // Long feelers and water threads; their tips carry little beads of light.
    for(let j=0;j<5;j++) {
      const dy=(j-2)*28+Math.sin(wave+j)*12, ex=238+Math.cos(j*7+t)*26;
      c.beginPath();c.moveTo(-70,4);c.bezierCurveTo(85,dy*2,93,-dy*.84,ex,dy);
      c.strokeStyle='#ffe8a296';c.lineWidth=1.1;c.stroke();oval(c,ex,dy,2,2,gold);
    }
    c.save();c.translate(71,0);c.rotate(.21*Math.sin(wave));
    fan(c,wave,0,0,1,-1,58,'#d2784d',15);
    fan(c,wave+2,0,0,.95,1,54,'#d87847',13);c.restore();
    fan(c,wave-.7,-61,-30,.79,-1,34,'#d77b43',16);
    fan(c,wave+1,-27,34,.52,1,44,'#b76049',10);
    c.drawImage(body,-133,-53,232.5,105);
    c.save(); c.translate(-52,11);c.rotate(.26+.18*Math.sin(wave));
    fan(c,wave,0,0,.67,1,37,'#fbcc7f',13); c.restore();
    for(let j=0;j<2;j++) {
      c.beginPath();c.moveTo(-110,4);c.bezierCurveTo(-127,28,-82,42+j*8,-39,53+12*Math.sin(wave*.7+j));
      c.strokeStyle=gold;c.lineWidth=1.2;c.stroke();
    }
    c.restore();
  };
}
