// Character paint, in hundredths of a pace. The same ears, scarf and
// colours carry from the little choice portraits into the run.
import { TAU, paperOver } from './paint.js?v=29c6ad41';

export const fur = '#ffefd0';
export const shade = '#d4b495';
export const honey = '#bb7955';
export const ink = '#453344';
export function brushes(g) {
  g.lineJoin = g.lineCap = 'round';
  function paint(fill, stroke, width) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = width || 1.2; g.strokeStyle = stroke; g.stroke(); }
  }
  function oval(x, y, a, b, col, rot = 0, line) {
    g.beginPath(); g.ellipse(x,y,a,b,rot,0,TAU); paint(col,line);
  }
  function path(col, commands, stroke, w) {
    g.beginPath();
    for (const c of commands) {
      if (c.length === 2) g.lineTo(...c);
      else if (c.length === 4) g.quadraticCurveTo(...c);
      else g.bezierCurveTo(...c);
    }
    if (col) g.closePath();
    paint(col,stroke,w);
  }
  function curl(x,y,r,col,angle=0,w=1) {
    g.beginPath();
    for(let i=0;i<=38;i++){
      const u=i/38, a=angle+u*TAU*1.7;
      g.lineTo(x+Math.cos(a)*r*u,y+Math.sin(a)*r*u);
    }
    paint(null,col,w);
  }
  return {oval,path,curl};
}

export function ear(g, b, x, y, side, rotation, length, bend, front) {
  g.save(); g.translate(x,y); g.rotate(rotation); g.scale(side,length/65);
  const t = bend;
  b.path(fur,[[-6,2],[-13,-22,t-12,-62,t,-65],[t+14,-68,14,-26,6,1]],'#896b60',1);
  g.save(); g.clip();
  b.path(shade,[[2,2],[10,-24,t+8,-58,t,-69],[t+25,-62],[17,0]]);
  b.path('#60404a',[[t-15,-48],[t-5,-54,t+2,-48,t+11,-58],[t+15,-73],[t-12,-73]]);
  b.path(front?'#e79883':honey,[[-3,-6],[-8,-26,t-6,-54,t,-54],[t+7,-56,7,-22,3,-6]]);
  b.path(null,[[-2,-12],[-4,-31,t-3,-44,t,-49]],'#ffdab0',1.6);
  g.restore(); g.restore();
}

// The scarf is woven in the colours the player has earned. dark, wool, light, trim.
export const DYES = [
  ['#174858', '#22777a', '#6fb5a3', '#ffd985'],
  ['#7c2f3c', '#c9544a', '#f0a184', '#ffe3a0'],
  ['#3c3570', '#6f62b5', '#b3a5e4', '#ffd9c4'],
  ['#8a5418', '#dd9a35', '#ffd98c', '#fff4cf'],
  ['#20344f', '#e9e3cf', '#9fc6d8', '#7fb0d8'],
];
let dye = DYES[0];
export const setDye = (i) => { dye = DYES[i] || DYES[0]; };

// A pair of woven ends. The ripple travels to the tips even while the
// shoulders stay level.
export function scarf(g,b,time,wind,fold=0) {
  const [dark, wool, light, trim] = dye;
  g.save(); g.scale(1-fold*.3,1-fold*.36);
  function end(len,drop,width,phase,col) {
    const top=[], low=[], n=14;
    for(let i=0;i<=n;i++){
      const t=i/n, x=-15-len*t-wind*22*t, y=5+drop*t+Math.sin(time*7.4-t*5.2+phase)*10*t*(1-.3*t);
      const w=width*(.62+.38*t);
      top.push([x,y-w]); low.unshift([x,y+w]);
    }
    const [tx,ty]=top[n], [lx,ly]=low[0];
    b.path(col,[...top,[(tx+lx)/2+7,(ty+ly)/2],...low],dark,1.3);
    b.path(null,[...top.slice(1,n)].map(([x,y],i)=>[x,y+width*.62]),light,1.5);
    for(const k of [n-1,n-3]) b.path(null,[top[k],low[n-k]],trim,2);
  }
  end(38,25,5.6,1.4,dark);
  end(58,8,7,0,wool);
  b.path(wool,[[-24,-6],[-12,-2,13,-2,24,-6],[26,0,22,6],[0,15,-22,6],[-26,1,-24,-6]],dark);
  b.path(null,[[-22,0],[0,8,22,0]],light,2);
  for(let i=-2;i<=2;i++) b.path(null,[[i*8-1.5,6-Math.abs(i)*1.3],[i*8+1.5,8.6-Math.abs(i)*1.3]],trim,1.2);
  b.oval(-16,5,4.8,4.8,'#d79845',0,'#6b4c40');
  b.oval(-17,4,2.5,2.5,'#ffe5a0');
  g.restore();
}

