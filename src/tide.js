import { shore, water } from './coast.js?v=b9e5a2ed';
import { lanternFish } from './lantern.js?v=b9e5a2ed';
import { soundPanel } from '../shared/sound-panel.js?v=b9e5a2ed';
import { counterpoint, quietWhenHidden } from '../shared/music.js?v=b9e5a2ed';

// A pentatonic glass harp. It belongs to the hidden scene only: arriving on
// the shelf, scrolling, and launching games never start this context.
function harp(store, active) {
  let ac, bg, fx, score, last = -1, previous = -1;
  const scale = [0, 2, 5, 7, 9];
  const button = document.getElementById('chorus');
  const mixer = soundPanel({store, button, onChange({music, fx:level}, which) {
    if (which) sync(music,level);
  }});
  function sync(music,level) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!active() || !(music || level)) {
      if (!active()) mixer.close();
      if (ac) {
        bg.gain.setValueAtTime(0,ac.currentTime);
        fx.gain.setValueAtTime(0,ac.currentTime);
        ac.suspend().catch(()=>{});
      }
      return;
    }
    if (!ac) {
      ac = new AC(); bg=ac.createGain(); fx=ac.createGain();
      bg.connect(ac.destination);fx.connect(ac.destination);
      score=counterpoint(ac,bg,{
        root:()=>130.81,scale,pulse:.52,partial:2.007,pattern:[null,4,2,null,5,null,3,null],
        enabled:()=>active() && mixer.music,
      });
      quietWhenHidden(ac,()=>active() && (mixer.music || mixer.fx));
    }
    bg.gain.setTargetAtTime(music,ac.currentTime,.024);
    fx.gain.setTargetAtTime(level,ac.currentTime,.024);
    ac.resume().catch(()=>{});
  }
  function pluck(x,y,echo=false) {
    if(!ac || ac.state!=='running') return;
    const k=Math.floor(Math.min(.999,Math.max(0,x))*10)+(y<.38?5:0);
    const t=ac.currentTime;
    if(t-last<.095 || (previous===k && t-last<.45))return;
    previous=k; last=t; score.answer(k,.23);
    if(!mixer.fx)return;
    const f=(echo?98:196)*2**(Math.floor(k/5)+scale[k%5]/12);
    for(const [ratio,amount,length] of [[1,.072,2.1],[2.01,.014,.55],[.5,.025,2.6]]) {
      const o=ac.createOscillator(),g=ac.createGain();
      o.frequency.value=f*ratio; o.connect(g).connect(fx);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amount,t+.014);
      g.gain.exponentialRampToValueAtTime(.0001,t+length);
      o.start(t);o.stop(t+length+.03);
    }
  }
  return {pluck, sync:()=>sync(mixer.music,mixer.fx),mixer};
}

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,u)=>a+(b-a)*u;
export function tide(store, motion) {
  const canvas=document.getElementById('tide'), c=canvas.getContext('2d');
  const header=document.querySelector('header'), main=document.querySelector('main');
  const veil=document.getElementById('crossing'), close=document.getElementById('shore');
  const buttons=[...document.querySelectorAll('.explore')];
  let fish=lanternFish();
  let w,h,head,coast,open=false,viewer,depth=0,clock=0,previous;
  let target, x=.54,y=.4,heading=0;
  const sound=harp(store,()=>open), rings=[];
  const phrase=[];
  let strokeStart=0,replayAt=0,note=0;
  // Follow the player's line back through the stars, an octave lower. Each
  // new stroke replaces the last; quick taps never build up a backlog.
  function echo(time) {
    if(!phrase.length) return;
    if(replayAt && time >= replayAt) {
      while(note<phrase.length && phrase[note].at<=time-replayAt) {
        target=phrase[note++];
        sound.pluck(target.x,target.y,true);
        rings.push({...target,t:time});
      }
      if(note===phrase.length && time-replayAt>phrase.at(-1).at+1.4) {
        target=null; phrase.length=0; return;
      }
    }
    c.save();c.beginPath();
    for(const point of phrase) c.lineTo(point.x*w,point.y*h);
    c.strokeStyle='#fff3ba66';c.lineWidth=.8;c.stroke();
    for(const [i,point] of phrase.entries()) {
      c.beginPath();c.arc(point.x*w,point.y*h,i===note-1?4:1.6,0,Math.PI*2);
      c.fillStyle=i<note?'#ffdd8f':'#f4eee3bd';c.fill();
    }
    c.restore();
  }
  function size() {
    w=canvas.clientWidth;h=canvas.clientHeight;head=header.offsetHeight;
    const d=Math.min(2,devicePixelRatio || 1,2400/Math.max(w,h));
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.scale(d,d);
    coast=shore(w,head,d);
    buttons[0].style.top=head*(w<741?.24:.31)+'px';
    buttons[1].style.top=head*(w<741?.213:.39)+'px';
  }
  function draw(time) {
    const dt=clamp(time-(previous??time),0,.1);previous=clock=time;
    depth=motion.matches?Number(open):clamp(depth+(open?1:-1)*dt*1.32,0,1);
    const u=depth*depth*(3-2*depth);
    c.clearRect(0,0,w,h);
    const horizon=mix(head*.89,h*.785,u);
    const seaHeight=mix(Math.min(head*.45,120),h-horizon+1,u);
    water(c,coast,w,horizon,seaHeight,time,w*(w<741?.112:.136));
    if(u<1) {
      c.save(); c.globalCompositeOperation='destination-out';
      const fade=c.createLinearGradient(0,horizon+seaHeight*.14,0,horizon+seaHeight);
      fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
      c.globalAlpha=1-u;c.fillStyle=fade;c.fillRect(0,horizon,w,seaHeight+2);c.restore();
    }
    if(open) echo(time);
    const compact=w<741, size=mix(Math.min(w*.225,head*.99),Math.min(w*.53,h*.61),u);
    const tx=clamp(target?.x ?? .51+.175*Math.cos(time*.38),.16,.84);
    const ty=clamp(target?.y ?? .41+.093*Math.cos(time*.65),.15,.79);
    // Bank into a turn along the shortest arc. Retain the last heading
    // at rest, rather than collapsing the fish to a line to mirror it.
    const dx=(x-tx)*w,dy=(y-ty)*h;
    let direction=heading;
    if(Math.hypot(dx,dy)>8)direction=Math.atan2(dy,dx);
    if(!open)direction=0;
    const delta=direction-heading;
    heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(motion.matches?1:Math.min(1,dt*5.8));
    const ease=motion.matches?1:Math.min(1,dt*(target ? 4 : 2.45));
    x=mix(x,tx,ease);y=mix(y,ty,ease);
    const xc=mix(w*.847+w*.012*Math.cos(time*.61),x*w,u);
    const yc=mix(head*((compact?.213:.39)+.028*Math.sin(time*.87)),y*h,u);
    // The little shoal winds in and out of the mother's long tail.
    if(u>0) {
      c.globalAlpha=u;
      for(let i=0;i<6;i++) {
        const v=i*2.41+time*.53, r=size*(.51+i*.025);
        const ox=r*Math.cos(v),oy=r*.43*Math.sin(v*1.3);
        const angle=Math.atan2(-.56*Math.cos(v*1.3), Math.sin(v));
        fish(c,xc+ox,yc+oy,size*(.115+i*.012),time+i,angle);
      }
      for(const ring of rings) {
        const phase=(time-ring.t)/1.55;
        if(phase>1)continue;
        c.globalAlpha=u*(1-phase)**2;c.strokeStyle='#fff0ba';c.lineWidth=1.3;
        c.beginPath();c.ellipse(ring.x*w,ring.y*h,6+phase*90,4+phase*42,0,0,Math.PI*2);c.stroke();
        c.fillStyle='#fff8cc';c.beginPath();c.arc(ring.x*w,ring.y*h,2.8,0,Math.PI*2);c.fill();
      }
      c.globalAlpha=1;
    }
    fish(c,xc,yc,size,time,heading+.1*Math.sin(time*.9)-.09);
    if(!open && u===0){x=.53;y=.43;heading=0;}
  }
  function setOpen(value,button) {
    if(open===value)return;
    open=value;target=null;rings.length=0;phrase.length=0;replayAt=0;
    if(open) viewer=button;
    document.body.classList.toggle('listening',open);
    header.inert=main.inert=open;
    veil.hidden=!open;
    size();
    sound.sync();
    if(open) close.focus({preventScroll:true}); else viewer?.focus({preventScroll:true});
    if(motion.matches)draw(clock);
  }
  for(const button of buttons) button.onclick=()=>{
    history.pushState({...history.state, crossing:true},'');setOpen(true,button);
  };
  function exit() {if(history.state?.crossing)history.back();else setOpen(false);}
  close.onclick=exit;
  addEventListener('popstate',()=>setOpen(Boolean(history.state?.crossing),buttons[0]));
  if(history.state?.crossing)history.replaceState({...history.state,crossing:false},'');
  document.addEventListener('keydown',e=>{
    if(!open)return;
    if(e.key==='Escape'){exit();return;}
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    steer((target?.x??x)+(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0),
          (target?.y??y)+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0));
  });
  function steer(sx,sy) {
    sx=clamp(sx,0,1);sy=clamp(sy,0,1);
    target={x:clamp(sx,.16,.84),y:clamp(sy,.15,.79)};
    sound.pluck(sx,sy);
    if(!motion.matches && (!phrase.length || clock-phrase.at(-1).at-strokeStart>.11)) {
      phrase.push({x:sx,y:sy,at:clock-strokeStart});
      if(phrase.length>48)phrase.shift();
    }
    const last=rings.at(-1);
    if(!last||clock-last.t>.06||motion.matches) {
      rings.push({x:sx,y:sy,t:clock});if(rings.length>26)rings.shift();
    }
    if(motion.matches)draw(clock);
    veil.classList.add('played');
  }
  const guide=e=>{if(e.target===veil)steer(e.clientX/w,e.clientY/h)};
  veil.onpointerdown=e=>{
    if(e.target!==veil)return;
    veil.setPointerCapture(e.pointerId);
    phrase.length=0; note=0; replayAt=0; strokeStart=clock;
    guide(e);
  };
  veil.onpointermove=e=>{if(e.buttons)guide(e)};
  veil.onlostpointercapture=e=>{
    if(e.target===veil && phrase.length)replayAt=clock+.6-phrase[0].at;
  };
  return {size,draw,restore(){fish=lanternFish()},get covered(){return open && depth===1}};
}
