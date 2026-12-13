import { artwork } from './artwork.js?v=284237ff';
import { createCrown } from './crown.js?v=284237ff';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = artwork();
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}

const glowCache = new Map();
export function glowSprite(color) {
  let c = glowCache.get(color);
  if (c) return c;
  c = canvas(64, 64);
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.globalAlpha = 1; g.fillRect(0, 0, 64, 64);
  // the gradient ends in transparent black, which dims the edge; fade the alpha instead
  g.globalCompositeOperation = 'destination-in';
  const a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(0.2, 'rgba(0,0,0,.55)'); a.addColorStop(0.55, 'rgba(0,0,0,.14)'); a.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64);
  glowCache.set(color, c);
  return c;
}

// Twilight in the hills. Cache the washes and pen work at screen resolution.
// Keep the moving lights and the white hart between the washes and the foxes.
export function createForest() {
  let E, scene, house, moon;
  const flies = [];
  const crown = createCrown(glowSprite);
  const gold = '#ffdc91';
  function oval(g,x,y,a,b,color,angle=0) {
    g.fillStyle=color; g.beginPath(); g.ellipse(x,y,a,b,angle,0,TAU); g.fill();
  }
  function pen(g,d,c,width=1) {
    g.lineWidth=width; g.strokeStyle=c; g.stroke(new Path2D(d));
  }
  function fill(g,d,c) {g.fillStyle=c; g.fill(new Path2D(d));}
  function fir(g,x,y,h,color) {
    g.save(); g.translate(x,y); g.scale(h/100,h/100);
    fill(g,'M-2 0L-3 -17Q-12 -14 -24 -20Q-15 -26 -10 -41Q-15 -38 -20 -42Q-11 -49 -7 -60L-14 -60Q-4 -74 0 -100Q4 -75 14 -60L7 -60Q10 -51 20 -42L10 -41Q14 -28 24 -20Q11 -15 3 -17L2 0Z',color);
    pen(g,'M0 -10V-71M-13 -28L0 -39 11 -32M-10 -47L0 -55 8 -51','#b9d8ba30',.85);
    g.restore();
  }
  function cottage(g,x,y,s) {
    house={x:x+s*.46,y:y-1.08*s,s};
    g.save(); g.translate(x,y); g.scale(s/100,s/100);
    fill(g,'M-76 0V-37L0 -97L76 -35V0Z','#70434a');
    fill(g,'M-74 -38L0 -91L0 0H-74Z','#af6150');
    fill(g,'M38 -50V-108H55V-41Z','#422b42');
    fill(g,'M-96 -26Q-41 -60 0 -114Q39 -60 96 -26L50 -35L0 -84L-59 -28Z','#242842');
    pen(g,'M-96 -26Q-41 -60 0 -114Q39 -60 96 -26','#db8863',4);
    fill(g,'M-20 0V-21A20 20 0 0 1 20 -21V0Z','#382a41');
    for(const x of [-47,47,0]){
      const y=x===0?-56:-23;
      oval(g,x,y,12,12,'#442739'); oval(g,x,y,9,9,gold);
      pen(g,`M${x-10} ${y}h20M${x} ${y-10}v20`,'#9e5034',2);
    }
    oval(g,10,-14,2,2,gold);
    g.restore();
  }
  function layout(e, restoring = false) {
    if (restoring) glowCache.clear();
    E=e;
    const {w,h,dpr,hz,u,board,wide,title}=E;
    const r=rng(7843), unit=Math.min(w,h), edge=wide?board.x:w*.26;
    scene=canvas(w*dpr,h*dpr);
    const g=scene.getContext('2d');
    g.scale(dpr,dpr);
    const sky=g.createLinearGradient(0,0,0,hz);
    ['#151936','#29355b','#516487','#cb8d91','#ffcc93'].forEach((c,i)=>sky.addColorStop([0,.38,.65,.86,1][i],c));
    g.fillStyle=sky; g.fillRect(0,0,w,h);
    for(let i=0;i<600;i++) {
      const y=r()*hz;
      oval(g,w*r(),y,r()*unit*.25+5,r()*unit*.06+2,r()<.5?'#f4bec309':'#36204c0a');
    }
    for(let i=0;i<w*h/3200;i++){
      const x=r()*w,y=r()*hz*.82,a=.35+r()**5*1.45;
      oval(g,x,y,a,a,'#ffe6b9ab');
      if(a>1.35) oval(g,x,y,.45,a*3,gold);
    }
    moon=null;
    if(!title){
      const x=wide?w-board.x*.5:w*.43;
      const y=wide?Math.max((E.stack?158:116)+h*.105,hz*.36):Math.max(24,(board.y-89)*.5);
      const a=Math.min(edge*.18,y*.47,h*.06);
      moon={x,y,r:a};
      g.save(); g.translate(x,y);
      for(const k of [1.28,1.44,1.93,2.65]) {
        g.strokeStyle='#ffe5ba47';g.lineWidth=.8;
        g.beginPath();g.arc(0,0,a*k,0,TAU);g.stroke();
      }
      g.shadowColor=gold;g.shadowBlur=a*.7;
      oval(g,0,0,a,a,'#ffe9b9');
      g.restore();
    }
    for(let i=0;i<14;i++){
      const x=r()*w,y=(.44+r()*.45)*hz,a=unit*(.04+r()*.19);
      oval(g,x,y,a,a*.047,'#ffc5a535');
      oval(g,x-a*.23,y-a*.035,a*.42,a*.083,'#ffccaf21');
    }
    // Folded paper ridges and their contour lines.
    for(let j=0;j<5;j++){
      const base=hz*(.77+j*.06);
      const color=['#7d6582','#59577a','#334762','#204557','#163946'][j];
      const ridge=x=>base+unit*(.045*Math.cos(x/unit*6+j*3)+.028*Math.sin(x/unit*11+j));
      g.beginPath();g.moveTo(0,h);
      for(let x=0;x<=w+4;x+=4)g.lineTo(x,ridge(x));
      g.lineTo(w,h);g.fillStyle=color;g.fill();
      for(let z=1;z<4;z++){
        g.beginPath();for(let x=0;x<=w+4;x+=4)g.lineTo(x,ridge(x)+z*unit*.012);
        g.strokeStyle='#e3b29424';g.lineWidth=.8;g.stroke();
      }
      if(j>=1)for(let x=0;x<w;x+=unit*.012)fir(g,x,ridge(x)+4,unit*(.01+r()**2*.027*j),color);
    }
    // On short screens the winter moon sits low over the hills.
    if(wide&&moon&&moon.y+moon.r>hz*.68){
      const {x,y,r:a}=moon;
      g.save();g.shadowColor=gold;g.shadowBlur=a*.7;
      oval(g,x,y,a,a,'#ffe9b9');g.restore();
    }
    for(const sign of [-1,1]){
      g.save();if(sign===1){g.translate(w,0);g.scale(-1,1)}
      for(let i=0;i<8;i++){
        const x=r()*edge*.8, ht=unit*(.12+r()*.27);
        const cap=wide&&sign===1&&Math.abs(x-edge*.5)<edge*.23?hz*1.07-moon.y-moon.r*1.48:ht;
        fir(g,x,hz*1.07,Math.min(ht,cap),'#163344');
      }
      // Crooked trunk with curling boughs and pendant leaves.
      const a=Math.min(unit*.42,edge);
      g.scale(a/100,hz/220);
      fill(g,'M-5 230Q6 188 7 100L-5 0H30Q7 73 15 125Q17 183 24 230Z','#111f35');
      pen(g,'M16 206Q4 84 18 3M18 181Q7 69 22 0','#53718170',.9);
      fill(g,'M-4 0H125Q44 9 23 47L0 88Z','#122238');
      pen(g,'M5 92Q24 22 74 24C99 25 91 2 76 13C69 20 81 24 82 18','#18273e',2);
      g.scale(1,Math.min(1,a*3.25/hz));
      for(let i=0;i<170;i++){
        const x=r()*140,y=r()*65*Math.pow(1-x/140,2);
        oval(g,x,y,2+r()*2,4+r()*5,['#13283e','#204254','#215261','#182941'][i%4],r()*2-1);
      }
      for(let j=0;j<5;j++){
        const x=24+j*14,b=11+r()*45;
        pen(g,`M${x} 0q-4 ${b/2} 0 ${b}`,'#b79665',.55);
        for(let i=0;i<4;i++)oval(g,x-2+(i%2?2:-2),b-i*4,1.5,4,'#538276',i%2?.55:-.55);
        oval(g,x,b+6,1.6,2.4,gold);
      }
      g.restore();
    }
    const floor=wide?hz*1.07:title?hz+unit*.04:hz;
    const homeX=wide?w-edge*.48:w*.76;
    cottage(g,homeX,floor,Math.min(edge*.34,unit*.15,(h-floor)*.48));
    const lawn=g.createLinearGradient(0,floor,0,h);
    lawn.addColorStop(0,'#316d65');lawn.addColorStop(.44,'#194857');lawn.addColorStop(1,'#0d2136');
    g.fillStyle=lawn;g.beginPath();g.moveTo(0,h);g.lineTo(0,floor-6);
    g.quadraticCurveTo(w*.43,floor+22,w,floor-12);g.lineTo(w,h);g.fill();
    // Lamplight on the path down the slope.
    const walk=h-floor;
    g.save();g.translate(homeX,floor);g.scale(house.s/100,walk/100);
    fill(g,'M-5 0C-97 18 105 12 35 27C-28 41 -124 40 -290 100H-175C-125 49 74 44 69 24C66 11 -59 15 5 0','#e8d89126');
    pen(g,'M-2 2C-72 16 97 14 42 28C-8 41 -155 58 -197 81','#eece845c',.7);
    g.restore();
    for(let i=0;i<1100;i++){
      const y=floor+5+r()*walk;
      oval(g,w*r(),y,unit*r()**3*.09+1,r()*walk*.025,i%3?'#90d3a40e':'#07162c19',.065*Math.sin(y/15));
    }
    for(let i=0;i<w*.23;i++){
      const x=r()*w,y=floor+9+r()*walk,a=(.004+r()*.021)*unit;
      pen(g,`M${x} ${y}q-1 -${a*.44} ${a*.33} -${a}`,'#95cb9c72',.65);
      oval(g,x-a*.11,y-a*.5,a*.12,a*.37,'#72bda464',-.56);
      if(i%4===0)oval(g,x+a*.33,y-a,1.1,1.8,i%8?'#ffcb80':'#fff3bf',.64);
    }
    for(const side of [-1,1]) {
      g.save();if(side>0){g.translate(w,0);g.scale(-1,1)}
      g.translate(0,h);g.scale(unit/420,unit/420);
      for(let i=0;i<40;i++){
        const x=r()*150,y=-r()*60*(1-x/180);
        oval(g,x,y,10,26,['#091d30','#133444','#194253'][i%3],r()*2);
      }
      // Maidenhair ferns with still unopened tips.
      for(let i=0;i<9;i++){
        const x=7+i*16+r()*8, a=(.73+r()*.48)*(1-x/194);
        g.save();g.translate(x,4);g.rotate(r()*.86-.34);g.scale(a,a);
        const c=['#348077','#2b6568','#498d7d'][i%3];
        pen(g,'M0 0C-39 -69 18 -65 6 -91C-1 -107 -22 -92 -10 -83Q-4 -79 -4 -88',c,2.7);
        pen(g,'M-2 0C-38 -67 15 -66 5 -91Q1 -100 -8 -96','#b0cf93aa',1);
        for(let j=0;j<11;j++){
          const v=j/11, x=-14*Math.sin(v*4.1)-3, y=-8-j*5.95;
          g.save();g.translate(x,y);g.rotate(.85*v-.43);g.scale((j%2?1:-1)*(1-v*.53),1-v*.35);
          fill(g,'M0 0Q-6 -14 -27 -13Q-23 -1 0 0',c);
          pen(g,'M0 0Q-9 -5 -20 -10','#c9dba177',.8);g.restore();
        }
        g.restore();
      }
      for(let i=0;i<7;i++){
        const x=14+i*17+r()*11, a=(32+r()*51)*(1-x/165);
        pen(g,`M${x-10} 0q-2 -${a*.64} 10 -${a}`,'#8c9b66',1);
        for(let j=0;j<3;j++){
          const xx=x-j*4, yy=-a+j*6;
          oval(g,xx,yy,3.8-j*.55,5-j*.75,i%3?'#d97843':'#eda850',.56);
          oval(g,xx-.9,yy-1.8,1.2,1.9,'#ffe7a6',.48);
        }
      }
      g.restore();
    }
  }
  function release(x,y,col) {
    flies.push({x,y,col,age:x==null?3:0,p:Math.random()*TAU});
    if(flies.length>46)flies.shift();
  }
  function drawBack(g,t,palette,showCrown=true){
    const {w,h,hz}=E;
    g.drawImage(scene,0,0,w,h);
    if(!E.title && showCrown) crown.draw(g,t,E,moon,palette);
    // Puffs curl into the evening sky.
    const {x,y,s}=house;
    for(let i=0;i<18;i++){
      const z=(t*.12+i/18)%1;
      oval(g,x+s*(.45*z+.13*Math.sin(z*10)),y-z*s*1.4,s*(.04+.16*z),s*(.04+.14*z),'rgba(255,220,198,'+(.16*(1-z))+')');
    }
    g.save(); g.globalCompositeOperation='lighter';
    g.globalAlpha=.28+.07*Math.sin(t*3);
    g.drawImage(glowSprite('#ff8e37'),x-s*1.55,y-s*.34,2.2*s,2.2*s);
    g.restore();
  }
  function drawFront(g,t,dt){
    const {w,h,hz,board:b,title}=E;
    g.save(); g.globalCompositeOperation='lighter';
    for(let i=-30;i<flies.length;i++){
      const f=flies[i],p=f?f.p:i*24.71,k=f?Math.min(1,(f.age+=dt)/2):1;
      let x=w*(.5+.48*Math.sin(p))+15*Math.sin(t*.51+p*3),y=hz*(.86+.19*Math.cos(p*2.5))+10*Math.cos(t*.89+p);
      if(!title && x>b.x-8 && x<b.x+b.s+8 && y<b.y+b.s+8) {
        if(E.wide) x=Math.sin(p)>0?b.x*.7:w-b.x*.7;
        else y=b.y+b.s+(h-b.y-b.s)*(.48+.37*Math.sin(p+t*.27));
      }
      if(k<1){x=lerp(f.x,x,k)+20*Math.sin(k*TAU);y=lerp(f.y,y,k)-36*Math.sin(k*Math.PI)}
      const size=8+4*Math.sin(p+2*t);
      g.globalAlpha=.51+.28*Math.sin(t*1.6+p);
      g.drawImage(glowSprite(f?f.col:gold),x-size,y-size,2*size,2*size);
    }
    g.restore();
  }
  const {remember, awaken, saveCrown, restoreCrown} = crown;
  return {
    layout, drawBack, drawFront, release, remember, awaken, saveCrown, restoreCrown,
    reset(){ flies.length=0; restoreCrown(); },
    get moon(){ return moon; }
  };
}
