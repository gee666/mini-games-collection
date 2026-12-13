import { Sound } from './audio.js?v=44837067';
import { skies, fox, printSky, animateSky, oval, star, ring, bubbles, inks } from './sky.js?v=44837067';
import { gameStorage } from '../../../shared/storage.js?v=44837067';
import { soundPanel } from '../../../shared/sound-panel.js?v=44837067';

const $ = id => document.getElementById(id);
const canvas = $('board'), c = canvas.getContext('2d'), land = $('land').getContext('2d');
const store = gameStorage('bubbles'), sound = new Sound();
store.adopt('wins', 'bubles.wins');
const wins = (store.get('wins', []) || []).filter(w => w && w.s > 0);
const fmt = n => n.toLocaleString('en-US');
soundPanel({
  store, button: $('snd'),
  onChange({ music, fx }, which, done) {
    sound.setLevels(music, fx);
    if (which && (music || fx)) sound.start();
    if (which === 'fx' && done && fx) sound.note(4);
  }
});

const R=.5, RH=Math.sqrt(3)/2, HIT=.72;
let COLS, W, LAUNCH, LOSE, G, shot, undo, aim, pointer;
let w,h,size,left,top,time=0,slide=0,swapTime=0,ending=0;
let mode='title', world=Number(store.get('sky',0))||0, effects=[], tip='', tipUntil=0;
if(!skies[world])world=0;
let cheer=0,swapTap=false;
const X = x => left+x*size, Y = y => top-y*size;
const compact = () => matchMedia('(max-height:530px) and (min-aspect-ratio:13/10)').matches;
const shiftOf = (r) => (G.topShift + r) & 1;
const cellX = (r, c) => R + c + (shiftOf(r) ? 0.5 : 0);
const cellY = (r) => -(R + r * RH);
const get = (r, c) => (r >= 0 && r < G.rows.length && c >= 0 && c < COLS ? G.rows[r][c] : null);
function neighbors(r, c) {
  const s = shiftOf(r);
  return [[r, c - 1], [r, c + 1], [r - 1, c + (s ? 0 : -1)], [r - 1, c + (s ? 1 : 0)], [r + 1, c + (s ? 0 : -1)], [r + 1, c + (s ? 1 : 0)]];
}
function eachOrb(fn) { for (let r = 0; r < G.rows.length; r++) for (let c = 0; c < COLS; c++) { const b = G.rows[r][c]; if (b) fn(b, r, c); } }
function present() { const s = new Set(); eachOrb((b) => s.add(b.color)); return [...s]; }
function pickColor() { const p = present(); return p.length ? p[(Math.random() * p.length) | 0] : (Math.random() * 6) | 0; }
function trimRows() { while (G.rows.length && G.rows[G.rows.length - 1].every((b) => !b)) G.rows.pop(); }

// Trace once so the dotted guide and the released shot always use the same path.
function simulate(dx, dy) {
  let x = LAUNCH.x, y = LAUNCH.y;
  const path = [[x, y]], ds = 0.08;
  for (let i = 0; i < 6000; i++) {
    x += dx * ds; y += dy * ds;
    if (x < R) { x = 2 * R - x; dx = -dx; path.push([R, y]); }
    else if (x > W - R) { x = 2 * (W - R) - x; dx = -dx; path.push([W - R, y]); }
    if (y >= -R) { y = -R; break; }
    const r0 = Math.round((-y - R) / RH);
    let hit = false;
    for (let r = Math.max(0, r0 - 1); r <= r0 + 1 && !hit; r++) {
      const row = G.rows[r]; if (!row) continue;
      for (let c = 0; c < COLS; c++) {
        if (!row[c]) continue;
        const ex = cellX(r, c) - x, ey = cellY(r) - y;
        if (ex * ex + ey * ey < HIT * HIT) { hit = true; break; }
      }
    }
    if (hit) break;
  }
  path.push([x, y]);
  // nearest empty cell that touches something
  const r0 = Math.round((-y - R) / RH);
  let best = null, bd = 1e9;
  for (let r = Math.max(0, r0 - 2); r <= r0 + 2; r++) for (let c = 0; c < COLS; c++) {
    if (get(r, c)) continue;
    if (r > 0 && !neighbors(r, c).some(([a, b]) => get(a, b))) continue;
    const ex = cellX(r, c) - x, ey = cellY(r) - y, d = ex * ex + ey * ey;
    if (d < bd) { bd = d; best = [r, c]; }
  }
  return { path, cell: best, x, y };
}

