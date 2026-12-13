// The two shores of the sky. A distant skein unwinds above the hills;
// a few birds pass close enough to see the pinions fold on the upstroke.
const { sin, cos, PI } = Math;
const unit = x => Math.max(0, Math.min(1, x));
const ease = x => unit(x) ** 2 * (3 - 2 * unit(x));

// Paint a wet edge once. Different lengths of the same wash drift through
// the hollows, behind the near trees and between the distant hills.
function breath(tex, brushes, paperOver) {
  const cv = document.createElement('canvas');
  cv.width = 768; cv.height = 144;
  const g = cv.getContext('2d');
  const { path, curl } = brushes(g);
  for (let i = 0; i < 23; i++) {
    const x = 384 + 252 * sin(i * 13.1), y = 76 + 15 * cos(i * 11);
    const w = 95 + 54 * cos(i * 7.35), h = 34 + 20 * sin(i * 5.1);
    g.save(); g.translate(x, y); g.scale(w, h);
    const light = g.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0, '#fffbdc50'); light.addColorStop(1, '#d8f4ef00');
    g.fillStyle = light; g.fillRect(-1,-1,2,2); g.restore();
  }
  path('#edf9e637', [[12,81],[176,83,256,60,355,64],[429,67,488,99,756,72],
    [530,119,338,58,242,81],[172,95,122,85,12,81]]);
  path(null, [[48,81],[220,74,218,42,347,53],[433,60,479,84,561,71]], '#fffad38a', 1.2);
  curl(337,33,23,'#fffce979',1.92,1.3);
  paperOver(g, tex, cv.width, cv.height, 0, 0, .55);
  return cv;
}

