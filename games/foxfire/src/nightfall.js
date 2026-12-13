// Nine scallops of nine lights, in reading order from the final board.
import { hart, moth, silk } from './crown.js?v=284237ff';
import { glowSprite } from './forest.js?v=284237ff';
import { PAL } from './wisps.js?v=284237ff';
import { col, row, N } from './rules.js?v=284237ff';

const {cos,sin,PI} = Math;
const mix = (a,b,u) => a+(b-a)*u;
function rise(t,start,duration) {
  const u=Math.max(0,Math.min(1,(t-start)/duration));
  return u*u*(3-2*u);
}
function glow(g,x,y,r,color,alpha) {
  g.save(); g.globalCompositeOperation='lighter'; g.globalAlpha*=alpha;
  g.drawImage(glowSprite(color),x-r,y-r,r*2,r*2); g.restore();
}
function dot(g,x,y,r,color) {
  g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,2*PI); g.fill();
}

// A bank of moss with long curling seed heads under the hart's feet.
const bank=new Path2D('M-181 127Q-11 58 181 127Q54 112 21 137Q-53 110 -181 127');
const fern=new Path2D('M82 115Q137 107 142 46C147 4 106 23 123 37Q134 43 132 30M108 108Q157 95 162 69');
const leaf=new Path2D('M0 0Q-6 -13 6 -20Q10 -9 0 0');
function hill(g,t) {
  g.fillStyle='#103844';g.fill(bank);
  for(const side of [-1,1]) {
    g.save();g.scale(side,1);
    g.strokeStyle='#73bba3';g.lineWidth=1.2;g.stroke(fern);
    for(let i=0;i<8;i++) {
      g.save();g.translate(142-i*i*.65,47+i*8);
      g.rotate((i%2?.38:-1.24)+.07*sin(t+i));
      g.fillStyle=i%2?'#509b83':'#346e70';g.fill(leaf);g.restore();
    }
    for(let i=0;i<32;i++) {
      const x=i*4.6,y=104+.00085*x*x+5*cos(23*i);
      g.save();g.translate(x,y);g.rotate(.44*sin(i*71));
      g.scale(.4,.24+.21*cos(i*32));g.fillStyle=i%2?'#568e75':'#286565';g.fill(leaf);g.restore();
      if(i%3===0) dot(g,x,y-6,1.3,'#ffe198');
    }
    g.restore();
  }
}

export function nightfall(g,age,rect,game) {
  const {board,last,history,B,R,wisps,vis,slate,pad,w,h}=game;
  const s=Math.min(rect.width,rect.height,790)/400;
  if(!s) return;
  const ox=rect.left+rect.width/2, oy=rect.top+rect.height/2+17*s;
  const dark=rise(age,0,1.85), reveal=rise(age,1.2,1.45);
  g.save();g.fillStyle='#071932';g.globalAlpha=.69*dark;g.fillRect(0,0,w,h);
  if(age<1.65) {
    g.globalAlpha=1-rise(age,.25,1.4);
    g.drawImage(slate,B.x-pad,B.y-pad,B.s+pad*2,B.s+pad*2);
  }
  g.globalAlpha=1;g.translate(ox,oy);g.scale(s,s);
  const startX=i=>(B.gx+(col(i)+.5)*B.cs-ox)/s;
  const startY=i=>(B.gy+(row(i)+.5)*B.cs-oy)/s;
  const p=PAL[board[last]];
  const bow=.025*sin(age*1.5)+.22*(rise(age,3.4,.85)-rise(age,4.25,.88));
  const breath=1.4*sin(age*1.9);
  if(reveal) {
    g.save();g.globalAlpha=reveal;
    glow(g,0,-35,282,'#58b5bb',.54);
    dot(g,0,0,151,'#21536966');
    g.lineWidth=.8;
    for(const r of [146,151,180]) {
      g.strokeStyle=r===151?'#f9da8da3':'#ecd68866';g.beginPath();
      g.arc(0,0,r,PI*.8,PI*2.2);g.stroke();
    }
    for(let j=0;j<N;j++) {
      g.save();g.rotate((j-4)*PI*1.4/N);
      g.strokeStyle='#ffe39d80';g.beginPath();g.moveTo(-39,-150);
      g.quadraticCurveTo(0,-193,39,-150);g.stroke();g.restore();
    }
    hill(g,age);
    g.translate(-21,108);
    const flowers=history.map((beams,slot)=>({beams,slot,u:rise(age,2.5+.22*slot,.72)}));
    hart(g,age,bow,flowers,PAL,breath);g.restore();
  }

  for(let i=0;i<board.length;i++) {
    const c=PAL[board[i]], dx=col(i)-col(last),dy=row(i)-row(last);
    const t=age-.089*Math.hypot(dx,dy), melt=rise(t,0,.55), fly=rise(t,.38,2.12);
    const angle=(i-40)*PI*1.4/81-PI/2, radius=157+15*(1-((col(i)-4)/4.5)**2);
    const x=mix(startX(i),radius*cos(angle),fly)+sin(PI*fly)*34*cos(angle+1.2);
    const y=mix(startY(i),radius*sin(angle),fly)-sin(PI*fly)*48;
    if(melt<1) {
      // The normal sprite pivots at its foot. Keep its centre on the pearl.
      const scale=(1-melt)/s;
      wisps.draw(g,board[i],x,y+R*(scale-1),{scale,spin:vis[i].spin,eye:'sleep',t:age});
    }
    if(!melt) continue;
    const r=melt*(3.3+.42*sin(age*2+i)+2*(1-fly));
    glow(g,x,y,r*5,c.glow,.75);
    dot(g,x,y,r,c.base);dot(g,x-.4,y-.6,r*.57,c.light);
  }

  // The last mover leaves its light in the arch and visits the stag.
  const u=rise(age,.32,3.88), meet=rise(age,3.72,.6);
  const noseX=7+73*cos(bow)+37*sin(bow),noseY=30+breath+73*sin(bow)-37*cos(bow);
  function flight(v) {
    const a=sin(PI*v), turn=2*PI*v;
    return [mix(startX(last),noseX+14,v)+a*113*cos(turn+1.9),
      mix(startY(last),noseY-11,v)-a*(93+50*sin(turn+2))];
  }
  if(u>0) {
    const [x,y]=flight(u),size=.96*rise(age,.32,.51);
    g.save();g.globalAlpha=1-meet;
    if(!meet) silk(g,flight,u,p,size,8);
    g.restore();
    glow(g,x,y,61,p.glow,.77);
    moth(g,x,y,size,mix(age,4.4+.11*sin(age*2),meet),p,.45*sin(8*u)-meet*.72);
  }
  g.restore();
}
