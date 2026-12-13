// A rostrum for the six paintings. Work in the coordinates of the little
// gallery prints, but sample the original, including its pencil and grain.
// Each score maps the moving paper back to the still. No new marks on top.
const scores = {
  lighthouse: `
    // Lift just the amber wash out of the sky and return it at a new
    // angle. The star trails and clouds stay registered with the moon.
    float reach = max(0., p.x-119.);
    float sweep = sin(t*1.08);
    vec2 source = vec2(p.x+reach*.14*cos(t*1.08),p.y+.265*reach*sweep);
    pigment = lamp(source)*(1.+.125*cos(t*1.08))-lamp(p);

    // Three heads follow the light a beat apart. Keep the rocks pinned.
    q += turn(p, 124.,233., 52.,60., .095*sin(t*1.08-.3));
    q += turn(p, 162.,265., 35.,41., .114*sin(t*1.08-.9));
    q += turn(p, 223.,262., 39.,54., .105*sin(t*1.08-1.5));
    float sea = smoothstep(161.,181.,p.y)*smoothstep(244.,279.,p.x);
    q.x += sea*3.4*sin(p.y*.052-t*1.63);
    q.y += sea*2.2*sin(.035*p.x+.05*p.y-t*1.65);
    // Only the narrow lane of reflected moonlight breaks into ripples.
    q.x += 4.*sin(p.y*.81+t*2.2)*patch(p,412.,190.,68.,28.);
    q += turn(p,337.,222.,69.,38.,.24*sin(t*1.6));
    q += turn(p,468.,269.,78.,58.,.33*sin(t*1.35-1.));
    q += turn(p,44.,204.,60.,36.,.19*sin(t*1.52));
    light += .12*patch(p,416.,190.,70.,37.)*sin(p.y*1.4-t*3.);
  `,
  fox: `
    // Slow inhalation, a pause, then the weight settles into the tail.
    float breath = smoothstep(-.95,.85,sin(1.53*t-.9));
    q.y += breath*(4.6*patch(p,184.,363.,92.,64.) + 1.7*patch(p,165.,412.,53.,33.));
    q.x -= breath*2.5*patch(p,232.,390.,57.,75.);
    q += turn(p,188.,425.,83.,33.,.032*sin(1.53*t-1.5));
    // An ear flicks twice without waking him.
    float ear = mod(t,6.7);
    q.x += (6.*beat(ear,1.3,.21)+3.9*beat(ear,1.82,.17))*patch(q,175.,362.,19.,29.);
    q.y -= 4.*beat(ear,4.6,.29)*patch(q,122.,388.,26.,22.);
    float trees = 1.-smoothstep(180.,357.,p.y);
    q.x += trees*(3.3*sin(t*.96+p.y*.018)+2.1*sin(t*1.5+p.x*.031));
    // Hand-painted lights between the trunks rise and fall in canon.
    float path = patch(p,180.,266.,84.,101.);
    q.y += 6.*path*sin(.94*t+p.x*.041);
    q.x += 3.*path*cos(1.3*t+p.y*.07);
    light += path*.17*sin(q.y*.103+2.5*t);
    q += turn(p,46.,441.,49.,67.,.07*sin(1.8*t));
    q += turn(p,316.,448.,54.,79.,.072*sin(1.8*t-.8));
  `,
  whale: `
    // The fluke leads. A stroke travels down the spine to the chin;
    // the near flipper drags behind the body on the return stroke.
    float stroke = 1.13*t-.0105*p.x;
    q.y -= (5.8+7.6*(1.-smoothstep(54.,214.,p.x)))*sin(stroke)*patch(p,251.,173.,328.,182.);
    q += turn(q,96.,127.,88.,91.,.285*sin(t*1.13));
    q += turn(q,289.,225.,161.,126.,.17*sin(t*1.13-2.));
    q.x += 4.2*sin(1.13*t-1.)*patch(p,332.,176.,215.,106.);
    q.y += 2.4*sin(2.33*t)*patch(p,315.,34.,60.,27.);
    q.x += 3.*sin(p.y*.77+t*1.8)*patch(p,311.,14.,190.,25.);
    // Pulse the bells; their threads follow with increasing delay.
    q += bell(p,vec2(437.,76.),1.,t);
    q += bell(p,vec2(71.,225.),-1.,t+2.);
    q += bell(p,vec2(456.,274.),-1.,t+3.7);
    q.x += 5.*sin(p.y*.043+t*1.5)*smoothstep(196.,266.,abs(p.x-270.));
    light += .064*sin(p.x*.098+p.y*.047+t*1.2)*(1.-smoothstep(40.,163.,p.y));
  `,
  heron: `
    // The legs meet the water at the origin of the painted ellipses.
    vec2 d = p-vec2(115.,245.);
    float r = length(d*vec2(1.,5.1));
    float pond = patch(p,138.,251.,174.,47.);
    float crest = sin(.191*r-3.25*t);
    q -= pond*d/max(24.,r)*crest*2.9*smoothstep(212.,245.,p.y)*smoothstep(32.,59.,p.x);
    float reflection = patch(p,128.,302.,83.,68.)*smoothstep(245.,273.,p.y);
    q.x += reflection*(2.65*sin(p.y*.56-t*2.1)+1.2*sin(p.y*1.36+t));
    q.y += 1.7*sin(p.x*.06+1.7*t)*patch(p,283.,323.,59.,35.);
    light += .059*pond*crest;
    // A deliberate little bow, then stillness. Dragonflies dart first.
    float wait = mod(t,8.);
    float head = (1.-smoothstep(94.,132.,p.y))*patch(p,153.,83.,121.,79.);
    q += vec2(p.y-112.,143.-p.x)*(.176*beat(wait,3.2,1.86)*head);
    q += vec2(7.,-5.)*patch(p,109.,45.,39.,31.)*(beat(wait,2.,1.5)+.12*sin(t*8.));
    q += vec2(-6.,4.)*patch(p,298.,105.,36.,25.)*sin(t*1.65);
    q.x += 3.4*sin(t*1.6+p.y*.02)*patch(p,23.,66.,64.,153.);
    q.x += 3.*sin(t*1.6+p.y*.02-1.)*patch(p,349.,104.,47.,110.);
  `,
  village: `
    // The owl banks and folds its primaries on the downbeat, then glides.
    float sky = patch(p,360.,41.,154.,82.);
    q.x += 21.*sin(t*.79)*sky;
    q.y -= (5.+4.*sin(t*1.58))*sky;
    vec2 wing = q-vec2(361.,54.);
    float flap = .5+.5*sin(t*3.36+.55*sin(t*3.36));
    q.y -= patch(q,360.,41.,126.,73.)*(.303*flap*abs(wing.x)+.095*wing.x*sin(t*.79));
    // The high wingtip starts just seven units below the top of
    // the paper. Extend the empty sky rather than pinning the feathers.
    if (q.y < 0.) {
      vec2 swatch = vec2(360.+26.*sin((q.x-360.)*.032),-q.y*.81);
      pigment += smoothstep(0.,5.,-q.y)*(texture2D(paper,swatch/size).rgb-texture2D(paper,q/size).rgb);
    }
    // Smoke rolls up the hill from one hearth to the next.
    q += smoke(p,64.,187.,26.,t);
    q += smoke(p,304.,156.,24.,t-.9);
    q += smoke(p,369.,131.,20.,t-1.6);
    q += smoke(p,443.,114.,23.,t-2.1);
    q += smoke(p,491.,163.,39.,t-2.8);
    float tide = patch(p,145.,165.,72.,27.);
    q.x += tide*4.*sin(p.y*.92-t*2.);
    light += tide*.084*sin(p.y*1.4-t*2.);
  `,
  stag: `
    // A curtain of coloured silk. Carve out the crown and the trees so
    // the moving ribbons disappear behind them without bending the stag.
    float sky = (1.-smoothstep(101.,172.,p.y))*(1.-patch(p,358.,102.,124.,84.));
    sky *= 1.-(1.-smoothstep(78.,103.,p.x))*smoothstep(79.,119.,p.y);
    q.y += sky*(10.*sin(.023*p.x-t*1.25)+5.*sin(.048*p.x+t*.93));
    q.x += sky*8.*sin(.04*p.y+t*.81);
    light += sky*.107*sin(.035*p.x-.024*p.y-t*1.88);
    // Light runs out along the actual antlers. The hare turns an ear.
    float crown = patch(p,362.,90.,109.,46.);
    light += crown*.27*sin(abs(p.x-355.)*.086-2.8*t);
    q += turn(p,88.,255.,42.,36.,.31*beat(mod(t,5.4),1.45,.62));
    q += turn(p,165.,278.,63.,24.,.135*sin(t*1.5));
    q += turn(p,317.,308.,110.,31.,.147*sin(t*1.4-1.));
    q += turn(p,455.,340.,97.,39.,.14*sin(t*1.47-2.));
  `,
};

