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
  const c = document.createElement('canvas');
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
// Only the foxes, drifting lights, sparks and chimney smoke change each frame.
export function createForest() {
  let E, scene, house, moon;
  const flies = [];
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
  function layout(e) {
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
      const y=wide?Math.max(E.stack?177:143,hz*.36):Math.max(24,(board.y-89)*.5);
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
    for(const sign of [-1,1]){
      g.save();if(sign===1){g.translate(w,0);g.scale(-1,1)}
      for(let i=0;i<8;i++)fir(g,r()*edge*.8,hz*1.07,unit*(.12+r()*.27),'#163344');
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
    lawn.addColorStop(0,'#2c6361');lawn.addColorStop(1,'#0f2435');
    g.fillStyle=lawn;g.beginPath();g.moveTo(0,h);g.lineTo(0,floor-6);
    g.quadraticCurveTo(w*.43,floor+22,w,floor-12);g.lineTo(w,h);g.fill();
    for(let i=0;i<620;i++)oval(g,w*r(),floor+r()*(h-floor),unit*r()*.1,r()*5,i%3?'#95d4920c':'#031b320f');
    for(let i=0;i<w*.8;i++) {
      const x=r()*w,y=floor+10+r()*(h-floor),a=(.003+r()*.013)*unit;
      for(const d of [-.7,0,.7])oval(g,x-d*a*.6,y,a*.13,a*.67,'#7eb38845',d);
      if(i%9===0)oval(g,x,y-a,1.4,1.6,i%2?'#f8b16a':'#fee5b3');
    }
    for(const side of [-1,1]) {
      g.save();if(side>0){g.translate(w,0);g.scale(-1,1)}
      g.translate(0,h);g.scale(unit/420,unit/420);
      for(let i=0;i<44;i++){
        const x=r()*155,y=-r()*94*(1-x/180);
        oval(g,x,y,10,27,['#122639','#133444','#194253'][i%3],r()*2);
      }
      for(let j=0;j<14;j++){
        const x=r()*158,a=r()*85*(1-x/190)+12;
        pen(g,`M${x} 0q-12 -${a/2} 0 -${a}`,'#679487',1.3);
        for(let i=0;i<6;i++)oval(g,x-5+(i%2?6:-6),-a*.8+i*a*.13,3.6,9,i%2?'#386459':'#568575',i%2?.96:-.96);
        for(let i=0;i<5;i++)oval(g,x+Math.cos(i*TAU/5)*4,-a+Math.sin(i*TAU/5)*4,3,3,j%3?'#ef925d':'#ffd99b');
        oval(g,x,-a,2,2,'#ffe9ad');
      }
      g.restore();
    }
  }
  function release(x,y,col) {
    flies.push({x,y,col,age:x==null?3:0,p:Math.random()*TAU});
    if(flies.length>46)flies.shift();
  }
  function drawBack(g,t,dt){
    const {w,h,hz}=E;
    g.drawImage(scene,0,0,w,h);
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
  return {layout,drawBack,drawFront,release,reset(){flies.length=0},get moon(){return moon}};
}
