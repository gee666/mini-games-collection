// The shore is printed once at viewport width. During the crossing we lower
// the whole cut-out, revealing its reflection, rather than re-inking the trees.
const tau = Math.PI * 2;
export function shore(w, header, dpr) {
  const sheet = document.createElement('canvas');
  const h = Math.round(header * .74);
  sheet.width = Math.ceil(w*dpr); sheet.height = Math.ceil(h*dpr);
  const c = sheet.getContext('2d'); c.scale(dpr,dpr);
  let seed = 6378;
  const rnd = () => (seed = seed*16807%2147483647)/2147483647;
  function stroke(color, width = 1) { c.strokeStyle=color; c.lineWidth=width; c.stroke(); }
  function fill(color) { c.fillStyle=color; c.fill(); }
  function leaf(x,y,a,b,color,rot=0) {
    c.beginPath(); c.ellipse(x,y,a,b,rot,0,tau); fill(color);
  }
  function path(d,color) { c.fillStyle=color; c.fill(new Path2D(d)); }
  function line(x,y,x2,y2,col,weight) {
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);stroke(col,weight);
  }
  function spiral(x,y,r) {
    c.beginPath();
    for(let i=0;i<=105;i++) {
      const a=i*.128, rr=i*r/105;
      c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);
    }
    stroke('#9cc4c053',.85);
  }
  function pine(x,y,r,color) {
    c.save();c.translate(x,y);c.scale(r,r);
    c.rotate((rnd()-.5)*.14);
    c.beginPath();c.moveTo(0,-1);
    for(let i=1;i<=5;i++) {
      const y=-1+i*.17;
      c.quadraticCurveTo(-.015*i,y,-.032*i,y+.03);c.lineTo(-.015*i,y+.01);
    }
    c.lineTo(-.01,.08);c.lineTo(.01,.08);
    for(let i=5;i>0;i--) {
      const y=-1+i*.17;
      c.lineTo(.032*i,y+.03);c.quadraticCurveTo(.016*i,y,.015*(i-1),y-.17);
    }
    fill(color);c.restore();
  }
  const haze=c.createLinearGradient(0,0,0,h);
  haze.addColorStop(0,'#38758100');haze.addColorStop(.56,'#4f999947');haze.addColorStop(1,'#aeabbf8f');
  c.fillStyle=haze; c.fillRect(0,0,w,h);
  // Successively nearer headlands. The narrow horizontal filaments are
  // contour lines inside the pigment, not outlines around the silhouette.
  const layers=[['#465672','#75879a'],['#303f5d','#7597a0'],['#1b3047','#397483'],['#102131','#284755']];
  layers.forEach(([dark,light],k)=>{
    const ridge = x => {
      const u=x/w;
      return h*(.57+k*.13+.29*Math.sin(Math.PI*u)+.064*Math.sin(u*16+k*1.8)+.029*Math.sin(u*32-k)+.009*Math.sin(u*81));
    };
    if(k===2) for(let i=0;i<w*.32;i++) {
      const x=rnd()*w; pine(x,ridge(x)+1,2+rnd()*h*.076,dark);
    }
    const g=c.createLinearGradient(0,h*.48,0,h);g.addColorStop(0,dark);g.addColorStop(1,light);
    c.save();c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w+2;x+=2)c.lineTo(x,ridge(x));
    c.lineTo(w,h);c.closePath();fill(g);c.clip();
    for(let i=0;i<140;i++) {
      const x=rnd()*w,y=ridge(x)+rnd()*h*.23;
      leaf(x,y,rnd()*w*.066,.5+rnd()*h*.034,i%2?'#1421420f':'#bad8ce0c');
    }
    for(let i=1;i<=5;i++) {
      c.beginPath();
      for(let x=0;x<=w;x+=2)c.lineTo(x,ridge(x)+h*.009*i*i);
      stroke('#dce8d323',.75);
    }
    for(let i=0;i<w/100;i++) {const x=rnd()*w;spiral(x,ridge(x)+h*.115,h*.1)}
    c.restore();
  });
  function croft(x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    path('M-7 0V-5H3L7-10L11-5V0Z','#1f263b');
    path('M-9-5L-5-11H7L3-5Z','#10172c');
    path('M3-5L7-10L11-5V0H3Z','#617281');
    c.fillStyle='#f9d39a'; c.fillRect(-4,-4,2,2); c.fillRect(6,-5,1.5,3);
    c.fillStyle='#10172c';c.fillRect(-3,-13,2,5);c.restore();
  }
  const scale = Math.min(w/810,h/140);
  for(const right of [false,true]) {
    c.save(); if(right){c.translate(w,0);c.scale(-1,1)}
    const span=w*(right?.267:.31);
    const ground=x=>h*(.73+.27*x/span-.046*Math.sin(4*Math.PI*x/span)+.034*Math.cos(11*Math.PI*x/span));
    for(let i=0;i<64;i++) {
      const x=span*rnd(), u=x/span;
      if(right && x>w*.046 && x<w*.133)continue;
      pine(x,ground(x)+2, h*(.025+.21*rnd()*(1-u)**2),'#162939');
    }
    c.beginPath();c.moveTo(0,h);for(let x=0;x<=span;x+=2)c.lineTo(x,ground(x));c.lineTo(span,h);fill('#122134');
    if(!right) for(let i=0;i<7;i++) {
      const x=w*(.115+i*.017);croft(x,ground(x)+1,scale*(.63+.46*rnd()));
    }
    for(let i=0;i<52;i++) {
      const x=rnd()*w*.073;
      pine(x,h+3,h*(.15+rnd()*.59*(1-x/(w*.073))),'#0c1929');
    }
    c.restore();
  }
  const towerX=w*.91, towerY=h*.84, s=Math.min(h/145,w/630);
  c.save();c.translate(towerX,towerY);c.scale(s,s);
  path('M-6 3L-3-32H3L6 3Z','#b8c1b2');path('M0 3L1-32H3L6 3Z','#456078');
  path('M-5-31V-33H5V-31ZM-5-39L0-44L5-39Z','#112033');
  c.fillStyle='#172a39';c.fillRect(-.7,-22,1.4,3);c.fillRect(-1,-11,1.6,3);
  croft(11,1,.9);line(0,-44,0,-48,'#131e36',.7);c.restore();
  const beacon={x:towerX, y:towerY-36*s};
  // Dry brush and salt flecks. This texture stays put while the water moves.
  for(let i=0;i<Math.min(30000,w*h/6);i++) {
    c.fillStyle=i%2?'#e9e8cb15':'#12142614';c.fillRect(rnd()*w,rnd()*h,.3+1.7*rnd(),.7);
  }
  return {sheet,h,beacon};
}

