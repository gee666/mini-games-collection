import { TAU } from './paint.js?v=23d05b01';
import { brushes, ear, scarf, fur, shade, honey, ink } from './characters.js?v=23d05b01';

const mix = (a,b,t) => a+(b-a)*t;
const smooth = (a,b,x) => {
  const t = Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
};

// A long push, a float, forepaw contact, then the hind legs overtake.
// The second hind paw lands a little after the first one.
export function stride(u) {
  const t = Math.min(1,Math.max(0,(u-.06)/.59));
  return {
    st: smooth(.01,.23,u)*(1-smooth(.38,.83,u)),
    hop: .15*4*t*(1-t),
    pitch: Math.sin(TAU*(u-.35)),
  };
}

export function drawHare(g,p){
  const u=p.u, k=p.duck, air=p.reach!==undefined;
  const {st,hop,pitch}=air ? {st:.68+p.reach*.32,hop:0,pitch:-p.reach*.65} : stride(u);
  const roll=p.lean, turn=Math.max(-1,Math.min(1,roll*3.5));
  const y=mix(-34-100*hop-6*pitch,-19,k);
  const head=mix(y-34-9*st+6*pitch,-46,k);
  const hx=turn*7, tailX=-turn*5, t=p.time;
  g.save();g.scale(.01,.01);g.rotate(roll*.74);g.scale(2-p.squash,p.squash);
  const b=brushes(g), {path,oval,curl}=b;
  const ears = () => {
    for(const s of [-1,1]){
      const spring=Math.sin(TAU*u-.45*s)*.05;
      const angle=mix(mix(.2+spring+.49*p.splay+.13*p.ears,2.66,k),1.86+.08*Math.sin(t*2),p.droop||0);
      ear(g,b,hx+10*s,head-13+17*k,s,s*angle+p.earSwing,
        mix(56-17*p.ears+3*s,36,k),5+p.ears*5-turn*s*9,false);
    }
  };
  if(k<.52)ears();
  for(const s of [-1,1]){
    // Shoulder, elbow and forepaw all reach as the spine uncoils.
    const reach=mix(st,1,k);
    const x=s*(16+8*reach)+hx, end=mix(y+28,head-6-17*k,reach);
    path(shade,[[s*9,y],[s*28,y+13,x+5*s,end],[x-5*s,end],[s*14,y-24]]);
    oval(x,end,5,8,fur,s*.22,'#b48c72');
  }
  // Crown and cheek tufts. One eye comes into view on a turn.
  g.save();g.translate(hx,head);g.rotate(roll*.33);
  for(const s of [-1,1])for(let i=0;i<3;i++)
    path(null,[[s*17,5],[s*29,3+i*3,s*39,1+i*6]],'#60404c',.85);
  path(fur,[[-23,-1],[-22,-30,21,-32,24,-2],[24,3,29,6],[24,6],[27,11],[21,10],[17,24,-20,24,-22,10],[-27,11],[-24,6],[-29,6],[-23,-1]],'#926952');
  path(honey,[[-23,1],[-20,-23,-4,-22,6,-21],[-1,-16,3,1,-14,3],[-20,4]]);
  path(fur,[[0,-17],[-6,-25,-5,-28],[3,-21,4,-22],[7,-25,11,-26],[8,-19,13,-13]]);
  if(Math.abs(turn)>.18){
    const x=Math.sign(turn)*21;
    oval(x,0,3*Math.abs(turn),3.8,ink);oval(x-.4,-1,Math.abs(turn),1,fur);
  }
  g.restore();
  // Back tapers into the nape, with a saddle of cinnamon fur.
  oval(0,y,28,29+6*st,shade,0,'#956b57');
  path(fur,[[-29,y+5],[-29,y-22,hx-19,head+8],[hx+18,head+6],[32,y-13,27,y+6],[22,y+29,-27,y+29,-29,y+5]]);
  oval(-3,y-6,18,18+4*st,'#dfab76',-.3);
  for(const s of [-1,1]){
    const push=air?st:stride((u+.018*s+1)%1).st;
    const f=mix(push,1,k), hip=s*(20-3*f), knee=y+9+5*f;
    const x=s*(30-14*f+4*Math.sin(f*Math.PI)), foot=mix(-7-6*Math.sin(f*Math.PI),y+33+6*f,f);
    // The feet fold in under the haunch, then the ankle and sole roll out.
    oval(hip,knee,16,19-3*k,s===1?honey:fur,s*-.27,'#936951');
    path(s===1?honey:fur,[[hip-10,knee],[hip-12,foot-6,x-6,foot],[x+6,foot],[hip+11,foot-5,hip+12,knee]]);
    if (s===1)curl(hip+3,knee-2,10,'#ffdc99',.1,1.45);
    g.save();g.translate(x,foot);g.rotate(s*(.39-.23*f));
    oval(0,0,7,7+7*f,fur,0,'#ae8266');
    oval(0,-3,4,5*f+.1,'#eaac99');
    for(let i=-1;i<=1;i++)oval(i*3,4+3*f,1.17,.15+1.5*f,'#da9384');
    g.restore();
  }
  g.save();g.translate(hx,head+15);scarf(g,b,t,turn,k);g.restore();
  if(k>=.52)ears();
  const ty=y+14+p.tail*4;
  oval(tailX,ty+3,13,11,'#ad7556');
  oval(tailX,ty,12,11,fur);
  for(let i=0;i<7;i++)oval(tailX+Math.cos(i*TAU/7)*8,ty+Math.sin(i*TAU/7)*7,5,5,fur);
  curl(tailX,ty,7,'#e7c499',0,1.2);
  g.restore();
  return {x:hx*.01,y:head*.01};
}
