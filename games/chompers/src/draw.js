// The Nile in three planes: distant washes, the running bank and the cast.
import { SURF, BED, BANK } from './world.js?v=60708529';
import { INK, CREAM, GOLD, DAY, NIGHT } from './palette.js?v=60708529';

const { sin, cos, PI, min, max, floor } = Math;
const TAU = 2 * PI;
const mod = (x, n) => ((x % n) + n) % n;
const rand = i => mod(sin(i * 47.352 + 18.74) * 3827.2, 1);
const mix = (a, b, k) => 'rgb(' + [1,3,5].map(i =>
  Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k)).join(',') + ')';

// A single reusable sheet of fibrous paper. The large scales pool pigment,
// the smallest break up both flat washes and the edges of the drawing.
function paper() {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 512;
  const c = sheet.getContext('2d'), img = c.createImageData(512,512);
  const field = new Float32Array(512*512);
  for (const s of [1,2,4,8,16,32,64,128]) {
    const n = 512/s, sample = Float32Array.from({length:n*n}, () => Math.random()-.5);
    const at = (x,y) => sample[(y%n)*n + x%n];
    for (let y=0; y<512; y++) for (let x=0; x<512; x++) {
      const i=floor(x/s), j=floor(y/s), u=x/s-i, v=y/s-j;
      const f=(at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
      field[y*512+x] += f * (s===1 ? 1.65 : .82);
    }
  }
  field.forEach((v,i) => {
    const j = 4*i;
    img.data[j]=img.data[j+1]=img.data[j+2]=v<0 ? 18 : 255;
    img.data[j+3]=Math.abs(v)*14;
  });
  c.putImageData(img,0,0);
  return sheet;
}

export function createPainter(view) {
  const g=view.getContext('2d',{alpha:false}), grain=g.createPattern(paper(),'repeat');
  let W,H,S,B,F,T,colors;
  const paths = new Map();
  function path(d,fill,edge,width=.25) {
    let p = paths.get(d);
    if (!p) {
      p=new Path2D(d);
      // Only cache literal paths. Moving silhouettes change every frame.
      if (!d.includes('.') && paths.size<180) paths.set(d,p);
    }
    if(fill){g.fillStyle=fill;g.fill(p);}
    if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p);}
  }
  const line=(d,c,w)=>path(d,null,c,w);
  function oval(x,y,a,b,c,angle=0,edge,width=.22) {
    g.beginPath(); g.ellipse(x,y,a,b,angle,0,TAU);
    if(c){g.fillStyle=c;g.fill();}
    if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
  }
  const dot=(x,y,r,c)=>oval(x,y,r,r,c);
  const ring=(x,y,r,c,w)=>oval(x,y,r,r,null,0,c,w);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function wash(y,h,...stops) {
    const f=g.createLinearGradient(0,y,0,y+h);
    stops.forEach((c,i)=>f.addColorStop(i/(stops.length-1),c));
    return f;
  }
  function place(x,y,s=1,r=0,sy=s) {
    g.save();g.translate(x,y);g.rotate(r);g.scale(s,sy);
  }
  const pop=()=>g.restore();
  const curl=(x,y,s,c,r=0)=>{
    place(x,y,s,r);
    line('M-12 3 Q-5 4 -1 4 C6 4 5 -4 0 -3 C-5 -2 -2 3 1 1 Q2 0 0 0',c,.38);pop();
  };
  function resize(w,h) {
    view.width=w;view.height=h;
    S=min(w/156,h/169);
    W=w/S; H=h/S; B=H*.635;
    g.lineJoin=g.lineCap='round';
    return {CX:min(42,W*.115)};
  }

  function palm(x,y,s,tilt,c,light) {
    place(x,y,s,tilt);
    path('M-3 1 Q2 -20 -1 -42 L1 -42 Q5 -18 3 1Z',c);
    for(let i=0;i<8;i++) line('M0 '+(-i*5)+'l3 -2',light,.38);
    place(0,-41,1,.036*sin(T*1.6+x));
    for(const flip of [-1,1]) {
      for(let j=0;j<4;j++) {
        place(0,0,flip*(1-j*.09),flip*(.8-j*.64),1-j*.06);
        path('M0 0 Q8 -17 26 1 L19 -1 L16 -5 L17 -1 L13 -2 L11 -5 L11 -2 Q6 -4 0 0Z',c);
        line('M1 -1 Q10 -10 24 0',light,.35);
        pop();
      }
    }
    dot(1,1,1.6,c);dot(-1,2,1.4,c);pop();pop();
  }
  function sail(x,y,s,c) {
    place(x,y,s,.04*sin(T*1.7+x));
    path('M-14 -3 Q-7 3 9 0 L15 -5 Q1 -2 -14 -3',c);
    line('M-2 -2 L-2 -29 M-7 -32 L12 -10',c,.6);
    path('M-6 -31 Q-2 -17 -10 -6 L12 -10Z',CREAM);
    path('M-6 -31 L12 -10 L-3 -8 Q1 -15 -6 -31','#e7a16888');
    line('M-7 -8 L9 -11 M-5 -27 L6 -13','#c57651',.5);
    path('M-7 -32 l-7 2 6 1Z','#be513d');
    oval(0,2,12,.6,'#ffedc090');pop();
  }
  function panorama(w,p,idle) {
    // The title stays at sunrise, even after a long wait.
    const dusk=idle?0:max(0,min(1,.5-1.15*cos(TAU*(p-.22))));
    colors=DAY.map((c,i)=>mix(c,NIGHT[i],dusk));
    const [blue,light,peach,clay,dune,stone,foam,river,leaf,deep]=colors;
    const u=H/200, span=W/u, horizon=idle?111:96, foot=F/u;
    const cam=w.cam*.06/u;
    place(0,0,u);
    rect(0,0,span,horizon+2,wash(0,horizon,blue,light,peach));
    const sunX=span*(idle?.735:.71+.12*sin(p*TAU)), sunY=horizon-32+sin(T*.15)*2;
    place(sunX,sunY);
    for(let r=18;r<54;r+=6) {
      dot(0,0,r,'#ffe9aa12');ring(0,0,r,'#fff5c970',.28);
    }
    dot(0,0,16,'#fff3b9');dot(0,0,14,'#fffbd9');
    if(dusk>.4){g.globalAlpha=(dusk-.4)/.6;dot(5,-4,12,light);g.globalAlpha=1;}
    pop();
    g.globalAlpha=dusk;
    for(let i=0;i<64;i++) dot(rand(i)*span,rand(i+43)*75,.23+rand(i+21)*.33,CREAM);
    g.globalAlpha=1;
    for(let i=0;i<span/80+3;i++){
      const x=mod(i*88+T*.85-cam*.38,span+125)-55, y=15+rand(i+7)*59;
      place(x,y,.6+.55*rand(i));
      path('M-42 4 Q-16 4 -13 0 Q-10 -3 -5 -2 C1 -12 12 -9 14 -3 Q21 -5 27 2 L46 3 Q-13 6 -42 4','#fff9d852');
      curl(6,0,1,'#fffde486');pop();
    }
    for(let i=0;i<6;i++){
      const x=mod(T*2.4+i*5.4+span*.45,span+44)-22;
      place(x,sunY+6+sin(i)*3,.75+rand(i)*.5);
      const a=2*sin(4*T-i);
      line('M-3 '+a+' Q-1 -1 0 1 Q1 -1 3 '+a,stone,.48);pop();
    }
    // Sand ridges, pyramids and the village on the far bank.
    for(let j=0;j<2;j++)for(let i=-1;i<span/95+2;i++){
      const x=i*95-mod(cam*(.5+j*.25),95);
      oval(x,horizon,73,11+5*sin(i+cam*.02+j),j?dune:clay);
    }
    const period=max(177,span*.86);
    for(let j=-1;j<=span/period+1;j++){
      const x=span*(idle&&span>275?.20:.28)+j*period-mod(cam,period);
      for(const [off,k] of [[-32,.68],[0,1],[39,.54]]) {
        place(x+off,horizon-2,k);
        path('M-39 0 L0 -35 L36 0Z',peach);
        path('M0 -35 L36 0 L-6 0Z',clay);
        path('M0 -35 L-7 -29 L6 -29Z','#fff0bf87');
        for(let a=0;a<5;a++)rect(-6-a*3,-25+4*a,4,.48,'#ae665959');
        pop();
      }
      for(let i=0;i<13;i++){
        const h=4+rand(i+67)*9, bx=x+50+i*6;
        rect(bx,horizon-h,7,h,stone);
        if(i%3===0)dot(bx+3.5,horizon-h,3.5,stone);
        rect(bx+.8,horizon-h,2,h,'#ffd28e77');
        rect(bx+4,horizon-h+2,1,2,CREAM);
        if(i%4===0)palm(bx,horizon,.41,rand(i)-.5,stone,dune);
      }
    }
    rect(0,horizon-2,span,3,stone);
    rect(0,horizon,span,foot-horizon+1,wash(horizon,foot-horizon,foam,river));
    for(let i=0;i<span*1.1;i++){
      const x=rand(i+34)*span, y=horizon+rand(i+90)*(foot-horizon);
      oval(x+sin(i+T)*2,y,1+rand(i)*6,.13+rand(i)*.16,'#fff4bd6e');
    }
    for(let i=0;i<26;i++) oval(sunX+sin(i*43+T*.65)*i*.53,horizon+i,2+rand(i)*6,.36,'#ffebb89c');
    sail(mod(span*.82-T*1.25-cam,span+44)-22,horizon+8,.58,stone);
    const scroll=cam*2.6;
    // Islands have fixed roots as the camera passes, even when the sky scrolls.
    for(let i=floor(scroll/138)-1;i<(span+scroll)/138+1;i++){
      const x=i*138-scroll+rand(i+3)*48, y=horizon+15+rand(i)*8;
      if(idle&&Math.abs(x-span*.5)<span*.23)continue;
      const k=.38+rand(i+11)*.47;
      g.globalAlpha=idle?.87:.53;
      oval(x,y,19+rand(i)*23,4,leaf);
      palm(x+4,y-1,k,.12+rand(i)*.23,leaf,'#fff2b13d');
      if(i%3)palm(x-2,y-1,k*.73,-.3,leaf,'#fff2b13d');
      g.globalAlpha=1;
    }
    if(idle) {
      const s=min(1,span/198);
      palm(-3,foot,.59+s,.20,deep,'#ffdf9366');
      palm(span+5,foot,.5+s*.79,-.18,deep,'#ffdf9366');
    }
    pop();
  }

  function lotus(x,y,s) {
    place(x,y,s,.04*sin(2*T+x));
    oval(0,0,9,1.5,'#336e59');
    for(let i=-2;i<=2;i++)oval(sin(i*.57)*3,-cos(i*.57)*3-1,1.6,4,i%2?'#f7a07c':'#ffe1a0',i*.57);
    dot(0,-2,1.6,GOLD);pop();
  }
  function tuft(x,y,s,seed) {
    place(x,y,s,.05*sin(T+seed));
    for(let i=-3;i<=3;i++){
      place(0,0,.6+.56*rand(i+seed),i*.41);
      path('M0 0 Q-6 -12 0 -22 Q4 -10 0 0',i%2?colors[8]:colors[9]);
      line('M0 0 Q-1 -9 0 -18','#ffd97b70',.4);pop();
    }
    if(seed%3===1 ||seed%4===-1) {
      line('M0 0 Q-2 -13 3 -21',colors[9],.65);
      place(3,-21,.67,.3);
      path('M0 0 Q-10 1 -10 -9 Q0 -4 10 -9 Q10 0 0 0',colors[8]);
      for(let i=-3;i<=3;i++)dot(i*3,-7-i*i*.32,.8,GOLD);
      pop();
    }
    pop();
  }
  function bank(w,idle) {
    const [,,,,,,,river,leaf,deep,sand,earth]=colors;
    const pools=idle?[]:w.pools.filter(p=>p.x1>w.cam&&p.x0<w.cam+W);
    const depth=H-F;
    place(0,F);
    rect(0,0,W,depth,wash(0,min(depth,60),sand,earth,deep));
    for(let j=-1;j<=W/48+1;j++) {
      const x=j*48-mod(w.cam,48);
      place(x,0);
      path('M0 7 Q12 15 24 7 T48 7 L48 16 Q36 9 24 16 T0 16Z','#f7d6914a');
      curl(14,10,.9,'#a15b4959');
      for(let i=0;i<12;i++)oval(rand(i)*48,14+rand(i+9)*28,rand(i+3)*3+.4,.35+rand(i)*.5,i%2?'#ffda8a50':'#723f4845',rand(i)*.5-.25);
      pop();
    }
    let from=0;
    const rim=(to)=>{
      if(to>from){
        rect(from,0,to-from,2.8,deep);rect(from,-.5,to-from,1.3,'#e5db83');
        rect(from,3,to-from,.5,CREAM);
      }
    };
    for(const p of pools) {
      const a=p.x0-w.cam,b=p.x1-w.cam;
      rim(a);from=b;
      const d='M'+a+' 0 c8 0 8 39 16 39 H'+(b-BANK)+' c8 0 8 -39 16 -39Z';
      path(d,wash(0,BED,'#81cfbe','#267b80','#18435b'),deep,.8);
      g.save();g.clip(new Path2D(d));
      for(let i=0;i<(b-a)/13;i++){
        const x=a+i*13;
        path('M'+x+' 2 l-17 36 6 0 15 -36Z','#e5ffcf17');
        oval(x+4,3+sin(T*3+i)*.35,9,.36,CREAM);
        oval(x+sin(T+i)*3,8+rand(i+3)*20,4,.22,'#ddffff42');
        ring(x+cos(T+i),37-mod(T*6+i*9,32),.6+rand(i),'#d8efd982');
        if(i%3===0)tuft(x,40,.36,i);
      }
      g.restore();
    }
    rim(W);
    if(!idle)for(const f of w.decor)lotus(f.x-w.cam,SURF+.3*sin(T+f.ph),.56);
    for(let i=floor(w.cam/42);i<=(W+w.cam)/42;i++){
      const x=i*42-w.cam+rand(i+12)*22;
      if(!idle && !w.poolAt(x+w.cam))tuft(x,0,.32+rand(i)*.4,i);
    }
    if(idle) {
      const k=min(H/180,W/162);
      for(let i=0;i<3;i++){
        tuft(i*11*k,1,k*(1.35-i*.3),i+2);
        tuft(W-i*10*k,1,k*(1.37-i*.33),i+1);
      }
      lotus(W*.81,-1,k);
    }
    pop();
    // Bottom selvage: overlapping papyrus and a scattering of fireflies.
    const scale=min(W/118,H/175), gap=scale*22;
    for(let i=floor(w.cam*1.18/gap)-1;i<(W+w.cam*1.18)/gap+1;i++){
      const x=i*gap-w.cam*1.18;
      const h=scale*(.46+.76*rand(i+8));
      if(i%5===2)lotus(x,H-7*scale,scale*.92);
      tuft(x,H+1,h,i);
      const a=x+sin(T+i)*6, b=H-(22+sin(i*373)*8+cos(T+i)*4)*scale;
      dot(a,b,1.9*scale,'#ffe69220');dot(a,b,.58*scale,'#ffe692c4');
    }
  }

  function shades(x,y,s=1,r=0) {
    place(x,y,s,r);
    path('M-6 -2 H6 L5 1 Q2 5 0 0 Q-2 5 -5 1Z','#172536',GOLD,.56);
    line('M-4 0 l1 -1 M2 0 l1 -1','#98e1ce',.63);pop();
  }
  function plover(x,y,s,fly) {
    place(x,y,s);
    line('M-1 -2 v2 h1 M1 -2 v2 h1','#913d24',.4);
    path('M-6 -5 Q-2 -3 0 -6 Q0 -9 3 -8 Q6 -7 4 -4 C3 -1 -1 1 -6 -5',CREAM,INK,.28);
    path('M4 -7 L8 -6 L4 -5','#cf5929');
    path('M0 -6 Q1 -10 4 -8 L4 -7Z',INK);
    dot(3,-6,.55,INK);oval(2,-4.5,.63,.38,'#ed7650');
    place(0,-4,1,fly?sin(T*15)*1.08:0);
    path('M1 0 Q0 3 -6 -1 Q-1 -2 1 0','#497e81');
    line('M-1 0 L-4 -1','#a8e2ce');pop();pop();
  }
  function croc(w,idle) {
    const c=w.croc, swim=c.mode==='water', dead=c.mode==='dead';
    const k=idle?min(W/65,H/68):1;
    const x=idle?W*.49-16*k:c.cx, y=idle?F:F+c.y;
    const gait=idle||dead?0:sin(c.step*PI);
    if(!swim && (idle||c.mode!=='air'))oval(x+15*k,y+k*.15,k*16,k*.92,'#1b354754');
    place(x,y,k);
    if(w.glow>0 && !dead) {
      // A little train of dancing sparks marks the magnetic catch.
      for(let i=0;i<11;i++) {
        const a=i*1.3+T*3, r=min(1,w.glow)*(.7+.38*cos(a));
        const sx=7-1.55*i, sy=-6+3.7*sin(a);
        dot(sx,sy,r*2,'#ffdb6e55');dot(sx,sy,r,GOLD);dot(sx,sy,r*.64,CREAM);
      }
    }
    if(c.hurtT>0)ring(16,-6,17+sin(T*10),CREAM,.44);
    const bob=idle?.26*sin(T*2):-.44*Math.abs(gait);
    place(0,bob,1,c.mode==='air'?max(-.1,min(.07,c.vy/2200)):0,c.duck?.46:1);
    for(const [a,sign] of [[10,-1],[18,1]]) {
      oval(a-gait*sign,-2,1.65,2.6,INK,-gait*.66*sign);
    }
    // Sweeping tail, ochre belly, overlapping jade scales.
    const tail=swim?sin(T*9)*2:sin(T*3)*.7;
    path('M-2 '+(-8+tail)+' Q3 -3 8 -7 Q15 -12 23 -8 L27 -3 Q4 2 -2 '+(-8+tail),'#207864',INK,.34);
    for(let i=0;i<6;i++){
      place(4+i*2.9,-5.6-min(4,i*1.07),.9);
      path('M-2 1 L-1 -2 Q0 -3 2 1Z','#17635a',INK,.28);pop();
    }
    path('M-1 -6 Q4 -4 9 -8 Q14 -11 22 -9 L25 -3 Q10 3 -1 -6','#54a457');
    path('M2 -4 Q8 -3 14 -4 Q19 -5 23 -7 L26 -3 Q14 3 2 -4','#ecd582');
    for(let i=0;i<4;i++)line('M'+(11+i*2.2)+' -3 l.65 1.6','#a76f42',.16);
    curl(12,-6,.43,'#cce481',.07);
    for(let i=0;i<6;i++)dot(6+i*2,-6-(i%2),.39,'#216f51');
    for(const [a,sign] of [[9,-1],[18,1]]){
      place(a,-3,1,-gait*.8*sign+(swim?.7:0));
      path('M-1 -1 Q-2 1 -1 3 L2 3 Q3 2 1 1 L1 -1','#328250',INK,.24);
      line('M0 3 v-.7 M1 3 v-.7','#e9da87',.28);pop();
    }
    // Hinged smile. The upper snout lifts for each catch.
    const bite=idle?.18+.035*sin(T*2):max(c.chompT,0)*1.3;
    path('M19 -6 Q22 -1 31 -5 Q35 -2 30 -1 Q21 1 19 -6','#ffdf8c',INK,.35);
    path('M20 -5 L31 '+(-4-bite*10)+' L31 -3 Q24 0 20 -5','#793636');
    place(20,-5,1,-bite);
    for(let i=0;i<5;i++){
      place(2+i*2,.72);
      path('M0 0 L.8 1.95 L1.5 0Z','#fffad5');pop();
    }
    path('M-4 -1 C-4 -10 3 -11 4 -4 Q7 -2 10 -4 C15 -7 15 1 10 1 Q2 2 -1 0','#61ad5c',INK,.36);
    path('M-3 -4 Q-1 -11 3 -5 Q-1 -7 -3 -4','#b1d971');
    line('M5 -3 Q8 -2 11 -4','#d4e887',.33);
    dot(11,-2.6,.48,INK);oval(.1,-1.5,1.22,.61,'#ec9662');
    const blink=mod(T,3.6)>3.44||c.duck;
    if(dead)line('M-1 -6 l2 2 m0 -2 l-2 2',INK,.56);
    else if(blink)line('M-1 -5 q1 -1 2 0',INK,.4);
    else {
      oval(.15,-5.1,1.94,2.36,'#ffefb7',0,INK,.23);
      oval(.83,-5,1,1.53,INK);dot(1.12,-5.66,.4,'#fff');
    }
    if(c.shades)shades(.85,-5,.82);
    pop();pop();
    if(swim && c.y<14) {
      oval(13,SURF-c.y,19,.36,'#cbfff0a6');
      oval(5,SURF-c.y+1.4,8,.28,'#cbfff0bd');
    }
    const fly=c.flight;
    plover(18-6*fly,(-19-c.y+2*sin(T*4))*fly+(-13+bob)*(1-fly),.66+.16*fly,fly>.1);
    pop();
  }

  function treasure(w) {
    for(const l of w.loot) {
      const x=l.x-w.cam;
      if(x<-10||x>W+10||l.got>=0)continue;
      const gold=l.kind==='gold';
      place(x,l.y+.62*sin(l.t*3));
      dot(0,0,6.2,'#fff0a350');
      if(gold)ring(0,0,6+sin(T*4),GOLD,.62);
      if(l.kind==='shades')shades(0,0);
      else {
        path('M-4 0 Q-6 -5 0 -4 Q6 -5 4 0 Q5 4 0 4 Q-5 4 -4 0',gold?'#f7a629':'#ea8b65','#803b38',.4);
        path('M-4 -1 Q0 1 4 -1 V1 Q0 3 -4 1Z',INK);
        for(let i=-1;i<=1;i++){
          rect(i*2-.91,-2,1.82,2.25,gold?'#ffe556':'#fffde4');
          rect(i*2-.91,.55,1.82,1.37,gold?'#ffdc48':'#fffde4');
        }
      }
      place(3,-4,.65+.3*sin(l.t*5));
      path('M0 -3 L1 -1 L3 0 L1 1 L0 3 L-1 1 L-3 0 L-1 -1Z','#ffffdf');pop();pop();
    }
  }
  const red='#bd4934', dark='#642e3a';
  function obstacles(w) {
    for(const p of w.plats){
      const x=p.x-w.cam;
      if(x+p.w<0||x>W)continue;
      place(x,p.top);
      const raft=p.kind==='raft';
      rect(0,0,p.w,4,raft?'#7a583c':INK);
      rect(0,.5,p.w,2,raft?'#edba60':'#639386');
      rect(0,-.5,p.w,1,CREAM);
      for(let i=3;i<p.w-2;i+=7)line('M'+i+' 1 l2 2 2 -2',GOLD,.43);
      pop();
    }
    for(const o of w.obs){
      const x=o.x-w.cam;
      if(x+o.w<-8||x>W+6)continue;
      place(x,0);
      switch(o.kind) {
        case 'jar':
          for(let i=0;i<o.n;i++){
            place(3.5,-8*i);
            path('M-2 0 Q-6 -4 -2 -7 L-3 -9 H3 L2 -7 Q6 -4 2 0Z',red,dark,.48);
            rect(-3,-9,6,1.24,dark);
            line('M-3 -5 L-1 -3 L1 -5 L3 -3 M-2 -1 H2',CREAM,.66);
            oval(-2,-6,.7,.46,GOLD);pop();
          }break;
        case 'column':
          rect(1,-o.h,7,o.h,dark);rect(1,-o.h,4,o.h,red);
          for(const y of [-o.h,-3]){
            rect(0,y,9,3,red);rect(0,y+1,9,.7,GOLD);
          }
          curl(5,-9,.62,GOLD,PI/2);break;
        case 'thorns':
          for(let i=0;i<o.w;i+=4){
            place(i,0);
            path('M0 0 L2 -5 L4 0Z',red,dark,.4);pop();
          }break;
        case 'cobra':
          oval(4,-2,5,2,dark);
          place(5,-3-o.rise*10);
          line('M0 0 Q-4 2 0 '+(o.rise*10+1),red,3);
          oval(0,-1,3.7,3.5,dark);dot(1,-1,2,red);dot(-2,-2,.8,GOLD);
          line('M-3 0 l-3 1',red,.48);pop();break;
        case 'scarab':
          oval(12,-3,4,3,dark);
          for(let i=0;i<3;i++)line('M'+(9+i*2)+' -2 l'+sin(T*21+i)+' 2',dark,.7);
          dot(5,-4,4.3,red);curl(5,-4,.65,GOLD,-T*4);dot(11,-4,.65,CREAM);break;
        case 'ibis':
          place(7,o.y-3);
          oval(0,0,6,2.8,dark);dot(-5,-2,2.4,red);dot(-6,-2,.5,CREAM);
          line('M-6 -2 Q-10 -3 -11 0',dark,.8);
          place(0,-1,1,.68*sin(T*7));
          path('M-2 1 Q-1 -7 9 -9 Q8 -2 3 0Z',red,dark,.38);
          line('M0 -1 L6 -6',GOLD,.38);pop();pop();break;
        case 'log':
          place(0,SURF+o.bob);
          rect(0,-2,20,4,dark);rect(0,-2,20,2,red);dot(2,0,2.3,'#e79250');ring(2,0,1.25,dark,.42);
          line('M7 -1 l3 -3 M16 0 l-2 -3',dark,1.4);pop();break;
        case 'boat':
          line('M17 2 v'+(o.hook-2)+' q0 4 -3 0',dark,.92);
          sail(13,4,1,dark);
          path('M5 -20 L18 -6 H4Z',red);
          line('M0 0 H26',red,1.5);break;
        case 'hippo':
        case 'nose': {
          const small=o.kind==='nose';
          place(small?6:13,small?36:8,.95);
          if(!small)oval(0,16,12,20,'#6f4961');
          for(const i of [-6,6]){
            dot(i,-6,3.2,dark);dot(i,-6,1.8,CREAM);dot(i-1,-6,.8,INK);
          }
          oval(0,2,11,7,'#945470');
          oval(0,6,8,1+(o.yawn||0)*6,dark);
          oval(0,-(o.yawn||0)*6,10,5,'#c07780');
          for(const i of [-5,5])dot(i,-(o.yawn||0)*6,1.3,dark);
          pop();break;
        }
        case 'catfish':
          place(5,o.yy??o.y);
          path('M2 0 L8 -3 L8 3Z',red);
          oval(0,0,5.6,3,dark);dot(-3,-1,.94,GOLD);
          line('M-4 0 q-4 -1 -4 2 M-4 1 q-3 0 -3 3',dark,.48);pop();break;
      }
      pop();
    }
  }
  function render(w,{t,p,hint}) {
    T=t;
    const idle=w.idle;
    // Ease the bank down only on big jumps from a high ledge.
    const headroom=19+60*H/innerHeight;
    F=idle?H*.74:max(B,headroom-w.croc.y);
    g.setTransform(S,0,0,S,0,0);
    panorama(w,p,idle);bank(w,idle);
    if(!idle){
      place(0,F);obstacles(w);treasure(w);pop();
    }
    croc(w,idle);
    for(const f of w.fx){
      const x=f.x-w.cam,y=f.y+F;
      g.globalAlpha=max(0,f.life/f.max);
      if(f.kind==='shades')shades(x,y,1,f.life*8);
      else if(f.bubble)ring(x,y,1.2,CREAM,.29);
      else dot(x,y,.85,f.col==='gold'?GOLD:f.col==='water'?'#abffed':CREAM);
    }
    g.globalAlpha=1;
    g.resetTransform();
    rect(0,0,view.width,view.height,grain);
    if(hint){
      const d=view.width/innerWidth, inset=innerHeight<480?31:48;
      for(const up of [false,true]){
        place((up?innerWidth-49:49)*d,(innerHeight-inset)*d,d*(innerHeight<480?.82:1));
        g.globalAlpha=(up?hint.up:hint.down)?1:max(.69,hint.a);
        dot(0,0,27,INK);ring(0,0,25,CREAM,1.5);
        place(0,0,1,up?0:PI);
        line('M-10 0 L0 -10 L10 0 M0 -10 V11',CREAM,3);
        pop();pop();
      }
    }
  }
  return {resize,render,lo:view};
}
