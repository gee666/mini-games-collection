// A night garden, painted once per resize. Only insects and starlight move.
export function createRoom(cloth, dust) {
  const g = cloth.getContext('2d'), d = dust.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let w, h, seed, last = 0, wonAt = 0;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const tau = Math.PI * 2;
  const stars = [];
  function oval(x, y, a, b, col, angle = 0) {
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, angle, 0, tau); g.fill();
  }
  function line(col, weight = 1) { g.lineWidth = weight; g.strokeStyle = col; g.stroke(); }
  function wash(x, y, size, ink) {
    const grad = g.createRadialGradient(x, y, 0, x, y, size);
    grad.addColorStop(0, ink); grad.addColorStop(1, ink.slice(0, 7) + '00');
    g.fillStyle = grad; g.fillRect(x-size,y-size,size*2,size*2);
  }
  function leaf(x, y, a, len, ink) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(len, len);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(.17,-.25,.72,-.26,1,-.06); g.quadraticCurveTo(.45,.29,0,0);
    g.fillStyle = ink; g.fill();
    g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(.3,-.06,.86,-.06); line('#c7e5bc69',.014);
    g.restore();
  }
  // Fronds follow a curling stem. Each pair fans out at a different angle.
  function frond(x, y, angle, size, dark) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(size,size);
    const ink = dark ? ['#10333b','#174147','#10303b'] : ['#30716d','#356864','#50827a'];
    const stem = dark ? '#376663' : '#85a692';
    g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(-.15,-.52,.22,-1); line(stem,.007);
    for (let i=0; i<8; i++) {
      const t = .12+i*.104, px = .52*t*t-.30*t, py = -1.04*t+.04*t*t;
      for (const side of [-1,1]) {
        const a = t-.45-Math.PI/2 + side*(1.02-.48*t);
        const len = (.29-.15*t)*(.7+.55*rand());
        if (rand() < .13) {
          const bx = px+Math.cos(a)*len*.6, by = py+Math.sin(a)*len*.6;
          g.beginPath(); g.moveTo(px,py); g.lineTo(bx,by); line(stem,.004);
          oval(bx,by,.022,.025,'#d79a62'); oval(bx-.005,by-.01,.009,.009,'#ffe8ab');
        } else leaf(px,py,a,len,ink[Math.floor(rand()*3)]);
      }
    }
    g.beginPath(); g.moveTo(.22,-1);
    for (let a=0; a<10; a+=.15) {
      const r=.087*(1-a/11); g.lineTo(.292-r*Math.cos(a+.55),-.952-r*Math.sin(a+.55));
    }
    line(stem,.007); g.restore();
  }
  function paint() {
    seed = 971; stars.length = 0;
    w = innerWidth; h = innerHeight;
    const s = Math.min(devicePixelRatio, 2);
    for (const c of [cloth,dust]) { c.width = w*s; c.height = h*s; c.getContext('2d').scale(s,s); }
    g.fillStyle = '#102937'; g.fillRect(0,0,w,h);
    wash(w*.48,h*.15,w*.73,'#367479b0');
    wash(w*.55,h*.8,w*.6,'#13404ed0');
    for(let i=0;i<380;i++) wash(rand()*w,rand()*h,15+rand()*130,rand()<.5?'#8fb89c0b':'#050f2712');
    for(let i=0;i<Math.min(430,w*h/1800);i++) {
      const x=rand()*w,y=rand()*h,r=.3+rand()**3*1.6;
      oval(x,y,r,r,'#fae8bb77');
      if(r>1.45) stars.push({x,y,t:rand()*tau});
    }
    for(let i=0;i<4;i++) {
      const y=h*(.54+i*.095);
      g.beginPath(); g.moveTo(-1,h); g.lineTo(-1,y);
      g.bezierCurveTo(w*.32,y-h*.15,w*.57,h*1.11,w+1,y-h*.09);
      g.lineTo(w+1,h); g.closePath(); g.fillStyle=['#21545780','#1e494ecc','#133944','#0d2632'][i]; g.fill();
    }
    const u = Math.min(w*.22,h*.32,310);
    for (const flip of [false,true]) {
      g.save(); if(flip) { g.translate(w,0); g.scale(-1,1); }
      for(let i=0;i<7;i++) frond(-u*.10,h*(.28+i*.14),.2+rand()*.47,u*(.6+rand()*.62),true);
      frond(-u*.08,h*.02,2.18,u*.97,false);
      frond(u*.02,-u*.16,1.54,u*1.38,true);
      frond(-u*.12,h,.03,u*1.45,false);
      frond(-u*.04,h+.12*u,.63,u*1.14,false);
      frond(0,h+.3*u,.14,u*1.4,true);
      frond(.08*u,h+.21*u,.86,u*.92,true);
      g.restore();
    }
    light(performance.now());
  }
  // Paired cream wings with a rust eyespot, folding on the upstroke.
  function moth(x,y,t,r) {
    d.save(); d.translate(x,y); d.rotate(.35*Math.sin(t)); d.scale(r,r);
    for(const sign of [-1,1]) {
      d.save(); d.scale(sign*(.63+.35*Math.sin(t*9)),1);
      d.beginPath(); d.moveTo(0,0); d.quadraticCurveTo(.35,-.9,1,-.87); d.quadraticCurveTo(1,.04,.45,.06); d.quadraticCurveTo(.87,.8,.28,.7); d.lineTo(0,.1);
      d.fillStyle='#ffe7a6'; d.fill(); d.beginPath(); d.arc(.61,-.39,.12,0,tau); d.fillStyle='#b87146'; d.fill(); d.restore();
    }
    d.restore();
  }
  function light(now) {
    const t=now/1000;
    d.clearRect(0,0,w,h);
    const won=document.body.classList.contains('won'), playing=document.body.classList.contains('playing');
    if(!won) wonAt=0; else if(!wonAt) wonAt=t;
    for(const p of stars) {
      const x=p.x+12*Math.sin(p.t+t*.36),y=p.y+18*Math.cos(t*.23+p.t);
      if (playing && x>w*.11 && x<w*.89) continue;
      const r=1+Math.sin(p.t+t*1.3);
      d.globalAlpha=r*.44; d.fillStyle='#ffe6a6'; d.beginPath(); d.arc(x,y,r,0,tau); d.fill();
      d.globalAlpha=r*.055; d.beginPath(); d.arc(x,y,r*4,0,tau); d.fill();
    }
    d.globalAlpha=1;
    if(!playing) moth(w*.08+Math.sin(.7*t)*w*.045,h*(.63+.09*Math.cos(t*.48)),t,10);
    if(won) for(let i=0;i<13;i++) {
      const a=(t-wonAt-i*.09)/3.2;
      if(a>0 && a<1) moth(w*(.5+Math.sin(i*4)*(.23+a*.28)),h*(.77-a+.06*Math.sin(i+t*4)),t+i,6+i%7);
    }
  }
  function frame(now) {
    if(now-last>40) { light(now); last=now; }
    requestAnimationFrame(frame);
  }
  addEventListener('resize',paint); paint();
  if(!still.matches) requestAnimationFrame(frame);
}
