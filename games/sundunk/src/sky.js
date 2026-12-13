// The harbour is painted in short brush strokes on its own, lower-resolution
// canvas. One landscape unit is the shorter side of the page.
const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const seed = i => (Math.sin(i * 748.31) * 42758.5 % 1 + 1) % 1;
const blend = (a, b, f) => a.map((n,i) => Math.round(n + (b[i]-n)*f));
const ink = (a, opacity=1) => `rgba(${a.join(',')},${opacity})`;

// A layered, translucent paper wash, made only once. Broad pools of pigment
// and fine flecks share the same repeating square, with no hard tile edges.
function wash() {
  const tile = document.createElement('canvas'); tile.width = tile.height = 480;
  const c = tile.getContext('2d');
  for (const n of [6, 12, 24, 60, 120, 240, 480]) {
    const s = document.createElement('canvas'); s.width = s.height = n+1;
    const a = s.getContext('2d');
    const data = a.createImageData(n+1,n+1);
    for(let y=0;y<=n;y++) for(let x=0;x<=n;x++) {
      const i = 4*(y*(n+1)+x), v = seed(x%n+(y%n)*n+n)*255;
      data.data.set([v,v,v,255],i);
    }
    a.putImageData(data,0,0); c.globalAlpha = n === 6 ? 1 : n < 100 ? .38 : .28;
    c.drawImage(s,.5,.5,n,n,0,0,480,480);
  }
  return tile;
}

