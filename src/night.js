// A fixed sky behind the gallery. Paint the light and the moon once per
// resize. The smaller canvas carries the moving stars and falling sparks.
export function night(canvas) {
  const sky = document.createElement('canvas');
  sky.style.cssText = 'width:100%;height:100%;display:block';
  canvas.before(sky);
  const c = sky.getContext('2d'), ink = canvas.getContext('2d');
  let w, h, stars;
  const tau = Math.PI * 2;
  function wash(x, y, r, tint) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0,tint); g.addColorStop(1,tint.slice(0,7)+'00');
    c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
  }
  function size() {
    const d = Math.min(devicePixelRatio, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    sky.width = w*d; sky.height = h*d; c.scale(d,d);
    canvas.width = w; canvas.height = h;
    let seed = 137;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const head = document.querySelector('header').offsetHeight;
    const x = (w < 740 ? .112 : .136)*w, y = head*(w<740?.24:.31), r = Math.min(w*.043,head*.16);
    wash(x,y,r*6,'#97a4ce39'); wash(x,y,r*2.3,'#fff0c642');
    wash(w*.8,h*.76,w*.46,'#77578252');
    // Transparent rings, hand ruled in broken arcs.
    c.lineWidth=.8;
    for (const m of [1.31,1.48,2.15,3.2]) {
      c.strokeStyle='#f6e4b342'; c.beginPath(); c.arc(x,y,r*m,m,m+tau-.18*m); c.stroke();
    }
    c.save(); c.translate(x,y); c.rotate(-.56);
    c.beginPath(); c.arc(0,0,r,0,tau); c.clip();
    c.fillStyle='#fce6b3'; c.fillRect(-r,-r,2*r,2*r);
    for (let i=0;i<42;i++) wash((random()*2-1)*r,(random()*2-1)*r,r*(.1+random()*.6),i%2?'#fffbe457':'#b3967229');
    c.globalCompositeOperation='destination-out'; c.fillStyle='#000';
    c.beginPath(); c.arc(r*.47,0,r*.94,0,tau); c.fill(); c.restore();
    // A loose trail of pigment, thickening toward the eastern edge.
    for (let i=0;i<260;i++) {
      const u=random(), xx=w*(.58+.52*u), yy=y*(.18+u*u*1.7)+(random()+random()-1)*y;
      wash(xx,yy,12+random()*w*.078,i%3?'#53a4ac0a':'#8274b515');
    }
    stars=Array.from({length:Math.min(430,100+w*h/4300)},(_,i)=>({
      x:random()*w,y:random()**1.7*h,r:i%12 ? .35+random() : 2+random()*3,phase:random()*tau,
    }));
    // The Plough, with fine pencil joins.
    const points=[[.71,.45],[.756,.35],[.79,.47],[.821,.78],[.877,.99],[.912,.61],[.84,.44],[.821,.78]];
    c.beginPath();
    for (const [u,v] of points) {
      const sx=u*w, sy=v*y*.55;
      c.lineTo(sx,sy); stars.push({x:sx,y:sy,r:3.8,phase:u*18});
      wash(sx,sy,14,'#ffeebb3e');
    }
    c.strokeStyle='#fff6d349'; c.stroke();
  }
  function draw(t) {
    ink.clearRect(0,0,w,h); ink.fillStyle='#fff0c7';
    for(const s of stars) {
      const {x,y,r}=s;
      ink.globalAlpha=.47+.38*Math.sin(s.phase+t*.75);
      if(r<2) ink.fillRect(x,y,r,r);
      else {
        ink.beginPath(); ink.moveTo(x,y-r);
        for(const [dx,dy] of [[.65,0],[0,1],[-.65,0],[0,-1]]) ink.quadraticCurveTo(x,y,x+r*dx,y+r*dy);
        ink.fill();
      }
    }
    const a=(t+7)%19;
    if(a<1.6) {
      const x=w*(.89-.23*a), y=h*.018+95*a;
      const trail=ink.createLinearGradient(x,y,x+84,y-30);
      trail.addColorStop(0,'#ffeab8'); trail.addColorStop(1,'#ffeecc00');
      ink.globalAlpha=Math.sin(Math.PI*a/1.6); ink.strokeStyle=trail;
      ink.beginPath(); ink.moveTo(x,y); ink.lineTo(x+w*.072,y-30); ink.stroke();
    }
    ink.globalAlpha=1;
  }
  return {size,draw};
}