export function migration(ctx, tex, { brushes, paperOver, TAU, FLY_T }) {
  const bank = breath(tex, brushes, paperOver);
  const { path, oval, curl } = brushes(ctx);
  const ink = '#193548', pearl = '#fff5d5', shadow = '#89acb1';

  function mist(v, time, night, near) {
    const { W, H, turn, crestY } = v;
    const drift = time * (near ? .025 : .009) - turn * (near ? .8 : .25);
    const tide = .65 + .32 * cos(.27 * time + (near ? 0 : .8));
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const u = (drift + i * .43 + .08 * sin(time * .19 + i)) / 1.72;
      const x = W * ((u - Math.floor(u)) * 1.72 - .36);
      const y = crestY + H * ((near ? .029 : -.058) + .023 * sin(i * 7.9 + time * .21));
      const w = W * (.56 + .23 * sin(i * 2 + time * .17));
      const h = Math.min(w * .29, H * .14);
      ctx.globalAlpha = (1 - night * .35) * (near ? .72 * tide : .73);
      ctx.drawImage(bank, x-w/2, y-h/2, w, h);
    }
    ctx.restore();
  }

  function crane(x, y, length, dir, phase, pitch, glide, rest = 0) {
    ctx.save(); ctx.translate(x,y); ctx.scale(dir * length/160, length/160); ctx.rotate(pitch);
    // Lead with the elbow. At the turn the dark flight feathers are still
    // falling while the shoulder lifts, like a brush trailing its handle.
    function wing(far) {
      const beat = (1-glide) * sin(phase) + glide * .18;
      const wrist = (1-glide) * sin(phase-.64) + glide * .14;
      const lift = far ? -.35 : .32;
      const elbow = 33 * (beat + lift), tip = elbow + 31 * (wrist + lift);
      const sweep = (far ? 17 : -12) - 11 * cos(phase) * (1-glide);
      ctx.save(); ctx.transform(1,0,0,1,far ? 5 : -3,0);
      const root = far ? shadow : pearl;
      path(ink, [[-21,0],[-32,-elbow,-48+sweep,-tip],[-31+sweep,2-tip,8+sweep,-elbow],[14,-6,12,0]]);
      for (let j = 0; j < 6; j++) {
        const t = j / 5, tx = sweep - 57 + 41*t;
        const ty = -tip * (.69+.37*t) - 9 * sin(PI*t) * (wrist+lift);
        path(j%2 ? ink : '#2c4858', [[-21+t*26,-elbow*.75],
          [tx+8,ty+6,tx,ty],[tx+13,ty-1,5+t*5,-elbow*.75]]);
      }
      path(root, [[-20,2],[-34,-elbow*.6,-30+sweep*.5,-elbow],
        [-24+sweep,-tip*.88,-8+sweep,-tip],[16+sweep,-elbow*1.3,13,-elbow*.38,13,0]], '#365468a6',1);
      path(far ? '#66949c' : '#c0d3c6', [[-19,1],[-27,-elbow*.76,-25+sweep*.6,-elbow],
        [-20+sweep,-tip*.81,-8+sweep,-tip],[-9+sweep,-elbow,5,0]]);
      if (!far) {
        path(null,[[-24,-5],[-11,-elbow,-14+sweep,-tip*.87]],'#b69556',1.3);
        for(let i=0;i<4;i++) oval(-16+i*4+sweep*.45,-elbow*.82,1.2,1.7,'#f9d690');
      }
      ctx.restore();
    }
    if (rest < 1) {
      ctx.save();ctx.scale(1,1-rest);wing(true);ctx.restore();
    }
    for (const side of [-1,1]) {
      const heel = -76+rest*(70+side*7), foot = 8+side*2+rest*(48-side*2);
      path(null, [[-7,0],[(heel-13)/2,foot*.51],[heel,foot],[heel+6,foot-.8]], ink, 2);
    }
    path(ink, [[-40,5],[-21,-8,1,-12,17,-6],[22,7,3,11,-23,5]]);
    path(pearl, [[-31,0],[-22,-8,1,-13,17,-6],[21,3,0,11,-31,0]]);
    ctx.save();ctx.translate(12,-4);ctx.rotate(-rest*1.25);ctx.translate(-12,4);
    path(ink, [[10,-7],[29,-1,43,-5,55,-9],[63,-11,66,-5,59,-3],
      [50,-4,38,1,25,4],[16,6,12,3]]);
    path(pearl, [[10,-8],[28,-3,41,-6,54,-10],
      [57,-9,59,-8],[32,-2,28,0,18,-1],[12,0,9,-1]]);
    ctx.translate(58,-7);ctx.rotate(1.45*rest);ctx.translate(-58,7);
    path('#d59e51', [[61,-9],[84,-8],[61,-5]]);
    oval(58,-9,5.5,2.4,'#b44435'); oval(60,-6.8,1,1,pearl);
    ctx.restore();
    if (rest < 1) {
      ctx.save();ctx.scale(1,1-rest);wing(false);ctx.restore();
    }
    if (rest) {
      ctx.globalAlpha *= rest;
      path(shadow, [[-33,6],[-18,-17,8,-14,12,-3],[4,9,-12,1,-33,6]]);
      path(pearl, [[-29,1],[-9,-20,10,-8,12,-3],[-5,-6,-8,3,-29,1]]);
      curl(0,-3,5,'#a07c4a',0,1.4);
    }
    ctx.restore();
  }

  function fisher(x, y, scale, side, depth, time) {
    const rise = unit((16-depth)/10);
    const open = ease(rise*2.2);
    ctx.save(); ctx.translate(x,y); ctx.scale(side*scale/80,scale/80);
    for (let i=0;i<3;i++) {
      const r = (time*.63 + i/3)%1;
      oval(0,0,9+43*r,1.2+7*r,null,0,'rgba(237,247,221,'+(.85-.8*r)+')');
    }
    if (rise>0 && rise<.6) {
      for(let i=0;i<8;i++) {
        const t = rise/.6;
        oval((i-4)*12*t,-(23+i%3*14)*sin(PI*t),1.5,3*(1-t),'#eff7de',t);
      }
    }
    crane(185*rise**2, -56-199*rise**2,160,1,rise*10, -.31*open,0,1-open);
    ctx.restore();
  }

  // Each bird follows the same stroke at a different age. The second
  // strand slips through the first, then dwindles into the hill wash.
  function crossing(v, game, time, night, seed) {
    const { W, H } = v, title = game.calm;
    const clock = title ? time : game.time;
    const period = title ? 19 : 16;
    const pass = Math.floor(clock / period), age = clock % period;
    const dir = (seed + pass) % 2 ? 1 : -1;
    const tint = `rgb(${34+198*night},${69+170*night},${89+136*night})`;
    const horizon = H * (title ? .193 : .163);
    const span = Math.min(W, H * 1.15);
    ctx.save();
    for (let j=0; j<25; j++) {
      const second = j>=15, i = second ? j-15 : j;
      const u = (age + (pass ? -1 : 3) - i*.34 - (second ? 1.4 : 0)) / 9;
      if (u<0 || u>1) continue;
      const t = u * TAU + pass*1.7;
      const px = 1.44*u - .22 + .052 * sin(t*2+.3);
      const x = (dir>0 ? px : 1-px) * W;
      const y = horizon + H * ((second ? .05 : -.046) * sin(t*1.36-.7) + .008*cos(i*3.7+time));
      const s = span * (.012 + .021 * sin(u*PI)**2) * (second ? .72 : 1);
      const phase = time*5.2+i*1.23;
      const flap = sin(phase)*.35, tip = sin(phase-.65)*.26;
      ctx.globalAlpha = (second ? .48 : .83) * unit((period-age)*2);
      ctx.save();ctx.translate(x,y);ctx.scale(dir*s,s);
      path(tint, [[-.59,.09],[-.16,-.085],[.12,-.04],[.49,-.11],[.59,-.07],[.16,.045],[-.12,.06]]);
      for (const side of [-1,1]) {
        const y1 = flap + side*.19, y2 = y1 + tip + side*.11;
        path(tint,[[-.17,0],[-.23,y1,-.45,y2],[-.19,y2,.04,y1,.09,0]]);
      }
      ctx.restore();
    }
    ctx.restore();
    if (title) return;
    // Months of flight in miniature: pairs in the first crossing, a lone
    // high glider, then a family that banks low and climbs out together.
    const family = [2,1,3][pass%3];
    for(let i=0;i<family;i++) {
      const u = (age + (pass ? -2 : 1.6) - i*1.68) / 8.7;
      if(u<0 || u>1) continue;
      const a = u*PI;
      const x = W * (1.5*u-.25);
      const y = H * (.235 - (.09-.026*i)*sin(a) + .022*sin(a*3+pass) + .005*sin(time*4+i));
      const size = span * (.14+.19*sin(a)**2) * (1-i*.18);
      crane(dir>0 ? x : W-x, y, size, dir, clock*4.3-i*2.7, -.15*cos(a), ease(1.1-3*Math.abs(u-.52)));
    }
  }

  // The seed lifts the runner into the flock. Seen from behind now, the
  // companions come up alongside, then peel outwards before the landing.
  function escort(v, game, time) {
    if (!game.fly) return;
    const span = Math.min(v.W, v.H * 1.28);
    for (const side of [-1,1]) {
      const t = FLY_T - game.fly, depart = ease(1-game.fly*.82);
      const close = ease(t*.86 + side*.08) * (1-depart);
      const x = v.cx + side * v.W * (.68-.36*close+.027*sin(time*2+side));
      const y = v.H * (.34 + .1*side + .04*sin(time*1.4+side) - .28*depart);
      const beat = time*4.6 + side;
      ctx.save();ctx.translate(x,y);ctx.rotate(.19*sin(time*2+side)+side*depart*.6);
      const scale = span * (.0015-.00066*depart);
      ctx.scale(scale,scale);
      path(ink, [[-6,6],[-10,60],[-3,30],[0,58],[3,6]]);
      const turn = 13*sin(time*1.34+side);
      path(ink,[[-5,-5],[-3,-24,turn,-35,turn-4,-49],[turn+4,-49,turn+6,-29,5,-5]]);
      path(pearl,[[-4,-6],[-2,-22,turn,-45],[turn+3,-26,1,-7]]);
      oval(turn,-49,4.4,4.6,ink);
      oval(turn,-51,3.6,2.7,'#be4634');
      path('#dbac67',[[turn-2,-53],[turn*1.26,-65],[turn+2,-53]]);
      for(const d of [-1,1]) {
        ctx.save(); ctx.scale(d,1);
        const reach = 86 - 20 * sin(beat)**2 + 6*d;
        const y1 = 18*sin(beat)-7, y2 = y1 + 29*sin(beat-.7) + 8*d;
        path(ink, [[0,5],[31,y1-21,reach,y2-9],[reach-4,y2+12,reach-23,y2+14],[30,y1+11,0,9]]);
        for (let i=0;i<6;i++) path(ink, [[reach-26,y2-4],[reach-i*4,y2+4+i*3],[reach-i*5-8,y2+5]]);
        path(pearl, [[0,-6],[27,y1-20,reach,y2-9],[reach-24,y2,reach-15,y2+7],[34,y1+6,11,14,0,8]],'#34536488',1);
        path(null,[[3,6],[25,y1-4,reach-17,y2-5]],'#c89950',1);
        path('#a4b7acaa',[[4,8],[38,y1+1,reach-16,y2+7],[22,y1+18,4,9]]);
        curl(19,y1*.66,5,'#c89950',.5,1.1);
        ctx.restore();
      }
      path(ink, [[-8,-3],[3,-11,8,-5,8,8],[-6,31],[-11,22,-9,3]]);
      path(pearl, [[-8,-6],[-9,-15,7,-16,8,-4],[10,7,2,15,-7,20]]);
      curl(0,-2,5,'#b99753',1.6,1.1);
      ctx.restore();
    }
  }
  return { mist, crossing, escort, fisher, bank };
}
