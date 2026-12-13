import { Painter, mk } from './paint.js?v=44837067';

export const skies = [
  ['Reed lake',131,'#101930','#205064','#efb683','#527586','#284c60','#103545'],
  ['Orchard',147,'#211d39','#83455b','#ffbc71','#955760','#60374c','#37233e'],
  ['Sleeping town',165,'#11152f','#434477','#d99893','#625485','#423a68','#252447'],
  ['Old forest',110,'#09222f','#1c5351','#d5c178','#43756b','#235653','#103837'],
  ['Lighthouse',123,'#20203c','#485d81','#f3b094','#846c89','#424a6c','#2b304e']
];
const tau=Math.PI*2, cream='#fff0bf', dark='#091d2b';
export function oval(c,x,y,r,color,h=r,a=0){
  c.beginPath(); c.ellipse(x,y,r,h,a,0,tau); c.fillStyle=color; c.fill();
}
export function ring(c,x,y,r,color,w=1){
  c.beginPath(); c.arc(x,y,r,0,tau); c.strokeStyle=color; c.lineWidth=w; c.stroke();
}
function shape(c,d,fill,line,w=1){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p)}
}
function halo(c,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffde8b99');g.addColorStop(.38,'#ffcf6a33');g.addColorStop(1,'#ffcf6a00');
  oval(c,x,y,r,g);
}
export function star(c,x,y,r,color=cream){
  c.save();c.translate(x,y);c.scale(r,r);
  shape(c,'M0 -1.4Q.08 -.1 1 0Q.08 .1 0 1.4Q-.08 .1 -1 0Q-.08 -.1 0 -1.4',color);c.restore();
}
function curl(c,x,y,r,color){
  c.beginPath();
  for(let i=0;i<75;i++){
    const a=i*.165, k=r*(1-i/75);c.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k);
  }
  c.strokeStyle=color;c.lineWidth=Math.max(.7,r*.05);c.stroke();
}

// Each colour has its own little cut-paper seal. Keep the silhouette readable at 20px.
const pigments=[
  ['#ef715c','#a33949','#ffba84','M0 21C-5 13 -30 -2 -17 -15Q-9 -23 0 -10Q9 -23 17 -15C30 -2 5 13 0 21'],
  ['#5bbfe3','#2764ad','#a9f4fc','M0 -23C-5 -12 -17 -2 -17 6A17 16 0 0 0 17 6C17 -2 5 -12 0 -23'],
  ['#ffbf47','#bc692a','#fff18a','M0 -23L6 -7 23 -7 10 4 14 20 0 11 -14 20 -10 4 -23 -7 -6 -7Z'],
  ['#83d28a','#24775c','#cdf58c','M-16 19C-27 -10 2 -12 18 -22C23 5 10 22 -11 18L9 -9Z'],
  ['#b493e0','#714b9f','#f2c5ff','M10 -20A22 22 0 1 0 21 11A19 19 0 0 1 10 -20'],
  ['#ec75b3','#a63279','#ffb8ec','M0 -23L17 0 0 23 -17 0Z']
];
export const inks=pigments.map(p=>p[0]);
export const bubbles=pigments.map(([base,shadow,light,seal],i)=>{
  const cv=mk(128,128), c=cv.getContext('2d'), p=new Painter(c,57+i);
  oval(c,64,65,62,'#071e2eac');oval(c,64,63,59,shadow);
  c.save();c.beginPath();c.arc(64,63,58,0,tau);c.clip();
  p.wash(p.blob(62,52,58,58,24,.035),base,{amt:.12,alpha:.4});
  p.wash(p.blob(50,29,48,30,15,.08,-.35),light,{amt:.21,alpha:.065});
  for(let k=0;k<23;k++){
    const x=p.r(128),y=p.r(128),r=p.r(3,25);
    oval(c,x,y,r,p.pick([light+'28',shadow+'10',cream+'17']));
  }
  c.translate(64,65);shape(c,seal,shadow+'af');c.translate(0,-3);shape(c,seal,'#fff9dcdb');
  shape(c,'M-43 -23Q-29 -55 5 -49Q-25 -44 -43 -23',cream);
  oval(c,-39,-32,10,'#fffcecc9',5,-.74);oval(c,-48,-17,3.2,cream);
  shape(c,'M-4 51Q32 53 47 18Q35 58 -4 51',light);
  c.restore();ring(c,64,63,57,light+'ba',2);p.grain(.49);return cv;
});

function cottage(c,x,y,s,roof){
  c.save();c.translate(x,y);c.scale(s,s);
  shape(c,'M-19 0V-24L0 -46 19 -24V0Z','#b58370');
  shape(c,'M-19 0V-24L0 -46V0Z','#e2ae7d');
  shape(c,'M-25 -21L-16 -33V-44H-10V-39L0 -51 26 -21 17 -24 0 -42 -16 -23Z',roof);
  c.fillStyle=roof;c.fillRect(-4,-16,8,16);
  for(const i of [-11,11]){c.fillStyle=cream;c.fillRect(i-2.5,-19,5,8);halo(c,i,-15,12)}
  c.restore();
}