const vertex = `
  attribute vec2 pos;
  varying vec2 uv;
  void main() {
    uv = vec2(.5)+pos*vec2(.5,-.5);
    gl_Position = vec4(pos,0.,1.);
  }`;

function fragment(score) {
  return `precision highp float;
  varying vec2 uv;
  uniform sampler2D paper;
  uniform vec2 size;
  uniform float t;
  uniform vec3 arrival;
  float patch(vec2 p,float x,float y,float w,float h) {
    return 1.-smoothstep(.38,1.,length((p-vec2(x,y))/vec2(w,h)));
  }
  float beat(float time,float at,float width) {
    return 1.-smoothstep(0.,width,abs(time-at));
  }
  vec2 turn(vec2 p,float x,float y,float w,float h,float angle) {
    vec2 d = p-vec2(x,y);
    return vec2(-d.y,d.x)*angle*patch(p,x,y,w,h);
  }
  vec2 bell(vec2 p,vec2 head,float side,float time) {
    vec2 d = p-head;
    float pulse = sin(time*2.15-d.y*.039);
    float jelly = patch(p,head.x+side*12.,head.y+16.,48.,64.);
    return vec2(3.*side*pulse+d.x*.126*pulse,6.*sin(time*1.47)+pulse)*jelly;
  }
  vec2 smoke(vec2 p,float x,float y,float h,float time) {
    float curl = sin(time*1.65);
    vec2 flow = turn(p,x+3.,y-h,h*.67,h*.63,.67*curl);
    flow.x += h*.134*sin(time*1.65+p.y*.12)*patch(p,x+2.,y-h*.72,h*.85,h*.87);
    return flow*smoothstep(0.,.6,(y-p.y)/h);
  }
  vec3 lamp(vec2 a) {
    float x = a.x-119.;
    float wedge = smoothstep(-.3,1.4,x)*(1.-smoothstep(98.,190.,x));
    wedge *= 1.-smoothstep(4.7+.18*x,6.7+.18*x,abs(a.y-96.9+.032*x));
    vec3 ink = texture2D(paper,a/size).rgb;
    // Borrow a swatch of unlit blue from above the cloud. Keep stars out
    // of that swatch and leave the far rim of the cloud in front.
    vec3 sky = min(texture2D(paper,(a-vec2(0.,46.))/size).rgb,vec3(.14,.255,.34));
    float cloud = smoothstep(97.,145.,x)*smoothstep(89.,111.,a.y);
    sky = mix(sky,vec3(.103,.211,.305),.56);
    return wedge*(1.-cloud)*max(vec3(0.),ink-sky);
  }
  void main() {
    vec3 pigment = vec3(0.);
    vec2 p = uv*size, q = p;
    float light = 0.;
    ${score}
    vec2 edge = smoothstep(vec2(0.),vec2(36.),min(p,size-p));
    ${score === scores.village ? 'edge.y = 1.;' : ''}
    // Motion leaves the last piece and reaches the far side a beat later.
    float delay = length(uv-arrival.xy)*.88;
    float wake = smoothstep(.38+delay,1.4+delay,arrival.z);
    vec3 col = texture2D(paper,(p+(q-p)*edge*wake)/size).rgb;
    // Vary exposure in the pigment, preserving the paper white and ink.
    gl_FragColor = vec4(col+wake*(pigment+light*col*(1.-col)*2.),1.);
  }`;
}