// What will this shot do? Works on the live grid plus one pretend orb.
function analyze(cell, color) {
  const [r0, c0] = cell, key = (r, c) => r * 32 + c;
  const at = (r, c) => (r === r0 && c === c0 ? { color } : get(r, c));
  const group = [[r0, c0]], seen = new Set([key(r0, c0)]);
  for (let i = 0; i < group.length; i++) for (const [r, c] of neighbors(group[i][0], group[i][1])) {
    const b = at(r, c);
    if (b && b.color === color && !seen.has(key(r, c))) { seen.add(key(r, c)); group.push([r, c]); }
  }
  if (group.length < 3) return { group: [], drops: [] };
  const held = new Set(), q = [];
  for (let c = 0; c < COLS; c++) if (at(0, c) && !seen.has(key(0, c))) { held.add(key(0, c)); q.push([0, c]); }
  for (let i = 0; i < q.length; i++) for (const [r, c] of neighbors(q[i][0], q[i][1])) {
    if (at(r, c) && !seen.has(key(r, c)) && !held.has(key(r, c))) { held.add(key(r, c)); q.push([r, c]); }
  }
  const drops = [];
  eachOrb((b, r, c) => { if (!seen.has(key(r, c)) && !held.has(key(r, c))) drops.push([r, c]); });
  return { group, drops };
}