// Entire landscape is printed once per resize. Lights, the fox and water move on top.
export function printSky(c,w,h,index,cover){
  const P=new Painter(c,742+index), u=Math.min(w,h), [, ,night,mid,low,far,near,bank]=skies[index];
  const g=c.createLinearGradient(0,0,0,h);[night,mid,low,mid,night].forEach((color,i)=>g.addColorStop([0,.47,.71,.78,1][i],color));
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<65;i++){
    const x=P.r(w),y=P.r(h*.71),r=P.r(.04,.37)*u;
    P.wash(P.blob(x,y,r,r*P.r(.15,.72),13,.12,-.2),P.pick([low,night,far]),{alpha:.018,layers:4,amt:.22});
  }
  for(let i=0;i<180;i++) oval(c,P.r(w),P.r(h*.59),P.r(.35,1.25),'#fff5d287');
  const moonX=w*(cover?.79:.76), moonY=h*(cover?.56:.58), r=u*.072;
  halo(c,moonX,moonY,4.5*r);
  for(const k of [1.14,1.26,1.72,2.5])ring(c,moonX,moonY,k*r,'#fbe5a850');
  oval(c,moonX,moonY,r,cream);oval(c,moonX-r*.08,moonY-r*.09,r*.91,'#fff8d5');
  for(let i=0;i<10;i++)oval(c,moonX+P.g()*r*.48,moonY+P.g()*r*.48,P.r(.04,.26)*r,'#ebbd6721');
  for(let k=0;k<3;k++){
    const base=h*(.628+k*.047), ridge=P.ridge(base,h*(k===0?.078:.039),w*(.09+k*.04));
    const color=[far,near,bank][k];
    if(k===2){
      let n=[3,2,12,0,1][index];
      for(let i=0;i<n;i++){
        const x=w*(.16+i*.64/Math.max(1,n-1));cottage(c,x,ridge(x)+u*.006,u*P.r(.0008,.00145),bank);
      }
      if(index===4){
        const x=w*.22,y=ridge(x);c.save();c.translate(x,y);c.scale(u/550,u/550);
        shape(c,'M-13 4L-7 -67H7L13 4Z','#f4c695');shape(c,'M-10 -23L-9 -40H9L10 -23Z','#ce6553');
        shape(c,'M-10 -68H10V-72L0 -84 -10 -72Z',dark);oval(c,0,-65,6,cream);halo(c,0,-65,34);c.restore();
      }
    }
    for(let i=0;i<42;i++){
      const x=P.r(w),y=ridge(x),a=u*P.r(.012,.063)*(index===3?2:1);
      if(k===2&&index!==1&&index!==3)continue;
      if(index===1){oval(c,x,y-a*.52,a*.51,color);oval(c,x-a*.18,y-a*.7,a*.063,'#ffac62');}
      else {
        c.save();c.translate(x,y+3);c.scale(a/50,a/50);
        shape(c,'M-13 0L-6 -14 -11 -13 -4 -28 -7 -27 0 -50 7 -27 4 -28 11 -13 6 -14 13 0Z',color);
        shape(c,'M0 -40L0 -6M0 -16L6 -22M0 -23L-4 -27',null,'#ffefcf38',1);
        c.restore();
      }
    }
    const pts=P.under(ridge,-50,w+50,h*.78,7);P.trace(pts);c.fillStyle=color;c.fill();
    P.wash(pts,night,{layers:5,alpha:.023,amt:.025});
    for(let j=0;j<3;j++){
      c.beginPath();for(let x=0;x<=w;x+=3)c.lineTo(x,ridge(x)+u*(.013+j*.008));
      c.strokeStyle='#ffdcaa22';c.lineWidth=.8;c.stroke();
    }
  }
  const water=c.createLinearGradient(0,h*.765,0,h);water.addColorStop(0,mid);water.addColorStop(1,night);
  c.fillStyle=water;c.fillRect(0,h*.765,w,h);
  for(let i=0;i<290;i++){
    let x=P.r(w),y=P.r(.765,.995)*h;oval(c,x,y,P.r(.003,.053)*u,Math.abs(x-moonX)<u*.08?'#ffdc9877':'#d6ede321',P.r(.3,1.7));
  }
  for(const side of [0,1]){
    c.save();if(side){c.translate(w,0);c.scale(-1,1)}
    for(let k=0;k<2;k++){
      const color=k?dark:bank;
      for(let i=0;i<34;i++){
        const x=P.r(w*.29),y=h*(.89+k*.068)+x*.12;
        oval(c,x,y,u*P.r(.05,.16),color,u*.08);
        const a=P.r(.03,.24)*u*(1-x/(w*.35));
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-a*.16,y-a*.58,x+a*.11,y-a);c.strokeStyle=color;c.lineWidth=2;c.stroke();
        oval(c,x+a*.11,y-a,a*.035,color,a*.12,.24);
        if(i%4===0)oval(c,x+a*.11,y-a,a*.015,'#e7ba7f',a*.074,.24);
      }
    }
    for(let i=0;i<7;i++)curl(c,i*u*.043,h*.985+Math.sin(i)*u*.012,u*P.r(.012,.026),'#60938d6b');
    for(let j=0;j<5;j++){
      c.save();c.translate(j*u*.047,h*.997);c.rotate(.24+P.r(.4));
      const len=P.r(.066,.169)*u;
      shape(c,`M0 0Q${-len*.22} ${-len*.6} 0 ${-len}`,null,'#61968d',1);
      for(let i=0;i<5;i++){
        const y=-len*(.18+.145*i), r=len*(.16-i*.016);
        for(const a of [-1,1])oval(c,-len*.08+a*r*.65,y,r*.38,P.pick(['#306064','#406f6a','#50817b']),r,a*.96);
      }
      oval(c,0,-len,len*.045,'#e1a464',len*.075);c.restore();
    }
    // Hanging boughs, paired willow leaves and seed lanterns
    for(let i=0;i<13;i++){
      const x=P.r(.235)*w, l=(.27-x/w)*u*P.r(.5,1.9);
      shape(c,`M-5 0 Q${x} -15 ${x} ${l}`,null,bank,1.6);
      for(let j=0;j<l;j+=u*.027){
        const s=Math.sqrt(j/l),xx=x*s*(2-s),a=u*P.r(.013,.032);
        oval(c,xx+(j%(u*.054)<u*.027?-1:1)*a*.44,j,a*.32,P.pick([bank,dark,near]),a,j%(u*.054)<u*.027?.68:-.68);
      }
      if(i%4===0){oval(c,x,l,u*.006,'#efb968',u*.012);halo(c,x,l,u*.04)}
    }
    c.restore();
  }
  P.grain(.49);
}

