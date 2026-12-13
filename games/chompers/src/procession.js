// The river above the river. Local coordinates are measured from the deck.
// A pass has its own clock: the drawing stops with the run, not the day.
import { INK, PAPER } from './palette.js?v=ade942c0';

const { sin, cos, PI } = Math;
const ease = (a, b, x) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const plates = new Map();
function plate(d) {
  if (!plates.has(d)) plates.set(d, new Path2D(d));
  return plates.get(d);
}

export function passage(w, W, bank, sky) {
  if (w.idle) return null;
  const age = w.time % 20;
  if (age >= 16) return null;
  const tall = ease(120, 260, bank);
  // Pull back from the mask until the tips of both lotus stems enter
  // the page. On a wide screen we already see the whole boat.
  const wide = ease(4.8, 8.8, age);
  const z = Math.min(W / (245 + 249 * wide), (bank - 48 - tall * 35) / 165);
  const lift = ease(2.1, 5.7, age) * (1 - ease(9, 12, age));
  const jackal = Math.floor(w.time / 20) % 2;
  const x = W * (.41 + .09 * ease(0, 8.8, age)) + (W * .5 + 260 * z) * ease(9, 16, age);
  const y = bank - 46 - tall * (40 + 38 * wide) + z * (2 * sin(age * 1.3) - 4 * lift);
  // The real sun (or moon) comes to rest in the palm; keep its reflection.
  const body = sky.sun || sky.moon;
  const take = ease(.2, 2.3, age);
  const release = ease(8.3, 10.7, age);
  const settle = ease(12.2, 15.8, age);
  const hand = -51 - lift * 23 + sin(age * 1.3) * 2;
  if (body) {
    // Throw the disc up before it resumes its course behind the stern.
    const palm = jackal ? W - x - z * 86 : x + z * 86;
    const cradle = y + z * (hand - 27);
    body.x += (palm - body.x) * take * (1 - ease(9.1, 12.6, age));
    body.y += (cradle + (Math.max(13, y - 156 * z) - cradle) * release - body.y) * take * (1 - settle);
    body.scale = 1 + (z * 2 - 1) * take * (1 - settle);
  }
  return { age, x, y, z, hand, lift, jackal, W };
}