// Front views for the meadow and the two little lockets.
export function portrait(g, girl, time, faceOnly=false) {
  const b=brushes(g), {path,oval,curl}=b;
  const sway=Math.sin(time*1.8), nod=Math.cos(time*2.6), look=Math.sin(time*.9);
  const blink = Math.min(1, Math.abs((time+1.9)%4.7-2.35)*12);
  const skin='#f6c59a', hair='#a14430', dress='#206473';
  g.save();
  if (!faceOnly) {
    if (girl) {
      for(const s of [-1,1]){
        oval(s*12,-15,5,13,'#334754'); oval(s*14,-4,10,5,'#653b35',s*.1);
        path(null,[[s*10,-9],[s*16,-9]],'#efb96e',1.5);
      }
      path(dress,[[-15,-83],[-23,-60,-38,-24],[0,-10,38,-24],[25,-57,15,-83]],'#173d50');
      path(null,[[-34,-29],[0,-18,34,-29]],'#fcd37f',2);
      for(const s of [-1,1]){
        oval(s*22,-58,7,20,dress,-s*.34);
        path(null,[[s*21,-46],[s*32,-50]],'#ffcf81',1.8);
        oval(s*28,-41,5,7,skin);
        curl(s*18,-34,5,fur);
      }
    } else {
      oval(-34,-22,12,12,fur);
      oval(0,-38,30,37,shade,0,'#967263');
      oval(-2,-39,28,36,fur);
      for(const s of [-1,1]){
        oval(s*22,-17,15,16,honey); curl(s*24,-19,9,'#ffd99d',0,1.5);
        oval(s*23,-6,14,7,fur,s*.06,'#a27a60');
        oval(s*10,-38+nod,7,14,shade,s*.28);
        oval(s*10-1,-40+nod,6,13,fur,s*.28,'#c49573');
      }
    }
  }
  g.translate(0, (girl?-101:-84)+nod*1.5);
  if (girl) {
    for(const s of [-1,1]) for(let i=0;i<4;i++) {
      const x=s*(24+i*2)+sway*i, y=-2+i*12;
      oval(x,y,14,17,hair); curl(x,y,11,'#da7036',0,2);
    }
  } else {
    ear(g,b,-14,-18,-1,-.25+sway*.13,66,6,true);
    ear(g,b,14,-18,1,.19+Math.sin(time*2+.8)*.1,70,2,true);
  }
  g.save();g.translate(0,25);scarf(g,b,time,.25);g.restore();
  g.rotate(look*.085);
  if(girl) {
    oval(0,-3,34,36,hair);
    oval(0,2,30,27,skin);
    path('#c6572c',[[-32,5],[-45,-42,25,-60,34,-8],[23,-10,17,-14,13,-20],[5,-4,-19,-13,-32,5]]);
    for(let i=0;i<5;i++) {
      const x=-27+i*13,y=-19-Math.sin(i*.8)*10;
      oval(x,y,11,11,'#ca5b2d');curl(x,y,9,'#f39145',.3,1.5);
    }
    for(let i=0;i<6;i++)oval(28+Math.sin(i*TAU/6)*6,-14+Math.cos(i*TAU/6)*6,4,4,'#b6c6ef');
    oval(28,-14,3.5,3.5,'#ffda7e');
  } else {
    path(fur,[[-30,-4],[-29,-40,25,-43,31,-6],[31,1,36,5],[32,5],[35,11],[30,10],[26,33,-26,33,-31,10],[-36,11],[-32,5],[-36,5],[-30,-4]],'#9d7463');
    path(honey,[[-30,-3],[-27,-27,-10,-31,2,-30],[-9,-19,-4,-6,-17,-5],[-23,-6,-27,0,-30,-3]]);
    path(fur,[[1,-25],[-7,-33,-6,-38],[1,-31,5,-32],[8,-36,13,-37],[9,-33,10,-25]]);
    for(const s of [-1,1])for(let i=0;i<3;i++)path(null,[[s*18,12],[s*31,10+i*2,s*(46-i*3),6+i*7]],'#775853',.82);
  }
  for(const s of [-1,1]){
    const eye=s*15+look*2;
    oval(s*21,11,6,3.2,'#e7987b',s*-.12);
    oval(eye,4,3.9,Math.max(.6,5.3*blink),ink);
    if(blink>.6)oval(eye-1,2,1.5,1.5,'#fff9dc');
    if(!girl)path(null,[[0,13],[3*s,18,7*s,14]],ink,1.1);
  }
  if(girl)path(null,[[-5,14],[0,19,5,14]],ink,1.3);
  else path('#8b5150',[[-4,9+nod],[0,7+nod,4,9+nod],[1,16,-1,14,-4,9+nod]]);
  g.restore();
}

// A small cabbage white. Hind wings fold a fraction behind the forewings.
export function butterfly(g,time,scale) {
  g.save();g.scale(scale,scale);
  g.fillStyle='#91644b';g.beginPath();g.ellipse(0,0,.8,4,0,0,TAU);g.fill();
  for (const s of [-1,1]){
    const a=3+2.25*Math.sin(time*14+s*.18);
    g.fillStyle='#ffca66';g.beginPath();g.ellipse(s*a,2,a,3.8,s*.95,0,TAU);g.fill();
    g.fillStyle='#fff8cd';g.beginPath();g.ellipse(s*a,-2,a,7,s*.63,0,TAU);g.fill();
    g.fillStyle='#ca8a50';g.beginPath();g.arc(s*a*1.5,-5,.84,0,TAU);g.fill();
  }
  g.restore();
}

export function paintLocket(cv,girl,tex){
  const g=cv.getContext('2d'), w=cv.width;
  g.setTransform(w/100,0,0,w/100,w/2,girl?w*1.47:w*1.42);
  portrait(g,girl,0,true);
  paperOver(g,tex,w,w,0,0,.55);
}