export function makeSky(canvas) {
  const c = canvas.getContext('2d', {alpha:false});
  const paper = c.createPattern(wash(),'repeat');
  let w, h, scale, last = -1;
  function oval(x,y,rx,ry,col) {
    c.fillStyle=col; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); c.fill();
  }
  function stroke(col, size, ...p) {
    c.strokeStyle=col; c.lineWidth=size; c.beginPath(); c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
    c.stroke();
  }
  function shape(col, ...p) {
    c.fillStyle=col; c.beginPath(); c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
    c.fill();
  }
  function spiral(x,y,r,col) {
    c.strokeStyle=col; c.lineWidth=.0017; c.beginPath();
    for(let i=0;i<=58;i++) {
      const a=i*.18, d=r*(1-i/62);
      c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    c.stroke();
  }
  function washBand(y,y2,colors) {
    const g=c.createLinearGradient(0,y,0,y2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    c.fillStyle=g; c.fillRect(0,y,w,y2-y);
  }
  // Every third basket wakes the little whale in the bay.
  function whale(age,horizon,deep,foam) {
    if (age<0 || age>4) return;
    c.save(); c.translate(w*.45,horizon+.115);
    const rise=clamp(Math.sin(Math.PI*age/3.6)*1.7);
    c.beginPath(); c.rect(-.2,-.28,.4,.28); c.clip();
    c.translate(.019*age,.09-.108*rise);
    oval(0,0,.091,.054,deep);
    oval(.046,.031,.058,.034,foam);
    oval(.048,-.011,.006,.006,'#172939');
    oval(.05,-.013,.002,.002,'#fff5dc');
    spiral(-.025,-.004,.031,'#97c2bc');
    c.beginPath(); c.moveTo(-.064,.015); c.quadraticCurveTo(-.108,.01,-.119,-.037);
    c.quadraticCurveTo(-.145,-.039,-.156,-.071); c.quadraticCurveTo(-.127,-.077,-.116,-.051);
    c.quadraticCurveTo(-.104,-.085,-.076,-.08); c.quadraticCurveTo(-.083,-.054,-.107,-.038);
    c.quadraticCurveTo(-.078,-.005,-.046,-.009); c.fillStyle=deep; c.fill();
    if (age>.65 && age<3.05) for(let i=0;i<28;i++) {
      const t=(age-.65-i*.041)*.91;
      if(t<0 || t>1) continue;
      const x=.008+(i%2?1:-1)*(.031+seed(i)*.047)*t;
      oval(x,-.047-(.32+seed(i+3)*.24)*t*(1-t),.0035,.006,foam);
    }
    c.restore();
    stroke(foam,.003,w*.45-.14*rise,horizon+.115,w*.45+.2*rise,horizon+.115);
  }
  function draw(v,sun,day,flash,time,whaleAt) {
    if(time-last < 1/32) return;
    last=time;
    c.setTransform(scale,0,0,scale,0,0); c.lineCap='round'; c.lineJoin='round';
    const unit=Math.min(v.W,v.H), horizon=v.gy*v.S/unit - .175;
    const night=clamp(-day*1.45), gold=clamp(day*1.65);
    const paint=(mid,noon,dark)=>ink(blend(blend(mid,noon,gold),dark,night));
    const deep=paint([74,49,85],[43,82,94],[24,33,65]);
    const foam=paint([255,173,111],[255,237,188],[120,158,183]);
    const red=paint([165,70,72],[195,84,62],[68,53,86]);
    const blue=paint([122,77,103],[79,132,136],[37,57,92]);
    const cliff=paint([147,82,101],[87,137,130],[37,50,80]);
    const cream=paint([253,181,119],[255,229,171],[91,104,142]);
    washBand(0,horizon+.01,[paint([68,63,113],[74,148,162],[17,30,62]),paint([168,85,123],[172,201,184],[33,55,95]),paint([238,118,91],[255,202,148],[63,77,123]),paint([253,162,92],[255,232,171],[112,101,143])]);
    // Stars and small crosses stay put as the day recedes.
    for(let i=1;i<95;i++) {
      const x=seed(i)*w,y=seed(i+23)*horizon*.9,r=.001+seed(i+1)*.002;
      const col=ink([255,244,205],(.14+night*.7)*(.75+.25*Math.sin(time*2+i)));
      oval(x,y,r,r,col);
      if(i%6===0) { stroke(col,.001,x-r*3,y,x+r*3,y); stroke(col,.001,x,y-r*3,x,y+r*3); }
    }
    const sx=w/2, sy=sun.y*v.S/unit, sr=sun.r*v.S/unit;
    if(sy-sr < horizon+.2) {
      c.save(); c.translate(sx,sy);
      const glow=c.createRadialGradient(0,0,sr*.55,0,0,sr*3.4);
      glow.addColorStop(0,ink([255,225,140],.85)); glow.addColorStop(1,ink([255,204,110],0));
      oval(0,0,sr*3.4,sr*3.4,glow);
      for(let i=0;i<48;i++) {
        c.rotate(TAU/48);
        const end=sr*(i%4===0?1.75:i%2?1.31:1.48);
        shape('#fff6c345',-.004,-sr*1.13,0,-end,.004,-sr*1.13);
        if(i%4===0) oval(0,-end-.01,.004,.004,'#fff4ccaa');
      }
      for(const r of [1.05,1.1,1.52]) {
        c.strokeStyle='#fff5ccaa'; c.lineWidth=.0018; c.beginPath(); c.arc(0,0,sr*r,0,TAU); c.stroke();
      }
      oval(0,0,sr,sr,paint([255,199,119],[255,243,180],[131,124,152]));
      c.restore();
    }
    // Long scalloped cloud banks drift in opposite directions.
    for(let i=0;i<13;i++) {
      const side=i%2?1:-1, x=side<0?seed(i+9)*w*.39:w-seed(i+9)*w*.39;
      const y=(.11+seed(i+18)*.8)*horizon;
      c.save(); c.translate(x+.042*Math.sin(i+time*.095),y); c.scale(side*(.6+seed(i)*.65),.55+seed(i)*.7);
      c.globalAlpha=.15+.25*seed(i+5);
      c.fillStyle=foam; c.beginPath(); c.moveTo(-.32,0); c.quadraticCurveTo(-.18,-.006,-.14,-.03);
      c.bezierCurveTo(-.11,-.055,-.09,-.01,-.066,-.048); c.bezierCurveTo(-.023,-.12,.074,-.066,.06,-.025);
      c.quadraticCurveTo(.113,-.04,.127,-.012); c.lineTo(.29,0); c.fill();
      c.globalAlpha=.55; spiral(.018,-.044,.029,foam); stroke(foam,.002,-.24,.009,.107,.009); c.restore();
    }
    // The hills are highest at the two ends of the bay.
    for(let layer=0;layer<3;layer++) {
      c.fillStyle=[paint([221,122,98],[215,167,133],[74,85,129]),paint([191,98,101],[140,166,146],[51,69,110]),cliff][layer];
      c.beginPath(); c.moveTo(-.01,horizon+.01);
      for(let i=0;i<=150;i++) {
        const x=w*i/150, edge=Math.abs(2*x/w-1);
        const y=horizon-(.15-.042*layer)*(.23+edge*1.37)*(.88+.17*Math.cos(x*17+layer*5)+.1*Math.sin(29*x+layer));
        c.lineTo(x,y);
      }
      c.lineTo(w+.01,horizon+.01); c.fill();
    }
    // Ochre cottages stepped up the headland. The windows light in sequence.
    for(const side of [-1,1]) {
      c.save(); c.translate(side===1?0:w,horizon); c.scale(side,1);
      const extent=w*.34;
      for(let i=0;i<extent/.052;i++) {
        const x=i*.052, y=-.079*(1-x/extent), roof=y-.037-seed(i+side)*.049;
        const col=[cream,red,blue,foam][(i+3+side)%4];
        c.fillStyle=col; c.fillRect(x,roof,.055,.12);
        c.fillRect(x+.037,roof-.026,.008,.024);
        shape(deep,x-.005,roof,x+.025,roof-.026,x+.06,roof);
        for(let j=0;j<3;j++) {
          c.fillStyle=day<seed(63+i*3+j)*.64?'#ffe090':deep; c.fillRect(x+.008+j*.015,roof+.009,.007,.012);
        }
        c.fillStyle=deep; c.fillRect(x+.02,roof+.031,.013,.028);
      }
      c.fillStyle=deep; c.beginPath(); c.moveTo(0,-.105); c.quadraticCurveTo(extent*.7,-.086,extent+.055,0); c.lineTo(0,0); c.fill();
      c.restore();
    }
    // Lighthouse, stripes cut to the taper of its stone tower.
    c.save(); c.translate(w*(w===1?.123:.096),horizon-.092); const f=Math.min(1.18,.7+w*.23); c.scale(f,f);
    shape(cream,-.048,.02,-.026,-.196,.026,-.196,.048,.02);
    for(let i=0;i<2;i++) {
      const r=.031+i*.008,y=-.149+i*.077;
      shape(red,-r,y,r,y,r+.004,y+.037,-r-.004,y+.037);
    }
    shape('#29375a40',-.048,.02,-.026,-.196,-.009,-.196,-.017,.02);
    c.fillStyle=deep; c.fillRect(-.042,-.207,.084,.012); c.fillRect(-.024,-.25,.048,.044);
    c.fillStyle='#ffe2a0'; c.fillRect(-.019,-.246,.038,.033);
    shape(red,-.04,-.249,0,-.28,.04,-.249); stroke(deep,.003,0,-.276,0,-.304);
    shape(red,0,-.304,.04,-.298+.004*Math.sin(time*3),0,-.289);
    for(const y of [-.17,-.092,-.032]) { c.fillStyle=deep; c.fillRect(-.006,y,.012,.022); }
    const beam=Math.cos(time*.65)*.62;
    shape(ink([255,235,160],.08+.2*(1-gold)),0,-.23,beam,-.23-.19*Math.abs(beam),beam,-.23+.19*Math.abs(beam));
    oval(0,-.23,.044,.044,'#ffffbe30'); c.restore();
    washBand(horizon,h,[blue,deep,deep]);
    for(let i=0;i<170;i++) {
      const d=seed(i+83), y=horizon+d*.188, sunlit=i%3===0;
      const x=(sunlit?sx+(seed(i+71)-.5)*.22:seed(i+40)*w)+.019*Math.sin(time*.65+i);
      const len=.005+seed(i+9)*.095*(.7+.3*Math.sin(time*1.6+i));
      c.globalAlpha=(sunlit?.7:.33)*(.55+seed(i+21)*.4); stroke(sunlit?foam:cream,.001+seed(i+1)*.004,x,y,x+len,y);
    }
    c.globalAlpha=1;
    for(const [x,y,s] of [[.819,.085,.8],[.58,.025,.39],[.24,.105,.6]]) {
      c.save(); c.translate(x*w+Math.sin(time*.14+s*12)*.037,horizon+y); c.scale(s,s); c.rotate(.05*Math.sin(time*2+x*9));
      stroke(deep,.004,0,0,0,-.156); shape(cream,-.006,-.146,-.006,-.019,-.086,-.019);
      shape(red,.008,-.119,.07,-.018,.008,-.018); shape(deep,-.1,-.009,.086,-.009,.062,.012,-.078,.012);
      stroke(foam,.003,-.12,.014,.1,.014); c.restore();
    }
    if(whaleAt!=null) whale(time-whaleAt,horizon,deep,foam);
    if(flash>.01) { c.fillStyle=ink([255,224,134],flash*.13); c.fillRect(0,0,w,h); }
    c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation='overlay'; c.globalAlpha=.39; c.fillStyle=paper; c.fillRect(0,0,canvas.width,canvas.height);
    c.globalAlpha=1; c.globalCompositeOperation='source-over';
  }
  return {draw,resize(W,H,dpr) {
    const k=Math.min(dpr,1.65,1850/Math.max(W,H));
    canvas.width=Math.round(W*k); canvas.height=Math.round(H*k); canvas.style.width=W+'px'; canvas.style.height=H+'px';
    scale=Math.min(canvas.width,canvas.height); w=canvas.width/scale; h=canvas.height/scale; last=-1;
  }};
}