export function drawProcession(g, scene, pen, w) {
  const { age: t, x, y, z, hand, lift, jackal } = scene;
  const nib = pen / z;
  g.save();
  if (jackal) { g.translate(scene.W, 0); g.scale(-1, 1); }
  g.translate(x, y); g.scale(z, z);
  g.strokeStyle = INK; g.fillStyle = PAPER;
  function pivot(x, y, a, fn) {
    g.save(); g.translate(x, y); g.rotate(a); fn(); g.restore();
  }
  // Only finished contours receive their paper. Dash lengths are the pen's
  // travel in local units. Moving paths are never kept in the plate cache.
  function cut(d, weight = .62, start = 0, duration = 0, length = 0, close = false) {
    if (t < start) return;
    const path = typeof d === 'string' ? plate(d) : d;
    const run = duration && t < start + duration;
    if (run) g.setLineDash([length * ease(start, start + duration, t), 2048]);
    else if (close) g.fill(path);
    g.lineWidth = nib * weight; g.stroke(path);
    if (run) g.setLineDash([]);
  }
  function circle(cx, cy, r, weight, start, duration) {
    const p = new Path2D(); p.arc(cx, cy, r, 0, PI * 2);
    cut(p, weight, start, duration, r * PI * 2, true);
  }

  // A pen skims the water before the keel appears. Each wake trails back
  // from the bow independently, stretching as the vessel leaves.
  for (let i = 0; i < 5; i++) {
    const k = (t * .16 + i * .37) % 1, h = 19 + i * 3;
    const end = 220 - k * 510, len = sin(k * PI) * (100 + i * 27);
    const p = new Path2D(); p.moveTo(end, h); p.quadraticCurveTo(end - len * .6, h - 1, end - len, h);
    cut(p, .4, .12 * i, .6, 250);
  }

  // The far wing. The flight feathers open at the wrist, not at the
  // shoulder. A collected tooth sends a second, smaller wave to their tips.
  const beat = sin(t * 1.45);
  const open = ease(1.65, 5.4, t) * (1 - ease(10.6, 13.2, t));
  const pulse = w.loot.find(l => l.got >= 0)?.got;
  const shoulder = -.19 + open * (.32 + beat * .055);
  pivot(-13, -65, shoulder, () => {
    for (let i = 0; i < 14; i++) {
      const u = i / 13, a = 1.43 + i * .092;
      const ripple = pulse == null ? 0 : .075 * sin(PI * ease(0, .34, pulse - .24 * u));
      const depart = t - 8.35 - u * 2.12;
      const flight = ease(0, 5.2, depart);
      const reach = 105 - 56 * u + 16 * sin(u * PI);
      pivot(-68 + 34 * u, -15 + 12 * u, -.33 + open * (.72 - .96 * u) + ripple, () => {
        // The outer quills break free in pairs. One edge draws back into
        // the wrist, the other becomes a long neck and two beating wings.
        if (depart > 0 && i % 2 === 0) {
          const turn = .33 - open * (.72 - .96 * u) - ripple - shoulder;
          pivot(-reach, -9, turn, () => {
            const drift = (scene.W + x) / z;
            const flap = sin(depart * 5.3 + i * .7);
            const scale = ease(0, .72, depart);
            g.translate(-flight * drift, flight * (38 - 65 * u) + 5 * sin(depart * 2));
            g.scale(scale, scale);
            cut('M-23 5Q-20 -4 -15 -3C-9 -2 -11 3 2 1Q8 1 14 4L23 5M-14 -1Q-6 9 14 4L23 7', .58);
            const wings = new Path2D();
            wings.moveTo(-2,1); wings.quadraticCurveTo(2, -6 - flap * 8, 16, -5 - flap * 15);
            wings.moveTo(2,4); wings.quadraticCurveTo(7, 9 + flap * 6, 19, 8 + flap * 14);
            cut(wings, .65);
          });
        }
        if (depart > .63) return;
        g.scale(1 - ease(0, .64, depart), 1);
        const p = new Path2D();
        p.moveTo(0, 0); p.bezierCurveTo(-28,-5,-reach * .84, 2,-reach,-9);
        p.quadraticCurveTo(-reach + 9, 11, -reach * .65, 10); p.lineTo(0, 13); p.closePath();
        cut(p, .54, a, .86, reach * 2 + 32, true);
      });
    }
    cut('M6 1Q-20 -29 -56 -23Q-75 -19 -102 -27C-92 -11 -80 -5 -66 -5Q-41 24 -8 14Z', .72, 1.35, 1.3, 252, true);
    cut('M-96 -23Q-78 -11 -52 -16Q-25 -21 1 4M-77 -13Q-63 -9 -51 -11Q-28 -16 -4 8', .45, 2.4, 1, 170);
    for (let i = 0; i < 7; i++) {
      pivot(-59 + 7 * i, -8 + i * i * .26, .1 * i, () => cut('M0 0Q1 7 8 8Q9 3 6 0', .44, 2.7 + .08 * i, .5, 22));
    }
  });

  // Throne and folded linen. Heel and toes sit on the same register as
  // the smaller figures while the shoulder towers over their heads.
  cut('M-34 0L-38 -48L-33 -51L-26 -29H14L17 0ZM-27 -23H7V-5H-24Z', .65, .74, 1.15, 275, true);
  cut('M-27 -23L7 -5M7 -23L-24 -5M-35 -3H19', .42, 1.8, .7, 115);
  cut('M22 -30Q26 -22 30 -6L28 -1H52Q54 -4 45 -5L37 -8L38 -33Z', .65, 1, .8, 112, true);
  cut('M-20 -47C-37 -39 -29 -25 -19 -24H18L23 -13L41 -17L38 -36Q30 -42 1 -43Z', .7, 1.2, .87, 170, true);
  cut('M-20 -42L35 -35L38 -17M-16 -39L31 -33L34 -16M-13 -36L27 -31L30 -15M-10 -33L23 -29L26 -14', .43, 2, 1, 272);
  cut('M-21 -40Q-16 -48 -24 -62C-34 -83 -14 -83 -11 -88L2 -90Q0 -79 13 -68Q16 -64 7 -60L1 -41Q-8 -37 -21 -40Z', .72, 1.26, .98, 152, true);
  cut('M-21 -48Q-8 -43 3 -46M-21 -45Q-7 -40 2 -43M-25 -73Q-13 -48 12 -65M-25 -77Q-9 -53 12 -69', .5, 2.1, .86, 139);

  // The wrist rises towards the disc. Bend the elbow to follow it.
  const arm = new Path2D();
  const elbow = -44 - lift * 11;
  arm.moveTo(-17,-74); arm.bezierCurveTo(-9,-78,23,elbow - 10,38,elbow - 6);
  arm.lineTo(73,hand - 1); arm.lineTo(79,hand - 5); arm.lineTo(78,hand - 2);
  arm.quadraticCurveTo(87,hand,99,hand - 5); arm.quadraticCurveTo(94,hand + 2,74,hand + 3);
  arm.lineTo(39,elbow + 2); arm.quadraticCurveTo(32,elbow + 4,-16,-63);
  arm.quadraticCurveTo(-22,-66,-17,-74);
  cut(arm, .68, 1.85, 1.28, 268, true);
  pivot(71, hand, Math.atan2(hand - elbow + 4, 35), () => cut('M0 -1V4M-4 -1V4', .59, 3));
  circle(-14,-69, 3.7, .48, 2.85, .36);

  // The mask turns independently of the striped lappets.
  pivot(-5,-84, (.03 - .26 * lift) + .032 * beat, () => {
    if (jackal) {
      cut('M-11 1Q-23 -14 -26 -49Q-15 -43 -9 -24L-9 -55Q2 -43 2 -25L12 -18L35 -17L40 -20L38 -13L9 -7L5 2Z', .75, 1.46, 1.32, 248, true);
      cut('M-6 -44L-2 -24M12 -12L35 -15M32 -17L36 -14', .48, 2.67, .55, 54);
    } else {
      cut('M-14 1C-26 -24 3 -37 17 -21C33 -17 49 -1 54 19Q40 -6 13 -10Q1 -9 7 1Z', .77, 1.43, 1.45, 207, true);
      cut('M17 -21Q12 -17 13 -10M15 -16Q40 -8 51 13M-16 -17Q-6 -28 11 -22', .46, 2.62, .9, 109);
    }
    cut('M-9 -19Q-1 -24 9 -17Q2 -11 -5 -17L-13 -16M-5 -17Q1 -20 9 -17M1 -14L-2 -9', .6, 2.47, .82, 73);
    circle(2,-17,1.45,.88,3,.24);
  });
  cut('M-12 -103Q-31 -90 -37 -53L-18 -59Q-19 -82 -6 -95Z', .68, 1.87, 1.1, 128, true);
  cut('M-13 -98Q-28 -82 -32 -55M-10 -96Q-24 -81 -27 -56M-8 -94Q-21 -79 -23 -58', .44, 2.84, .91, 135);

  // Two files of kneeling pilots. Hands follow the oar handles, shoulders
  // precede the pull. Blades cross the gunwale on the return stroke.
  const dive = ease(8, 35, w.croc.y);
  const crew = [-135, -88, 88, 132];
  for (let i = 0; i < crew.length; i++) {
    const phase = t * 2.16 - i * .51, a = .41 + .54 * sin(phase) - .23 * dive;
    const start = 1 + i * .36, lean = 4 * sin(phase - .5);
    pivot(crew[i], 0, 0, () => {
      cut('M-22 -1L-11 -5Q-17 -13 -10 -15L12 -12Q18 -9 10 -2Z M-10 -5L6 -6L-9 -10', .57, start, .74, 111, true);
      pivot(-6,-13, lean * .051, () => {
        cut('M-5 1C-1 -8 -13 -19 -2 -22Q-6 -32 1 -34Q9 -36 9 -28L11 -26L9 -25L8 -22L4 -22Q4 -18 8 -15L4 -12L3 1Z', .64, start + .18, .82, 100, true);
        cut('M-5 -11L2 -30L9 -29M-3 -19Q1 -14 7 -16', .49, start + .9, .48, 39);
      });
      const p = new Path2D(); p.moveTo(-4 + lean,-29); p.lineTo(6,-19);
      p.lineTo(13 + 18 * sin(a), -2 - 18 * cos(a));
      cut(p,.73,start + .64,.6,45);
    });
  }

  cut('M-224 -40C-203 5 -145 14 -80 16Q64 21 145 11Q202 5 222 -43C183 3 146 -1 74 -1H-126Q-193 0 -224 -40Z', .79, 0, 1.93, 939, true);
  cut('M-207 -22C-151 21 117 7 157 2Q188 -2 209 -23M-123 9Q-54 16 101 11', .48, .86, 1.58, 670);
  for (const dir of [-1,1]) {
    pivot(221 * dir,-40,0, () => {
      g.scale(dir,1);
      cut('M-4 5Q-16 -6 -12 -19L-3 -11L0 -32L5 -12L16 -21Q13 -3 0 4ZM-4 -10L0 2L5 -12', .64, 1.12, .79, 159, true);
      cut('M-53 38Q-46 28 -32 30Q-45 39 -53 38M-53 38L-62 39M-48 37L-49 41', .56, 1.74, .62, 65);
    });
  }
  crew.forEach((cx,i) => {
    const phase = t * 2.16 - i * .51;
    pivot(cx + 13,-2,.41 + .54 * sin(phase) - .23 * dive, () => {
      const p = new Path2D(); const depth = 36 + 6 * cos(phase) + dive * 9;
      p.moveTo(0,-20); p.lineTo(0,depth - 14); p.quadraticCurveTo(6,depth - 4,0,depth);
      p.quadraticCurveTo(-6,depth - 4,0,depth - 14);
      cut(p,.61,1.78 + .36 * i,.79,104,true);
    });
  });
  g.restore();
}