function layout(){
  w=innerWidth; h=innerHeight;
  const dpr=Math.min(devicePixelRatio,2,2100/Math.max(w,h));
  for(const ctx of [land,c]){
    ctx.canvas.width=Math.round(w*dpr);ctx.canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  printSky(land,w,h,world,mode!=='play');
  if(mode!=='play')return;
  const inset=$('hud').getBoundingClientRect().top;
  const head=compact()?inset+3:inset+54;
  const foot=Math.max(8,parseFloat(getComputedStyle(document.body).paddingBottom)||0);
  const available=h-head-foot;
  size=Math.min((w-(compact()?178:16))/W,available/(1.63-LAUNCH.y));
  left=(w-W*size)/2;
  top=head+Math.max(0,available-size*(1.63-LAUNCH.y))*.32;
  pointer=aim=null;
}

function hud(){
  $('score').textContent=fmt(G.score);
  $('undo').disabled=!undo||!!shot;
  $('pips').innerHTML=Array.from({length:G.cap},(_,i)=>'<i class="'+(i<G.lives?'lit':'')+'"></i>').join('');
  $('pips').ariaLabel=G.lives+' misses until next row';
}
function hint(message,duration=2){tip=message;tipUntil=time+duration}
function start(){
  sound.start();sound.setRoot(skies[world][1]);
  $('title').classList.remove('on');$('end').classList.remove('on');$('hud').classList.add('on');
  mode='play'; undo=shot=aim=pointer=null; effects=[]; ending=slide=cheer=0;swapTime=-1;
  COLS=h>w*1.14?10:14; W=COLS+.5;
  LOSE=COLS===10?Math.max(13,Math.min(19,Math.floor(h/w*10)-3)):12;
  LAUNCH={x:W/2,y:-(R+LOSE*RH+1.14)};
  G={rows:[],topShift:0,score:1000000,shots:0,lives:5,cap:5,streak:0};
  // Knit short pairs along a scalloped edge. No colour is required to start a chain.
  const depth=COLS===10?Math.floor(LOSE*.54):7;
  const heights=Array.from({length:COLS},(_,i)=>depth+Math.round(Math.cos((i+.5)*Math.PI*4/COLS)));
  for(let r=0;r<=depth;r++){
    const row=[];
    for(let i=0;i<COLS;i++){
      let color=Math.floor(Math.random()*6);
      if(i%2&&row[i-1]&&Math.random()<.82)color=row[i-1].color;
      row.push(r<heights[i]?{color}:null);
    }
    G.rows.push(row);
  }
  G.cur=usefulColor(); G.next=usefulColor(G.cur);
  layout();hud();hint('Tap the launcher to swap',3);
}

// Find reachable colours, favouring pairs. A clear board never deals an extinct colour.
function usefulColor(avoid){
  const good=new Set(),edge=new Set();
  for(let a=-1.12;a<1.13;a+=.048){
    const {cell}=simulate(Math.sin(a),Math.cos(a));if(!cell)continue;
    for(const [r,i] of neighbors(...cell)){
      const b=get(r,i);if(!b)continue;
      edge.add(b.color);
      if(neighbors(r,i).some(p=>get(...p)?.color===b.color))good.add(b.color);
    }
  }
  const choices=[...(good.size&&Math.random()<.84?good:edge)];
  if(choices.length>1&&choices.includes(avoid))choices.splice(choices.indexOf(avoid),1);
  return choices.length?choices[Math.floor(Math.random()*choices.length)]:pickColor();
}
function finish(won){
  mode='end';$('hud').classList.remove('on');$('end').classList.add('on');
  $('endTitle').textContent=won?'Sky cleared!':'Sky full';
  $('endText').textContent=fmt(G.score)+' left · '+G.shots+(G.shots===1?' shot':' shots');
  if(won){
    wins.push({s:G.score,n:G.shots,t:Date.now()});wins.sort((a,b)=>b.s-a.s||a.n-b.n);store.set('wins',wins);
    sound.win();
  }else sound.lose();
  $('endBest').textContent=wins.length?'Best clear: '+fmt(wins[0].s):'';
  $('replay').textContent=won?'Next sky':'Try again';
  $('replay').onclick=()=>{if(won)changeSky((world+1)%skies.length);start()};
  layout();
}
function changeSky(i){
  world=i;store.set('sky',i);sound.setRoot(skies[i][1]);
  [...$('worlds').children].forEach((b,j)=>b.classList.toggle('cur',i===j));
}
skies.forEach(([name],i)=>{
  const b=document.createElement('button');b.textContent=name;b.classList.toggle('cur',i===world);
  b.onclick=()=>{changeSky(i);$('menu').close();layout();hint(name)};
  $('worlds').append(b);
});
$('settings').onclick=()=>{pointer=aim=null;$('menu').showModal()};
$('menu').querySelector('.close').onclick=()=>$('menu').close();
$('again').onclick=()=>{$('menu').close();start()};
$('begin').onclick=start;
$('undo').onclick=()=>{
  if(!undo||shot)return;
  G=undo;undo=pointer=aim=null;effects=[];slide=ending=0;hud();hint('Shot undone',1.1);sound.bounce();
};

function swap(){
  if(shot||ending)return;
  [G.cur,G.next]=[G.next,G.cur];swapTime=time;tipUntil=0;sound.bounce();
  if(aim)aim.result=analyze(aim.cell,G.cur);
}
function point(e){
  const dx=e.clientX-X(LAUNCH.x),dy=Y(LAUNCH.y)-e.clientY;
  if(dy<size*.55){aim=null;return}
  const angle=Math.max(-1.31,Math.min(1.31,Math.atan2(dx,dy)));
  aim=simulate(Math.sin(angle),Math.cos(angle));
  if(aim.cell)aim.result=analyze(aim.cell,G.cur);else aim=null;
}
function ready(){return mode==='play'&&!shot&&!ending&&!$('menu').open}
canvas.onpointerdown=e=>{
  if(!ready()||pointer!==null||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;
  point(e);
  swapTap=!aim&&Math.abs(e.clientY-Y(LAUNCH.y))<Math.max(26,size)&&
    Math.abs(e.clientX-X(LAUNCH.x-1))<Math.max(45,size*1.9);
};
canvas.onpointermove=e=>{
  if(ready()&&(pointer===e.pointerId||(pointer===null&&e.pointerType==='mouse')))point(e);
};
canvas.onpointerleave=()=>{if(pointer===null)aim=null};
canvas.onpointercancel=()=>{pointer=aim=null};
canvas.onpointerup=e=>{
  if(pointer!==e.pointerId||!ready())return;
  point(e);pointer=null;
  if(aim){
    undo=structuredClone(G);G.shots++;shot={...aim,x:LAUNCH.x,y:LAUNCH.y,step:1};
    sound.shoot();tipUntil=0;aim=null;hud();
  }else if(swapTap&&Math.abs(e.clientX-X(LAUNCH.x-1))<Math.max(45,size*1.9))swap();
};
addEventListener('keydown',e=>{
  if(!ready()||e.target.tagName==='BUTTON')return;
  if(e.key===' '){e.preventDefault();swap()}
});
function fly(dt){
  let d=dt*35;
  while(shot&&d>0){
    const [x,y]=shot.path[shot.step],dx=x-shot.x,dy=y-shot.y,len=Math.hypot(dx,dy);
    if(len>d){shot.x+=dx*d/len;shot.y+=dy*d/len;break}
    shot.x=x;shot.y=y;d-=len;
    if(++shot.step===shot.path.length)landShot();else sound.bounce();
  }
}
function landShot(){
  const {cell:[row,col],result:{group,drops}}=shot;shot=null;sound.land();
  while(G.rows.length<=row)G.rows.push(Array(COLS).fill(null));
  G.rows[row][col]={color:G.cur};
  if(group.length){
    G.score-=group.length*10+drops.length*5;G.streak++;
    for(const cells of [group,drops])cells.forEach(([r,i],j)=>{
      const fall=cells===drops;
      effects.push({x:cellX(r,i),y:cellY(r),color:get(r,i).color,age:-Math.min(.19,j*.028)-(fall?.12:0),fall,j});
      G.rows[r][i]=null;
    });
    trimRows();cheer=time+1;
    if(G.streak%3===0&&G.lives<G.cap){G.lives++;hint('Three in a row! +1 light')}
    else if(drops.length)hint(drops.length+' dropped · '+drops.length*5+' saved',1.6);
    else if(group.length>=7)hint(group.length+' in one shot!',1.4);
  }else{
    G.streak=0;G.lives--;sound.miss();
    if(!G.lives){
      const colors=present();
      G.rows.unshift(Array.from({length:COLS},()=>({color:colors[Math.floor(Math.random()*colors.length)]})));
      G.topShift^=1;slide=1;G.cap=G.cap>2?G.cap-1:5;G.lives=G.cap;sound.descend();
    }else if(G.lives===1)hint('One miss until a new row');
    else if(G.shots<5&&G.lives===4)hint('Misses dim the lights');
  }
  if(!G.rows.length||G.rows.length>LOSE){ending=time+1.1;hud();return}
  const left=present();
  G.cur=left.includes(G.next)?G.next:usefulColor();
  G.next=usefulColor(G.cur);hud();
}

function bubble(x,y,color,d=size){
  c.drawImage(bubbles[color],x-d/2,y-d/2,d,d);
}
function drawCover(){
  if(mode==='end'&&!G.rows.length){
    // Freed seals drift up the edges of the lake.
    for(let i=0;i<18;i++){
      const k=(.061*i+(time-ending)*.093)%1;
      const side=i%2===0?1:-1;
      const x=w*(.5+side*(.23+.17*Math.sin(i*39)**2)) + 9*Math.sin(6*k+i);
      c.globalAlpha=Math.sin(Math.PI*k)*.9;
      star(c,x,h*(1-k),Math.min(w,h)*(.008+.012*Math.sin(i)**2),inks[i%6]);
    }
    c.globalAlpha=1;
  }
  const d=Math.min(h*.093,w*.13,98);
  for(let i=-2;i<=2;i++){
    const x=w/2+i*d*1.06,y=h*.146+(i*i*.118+.043*Math.sin(time*1.8+i))*d;
    if(mode==='end'&&(G.rows.length||h<530))continue;
    bubble(x,y,[3,0,2,1,4][i+2],d*(1.1-.09*Math.abs(i)));
    if(i%2===0)star(c,x-d*.39,y-d*.39,3+Math.sin(time*3+i)*1.6);
  }
}
function drawAim(){
  c.save();c.lineCap='round';c.beginPath();
  aim.path.forEach(([x,y])=>c.lineTo(X(x),Y(y)));
  c.strokeStyle='#fff3c3';c.lineWidth=size*.088;c.setLineDash([.01,size*.32]);c.lineDashOffset=-time*size*.67;c.stroke();
  c.restore();
  const [r,i]=aim.cell,x=X(cellX(r,i)),y=Y(cellY(r));
  c.globalAlpha=.74;bubble(x,y,G.cur);c.globalAlpha=1;
  ring(c,x,y,size*.48,'#fff8d5',1.7);
  for(const [a,b] of aim.result.group)ring(c,X(cellX(a,b)),Y(cellY(a)),size*.48,'#ffec97',size*.057);
}
function drawEffects(dt){
  for(const fx of effects){
    const {x,y,color,fall,j}=fx;fx.age+=dt;
    if(fx.age<0){bubble(X(x),Y(y),color);continue}
    if(!fx.played){fx.played=true;if(j<9)fall?sound.drop(j):sound.pop(j,color)}
    const t=fx.age;
    if(fall){
      c.globalAlpha=Math.max(0,1-t*1.52);
      bubble(X(x+Math.sin(j*14)*t*2),Y(y+t*2-t*t*26),color);
    }else{
      c.globalAlpha=Math.max(0,1-2*t);
      ring(c,X(x),Y(y),size*(.45+t*.95),inks[color],size*.048);
      for(let i=0;i<7;i++){
        const a=i*6.28/7+j+t*2,d=size*(.25+t*1.42);
        star(c,X(x)+Math.sin(a)*d,Y(y)+Math.cos(a)*d,size*.125,i%2?inks[color]:'#ffeaa5');
      }
    }
    c.globalAlpha=1;
  }
  effects=effects.filter(f=>f.age<.7);
}
function drawGame(dt){
  if(shot&&dt)fly(dt);
  const x=X(LAUNCH.x),y=Y(LAUNCH.y),line=Y(cellY(LOSE));
  const danger=G.rows.length>=LOSE-1, gold='#ffdb91',ink='#0b2134';
  slide=Math.max(0,slide-dt*3.6);
  c.fillStyle='#091b314d';c.fillRect(left,top,W*size,line-top);
  c.strokeStyle='#e5d7b581';c.lineWidth=1;
  c.beginPath();c.moveTo(left,line);c.lineTo(left,top);c.lineTo(X(W),top);c.lineTo(X(W),line);c.stroke();
  for(const a of [left,X(W)]){star(c,a,top,5);star(c,a,line,5)}
  c.save();c.setLineDash([3,5]);c.strokeStyle=danger?'#ff9c78':'#ffdea063';
  c.beginPath();c.moveTo(left,line);c.lineTo(X(W),line);c.stroke();c.restore();
  eachOrb((b,r,i)=>bubble(X(cellX(r,i)),Y(cellY(r)+slide*slide*RH),b.color));
  if(aim)drawAim();
  if(shot)bubble(X(shot.x),Y(shot.y),G.cur);
  drawEffects(dt);
  // The guide hops for a clear and sends up a firefly.
  const jump=Math.max(0,cheer-time),hop=Math.sin(jump*Math.PI);
  const foxX=x+size*2.42;
  fox(c,foxX,y+size*(.58-hop*.35),size*.012,time);
  if(jump>0)star(c,foxX+size*(jump-1),y-size*(1.6-jump),size*hop*.2);
  // Twin cups joined by two curved swap arrows.
  const cup=Math.max(24,size);
  const nx=x-cup*2.02;
  oval(c,x,y,cup*.8,ink);ring(c,x,y,cup*.76,gold,1.6);ring(c,x,y,cup*.68,'#ffdd8870');
  oval(c,nx,y,cup*.59,ink);ring(c,nx,y,cup*.57,gold);
  if(!shot&&!ending){
    const k=Math.min(1,(time-swapTime)*5);
    bubble(x+(nx-x)*(1-k),y-Math.sin(k*Math.PI)*cup*.52,G.cur,cup*1.22);
    bubble(nx+(x-nx)*(1-k),y+Math.sin(k*Math.PI)*cup*.52,G.next,cup*.91);
  }else bubble(nx,y,G.next,cup*.91);
  c.save();c.translate(x-cup*1.09,y);c.scale(cup,cup);c.strokeStyle=gold;c.lineWidth=.05;c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<2;i++){
    c.beginPath();c.moveTo(-.22,-.09);c.quadraticCurveTo(0,-.29,.22,-.09);c.lineTo(.07,-.08);c.stroke();c.rotate(Math.PI);
  }
  c.restore();
  if(time<tipUntil){
    const fs=Math.max(12,Math.min(17,size*.41));c.font=fs+'px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    const ty=Math.min(h-fs*.73,y+Math.max(size*1.19,cup*.8+fs*.8)),tw=c.measureText(tip).width;
    // A rotated tall board has very little room below the cups.
    if(ty>=y+cup*.78+fs*.62){
      c.fillStyle=ink;c.beginPath();c.roundRect(x-tw/2-10,ty-fs*.72,tw+20,fs*1.44,14);c.fill();
      c.fillStyle='#fff1d4';c.fillText(tip,x,ty);
    }
  }
  if(ending&&time>=ending)finish(!G.rows.length);
}
let last=performance.now();
function frame(now){
  const dt=$('menu').open?0:Math.min(.05,(now-last)/1000);last=now;time+=dt;
  c.clearRect(0,0,w,h);animateSky(c,w,h,time,mode!=='play');
  if(mode==='play')drawGame(dt);else drawCover();
  requestAnimationFrame(frame);
}
addEventListener('resize',layout);
layout();requestAnimationFrame(frame);