// One reusable context. Keep a completed cel between draws so camera motion
// and touch input can run at display rate, independent of the film cadence.
export const filmCanvas = document.createElement('canvas');
let gl;
export function painting(name, img) {
  if (!scores[name] || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  gl ??= filmCanvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true,
  });
  if (!gl || gl.isContextLost()) return null;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment(scores[name])]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,src); gl.compileShader(shader);
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program)); gl.deleteProgram(program); return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer(), pos = gl.getAttribLocation(program,'pos');
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  const short = Math.min(img.width,img.height);
  gl.uniform2f(gl.getUniformLocation(program,'size'),360*img.width/short,360*img.height/short);
  const time = gl.getUniformLocation(program,'t');
  const arrival = gl.getUniformLocation(program,'arrival');
  let last = -Infinity, scale = 0, lost = false;
  function onLoss(event) { event.preventDefault(); lost = true; }
  gl.canvas.addEventListener('webglcontextlost',onLoss);
  return {
    ready: now => !lost && !gl.isContextLost() && now-last >= 1000/24,
    frame(now, z, finish) {
      if (lost || gl.isContextLost()) return img;
      if (this.ready(now)) {
        // Resolution steps avoid reallocating a buffer on every pinch frame.
        const s = Math.min(1,Math.ceil(z*4)/4);
        if (scale !== s) {
          scale = s;
          gl.canvas.width = Math.round(img.width*s); gl.canvas.height = Math.round(img.height*s);
          gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
        }
        const elapsed = finish ? (now-finish.t0)/1000 : now/1000;
        gl.uniform1f(time,elapsed);
        gl.uniform3f(arrival,finish?.x ?? 0,finish?.y ?? 0,finish ? elapsed : 3);
        gl.drawArrays(gl.TRIANGLES,0,3);
        last = now;
      }
      return gl.canvas;
    },
    dispose() {
      gl.canvas.removeEventListener('webglcontextlost',onLoss);
      if (lost || gl.isContextLost()) return;
      gl.deleteTexture(texture); gl.deleteBuffer(buffer); gl.useProgram(null); gl.deleteProgram(program);
      gl.canvas.width = gl.canvas.height = 1;
    },
  };
}
