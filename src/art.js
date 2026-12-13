// The eight small paintings share a clock. Only the moving ink is redrawn.
const tau = Math.PI * 2;
function spark(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y-r);
  for (const [dx,dy] of [[.65,0],[0,1],[-.65,0],[0,-1]]) c.quadraticCurveTo(x,y,x+r*dx,y+r*dy);
  c.fill();
}
function stone(c, x, y, color, size, label) {
  c.beginPath(); c.roundRect(x, y, size, size, size*.19);
  c.fillStyle = color; c.fill(); c.strokeStyle = '#fff4caab'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#fff8dc'; c.font = `bold ${size*.66}px Georgia`; c.textAlign = 'center';
  c.fillText(label, x+size/2, y+size*.73);
}
function paint({id,ctx:c}, t) {
  c.clearRect(0,0,500,300);
  c.save();
  if (id === 'moonseed') {
    for (let i=0;i<3;i++) {
      c.save(); c.translate(182+i*68,215+6*Math.sin(t+i)); c.rotate((i-1)*.12);
      stone(c,-31,-31,['#478782','#976345','#825c82'][i],62,2**(i+1)); c.restore();
    }
  } else if (id === 'whalesong') {
    c.save(); c.translate(110,73+7*Math.sin(t)); c.rotate(-.22);
    for (const [x,y] of [[-1,0],[0,0],[1,0],[0,1]]) stone(c,x*32-15,y*32-15,'#ac5375',31,'');
    c.restore();
    c.translate(385,229+7*Math.cos(t)); c.rotate(.16);
    for (const [x,y] of [[-1,0],[0,0],[1,0],[1,-1]]) stone(c,x*32-15,y*32-15,'#cc7b29',31,'');
  }
  c.restore();
  for (let i=0;i<14;i++) {
    const k = (i*.38197+t*.075)%1;
    const x = 25+(i*193)%450+13*Math.sin(t*.8+i), y = 300*(1-k);
    c.globalAlpha = .9*Math.sin(Math.PI*k)**2;
    c.fillStyle = '#fff8b7';
    if (id === 'bubbles' || id === 'chompers') {
      const r = 5+i%5*3;
      c.beginPath(); c.arc(x,y,r,0,tau); c.strokeStyle='#ffffec'; c.lineWidth=1.6; c.stroke();
      c.beginPath(); c.arc(x-r*.31,y-r*.41,r*.2,0,tau); c.fill();
    } else if (id === 'harebell' || id === 'keepsake') {
      c.beginPath(); c.ellipse(x,y,7,3,t+i,0,tau); c.fill();
    } else spark(c,x,y,4+5*Math.sin(t*1.6+i)**2);
  }
  c.globalAlpha = 1;
}

export function animate(cards) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let frame, last = 0;
  function draw(now) {
    frame = null;
    if (motion.matches || now-last >= 50) {
      for (const card of visible) paint(card, motion.matches ? 0 : now/1000);
      last = now;
    }
    if (visible.size && !motion.matches) frame = requestAnimationFrame(draw);
  }
  function wake() {
    last = -100;
    if (frame == null) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = cards.find(card => card.canvas === entry.target);
      if (entry.isIntersecting) visible.add(card); else visible.delete(card);
    }
    wake();
  });
  for (const card of cards) {
    card.ctx = card.canvas.getContext('2d');
    paint(card,0);
    observer.observe(card.canvas);
  }
  motion.addEventListener('change', wake);
}