export function fox(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);
  oval(c,0,13,138,dark,16);oval(c,0,7,113,'#24474b',9);
  for(let i=0;i<5;i++)curl(c,-76+i*38,13,8,'#74958a');
  shape(c,'M-37 3Q-65 -28 -16 -69Q24 -49 14 5Z','#bf5138');
  shape(c,'M-8 1Q-29 -14 -18 -50L16 -56Q22 -36 8 -1Z','#ffe2a4');
  shape(c,'M-45 -7C-125 7 -114 -77 -67 -73C-106 -37 -45 -37 -27 -22Q-15 -13 -2 -10Q28 -1 43 -18Q45 22 -45 -7','#e57639');
  shape(c,'M-100 -49Q-90 -74 -67 -73Q-88 -55 -70 -42L-81 -44 -78 -36 -90 -42 -91 -35Z','#ffedc1');
  curl(c,-68,-18,13,'#ffd185');
  shape(c,'M-65 -31Q-46 -28 -32 -14M-64 -27Q-45 -22 -41 -17M-80 -28Q-88 -23 -83 -18',null,'#ffbf76',1.3);
  shape(c,'M-39 -22L-33 -28 -31 -21 -26 -26 -24 -18',null,'#ec9352',1.4);
  c.translate(-1,-61+Math.sin(t*2)*1.5);c.rotate(.09*Math.sin(t*.9));
  shape(c,'M-39 -37L-10 -18Q2 -21 13 -18L39 -37 32 -5 39 5 32 6 36 10Q16 11 2 31Q-16 12 -36 10L-32 6 -40 4 -32 -5Z','#f58a42');
  shape(c,'M-32 -26L-16 -15 -28 -9ZM32 -26L16 -15 28 -9Z','#833535');
  shape(c,'M-36 5Q-10 -3 2 21Q13 -3 36 5Q21 11 2 31Q-13 12 -36 5','#fff1c7');
  for(const a of [-1,1]){
    const b=Math.sin(t*1.7)>.978?1:5;oval(c,a*14,4,3,dark,b);
    if(b>1)oval(c,a*14+1,2,1,cream);
  }
  oval(c,2,24,4,dark,3);star(c,0,-8,4);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)oval(c,side*(19+i*3),9-i%2*3,.83,'#ca6d41');
    shape(c,`M${side*8} -8q${side*5} -6 ${side*11} -4`,null,'#ffe178',1.2);
  }
  c.restore();
}
export function animateSky(c,w,h,t,cover){
  const u=Math.min(w,h);
  for(let i=0;i<64;i++){
    const z=(i*.618)%1,x=w*z+Math.sin(t*.4+i)*12,y=h*((i*.139)%1)+Math.cos(t*.54+i)*10;
    c.globalAlpha=.45+.39*Math.sin(i+t*1.35);
    if(i%3===0){halo(c,x,y,10);oval(c,x,y,1.6,cream)}else star(c,x,y,1.3+i%4);
  }
  c.globalAlpha=1;
  for(let i=0;i<28;i++)oval(c, w*(cover?.79:.76)+u*.055*Math.sin(i*12.42+t*.5),h*(.77+.005*i),u*(.018+.012*Math.sin(i+t)),'#ffdd8a66',.8);
  if(cover){
    const s=Math.min(w/340,h/435);fox(c,w*.5,h*.86,s,t);
    const x=w*.5+s*(64+14*Math.sin(t)),y=h*.845-s*(66+10*Math.sin(t*2));
    halo(c,x,y,s*31);star(c,x,y,s*6);
  }
}
