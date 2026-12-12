// A quiet clearing before the run. Cache the painted hill, but keep
// the grasses, butterfly and runner independent of the paper.
import { Painter, TAU, paperOver, rgb, spiral } from './paint.js?v=23d05b01';
import { makeRng } from './rules.js?v=23d05b01';
import { portrait, butterfly } from './characters.js?v=23d05b01';

export function clearing(tex, sp) {
  const field=document.createElement('canvas'), hero=document.createElement('canvas');
  const g=field.getContext('2d'), h=hero.getContext('2d');
  let w, height, scale, base, unit, plants;
  function prepare(v) {
    w=v.W; height=v.H; scale=Math.min(1.6,v.dpr);
    field.width=w*scale; field.height=height*scale;
    const rnd=makeRng(75), p=new Painter(g,tex,rnd,field.width,field.height);
    const wide=w>height*1.2;
    base=height*(wide ? .71 : .705);
    unit=Math.min(height*.00222,w*.00435);
    hero.width=hero.height=Math.ceil(unit*210*scale);
    g.scale(scale,scale);
    // overlapping glens
    for(const s of [-1,1]){
      g.save();g.translate(w/2,height*.49);g.scale(s,1);
      p.wash(c=>{
        c.beginPath();c.moveTo(-w*.55,height*.25);
        c.quadraticCurveTo(w*.2,-height*(s===1 ? .2 : .11),w*.6,-height*.06);
        c.lineTo(w*.6,height);c.lineTo(-w*.55,height);c.closePath();
      },s===1?[63,129,115]:[108,153,114],{ew:12,lw:.7,bs:2,box:[-height*.1,height*.24]});
      g.restore();
    }
    function stamp(s,x,y,a) {
      g.drawImage(s.cv,x-s.ax*a,y-s.ay*a,s.w*a,s.h*a);
    }
    const span=Math.min(w,height);
    for(const dir of [-1,1]){
      const at=x=>w*.5+dir*w*x;
      stamp(sp.treeRound[dir+2],at(.35),height*.53,span*.047);
      stamp(sp.treeTall[0],at(.415),height*.535,span*.04);
      if(dir===1) stamp(sp.cottage[2],at(.29),height*.535,span*.027);
      else stamp(sp.sheep[0],at(.26),height*.54,span*.048);
    }
    // An arch of turf flecked with clover.
    const hill=c=>{
      c.beginPath();c.moveTo(-5,height*.54);
      c.quadraticCurveTo(w*.51,height*.62,w+5,height*.525);
      c.lineTo(w+5,height+5);c.lineTo(-5,height+5);c.closePath();
    };
    p.wash(hill,[114,154,98],{ew:15,lw:.8,bs:2,box:[height*.55,height],light:.35});
    g.save(); hill(g);g.clip();
    for(let i=0;i<95;i++){
      const x=rnd()*w, y=height*(.55+rnd()*.37);
      g.fillStyle=rnd()<.5?'#ffe59528':'#145a6424';g.beginPath();
      g.ellipse(x,y,span*(.02+rnd()*.17),span*rnd()*.032,0,0,TAU);g.fill();
    }
    g.restore();
    for(const dir of [-1,1]){
      const at=x=>w*.5+dir*w*x;
      stamp(sp.treeRound[dir<0?5:2],at(.5),height*.615,span*.123);
      for(let i=0;i<7;i++)stamp(sp.bush[i%3],at(.33+rnd()*.23),height*(.64+.17*rnd()),span*(.08+rnd()*.09));
    }
    p.wash(c=>{
      c.beginPath();c.moveTo(-5,height*.675);
      c.quadraticCurveTo(w*.47,height*.86,w+5,height*.65);
      c.lineTo(w+5,height+5);c.lineTo(-5,height+5);c.closePath();
    },[40,100,91],{ew:18,lw:.7,bs:2,box:[height*.71,height],light:.25});
    plants=[];
    for(const dir of [-1,1])for(let i=0;i<48;i++){
      const u=rnd(), y=height*(.6+u*.5), x=w*.5+dir*(unit*50+rnd()*w*.45);
      const a=span*(.033+u*.19)*(.65+rnd()*.6);
      const key=['harebell','tuft','daisy','fern','gold','grass'][i%6];
      const s=sp[key][i%sp[key].length];
      if(i%3===0)plants.push({s,x,y,a,ph:rnd()*TAU});
      else stamp(s,x,y,a);
    }
    for(const side of [-1,1])p.stroke(spiral(w*(.5+.38*side),height*.94,span*.12,2,side),[176,205,134],.24,1.3);
  }
  return function draw(ctx,v,time,P,girl) {
    if(w!==v.W||height!==v.H||scale!==Math.min(1.6,v.dpr))prepare(v);
    ctx.drawImage(field,0,0,w,height);
    for(const {s,x,y,a,ph} of plants){
      ctx.save();ctx.translate(x,y);ctx.transform(1,0,Math.sin(time*1.6+ph)*.08,1,0,0);
      ctx.drawImage(s.cv,-s.ax*a,-s.ay*a,s.w*a,s.h*a);ctx.restore();
    }
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle=rgb(P.tint,P.a);ctx.fillRect(0,0,w,height);ctx.globalCompositeOperation='source-over';
    if(P.night>.05) {
      const x=w*.79, y=height*.535-Math.min(w,height)*.022;
      ctx.globalAlpha=P.night;
      ctx.drawImage(sp.glow,x-23,y-23,46,46);
      ctx.globalAlpha=1;
    }
    ctx.save();ctx.translate(w/2,base);ctx.scale(unit,unit);
    ctx.fillStyle='#29344f49';ctx.beginPath();ctx.ellipse(0,0,48,7,0,0,TAU);ctx.fill();
    const n=hero.width;
    h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,n,n);
    h.setTransform(n/210,0,0,n/210,n/2,n*.91);
    portrait(h,girl,time);paperOver(h,tex,n,n,0,0,.7);
    ctx.drawImage(hero,-105,-191.1,210,210);
    ctx.translate(82*Math.sin(time*.9),-136-44*Math.cos(time*.9)+9*Math.sin(time*2.1));
    ctx.rotate(.48*Math.cos(time*.9));
    ctx.drawImage(sp.glow,-29,-29,58,58);
    butterfly(ctx,time,1);
    ctx.restore();
    for(let i=1;i<=22;i++){
      const x=(.5+.5*Math.sin(i*13.2+time*.075))*w, y=height*(.65+.24*Math.sin(i*7.8+time*.26));
      ctx.globalAlpha=.5+.36*Math.sin(time*1.7+i);ctx.drawImage(sp.glow,x-12,y-12,24,24);
      ctx.fillStyle='#fff5ad';ctx.beginPath();ctx.arc(x,y,1+i%3*.48,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
  };
}