export function water(c, coast, w, y, height, t, moonX) {
  const {sheet,h,beacon}=coast;
  c.drawImage(sheet,0,y-h,w,h);
  c.save(); c.translate(0,y);
  const g=c.createLinearGradient(0,0,0,height);
  g.addColorStop(0,'#32556b');g.addColorStop(.28,'#20344a');g.addColorStop(1,'#101320');
  c.fillStyle=g;c.fillRect(0,0,w,height+1);
  c.save();c.scale(1,-1);c.globalAlpha=.31;c.drawImage(sheet,0,-height,w,height);c.restore();
  c.fillStyle='#caf9e649';c.fillRect(0,0,w,1);
  for(let i=0;i<135;i++) {
    const u=(i*.618034)%1, v=(i*.38274*13)%1;
    const a=Math.sin(i*33+t*1.5);
    c.fillStyle=i%4?'#adc6cf1a':'#080f2638';
    c.fillRect(w*u+6*a,height*v*v,(3+a)*w*.011,.5+v);
  }
  for(const x of [moonX,beacon.x]) for(let i=0;i<27;i++) {
    const v=i/27, a=Math.sin(t*1.6+i*2.25);
    c.globalAlpha=(1-v)*(.45+.25*a);
    const len=(3+Math.sin(i+t)*2)*(1+v*2)*Math.min(4,w/325);
    c.fillStyle=x===moonX?'#fff4ca':'#ffce73';
    c.fillRect(x-len*.5+a*7*(1+v),2+height*v*v,len,1.3);
  }
  c.restore();
  const x=beacon.x, by=y-h+beacon.y;
  c.save();c.translate(x,by);
  const a=(1+Math.cos(t*.61))*.5;
  const beam=c.createLinearGradient(0,0,-w*.31,0);
  beam.addColorStop(0,'#ffdf9f69');beam.addColorStop(1,'#fffbd100');
  c.scale(.2+.8*a,1);c.beginPath();c.moveTo(0,0);c.lineTo(-w*.32,-h*.24);c.lineTo(-w*.32,h*.05);c.fillStyle=beam;c.fill();c.restore();
  const halo=c.createRadialGradient(x,by,0,x,by,Math.min(h*.118,w*.034));
  halo.addColorStop(0,'#ffffdc');halo.addColorStop(.12,'#ffdc8d');halo.addColorStop(1,'#ffdf8800');
  c.fillStyle=halo;c.fillRect(x-h*.14,by-h*.14,h*.28,h*.28);
}
