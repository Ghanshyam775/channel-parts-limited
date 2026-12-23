/* Home page: the opening film, then the scene where the car comes apart and the camera visits each category. */
(() => {
  'use strict';

  const root = document.documentElement;
  if (!root.classList.contains('live')) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, n) => { const t = clamp((n - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };

  /* ---------------------------------------------------------------- film */

  const hero = $('.hero');
  const heroPin = $('.hero-pin');
  const button = $('.film-btn');
  let video;
  let stopped = false;
  let covered = false;
  const playIf = () => {
    if (!video) return;
    if (stopped || covered) video.pause(); else video.play().catch(() => {});
  };
  const film = () => {
    const shape = matchMedia('(max-aspect-ratio: 4/5)').matches ? 'tall' : 'wide';
    video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', tabIndex: -1 });
    video.setAttribute('aria-hidden', 'true');
    const small = video.canPlayType('video/mp4; codecs="av01.0.08M.10"') === 'probably';
    video.src = `assets/film/drive-${shape}${small ? '.av1' : ''}.mp4`;
    // A browser that promises AV1 and then fails still has the other file.
    video.addEventListener('error', () => { if (video.src.includes('.av1')) { video.src = video.src.replace('.av1', ''); playIf(); } });
    video.addEventListener('playing', () => { video.classList.add('is-on'); button.hidden = false; }, { once: true });
    $('.hero-film').append(video);
    playIf();
  };
  if (document.readyState === 'complete') film(); else addEventListener('load', film, { once: true });
  button.addEventListener('click', () => {
    stopped = !stopped;
    button.classList.toggle('is-off', stopped);
    button.setAttribute('aria-label', stopped ? 'Play film' : 'Pause film');
    playIf();
  });

  /* ---------------------------------------------------------------- parts scene: the stage
     Everything below is measured on the 1376 x 768 parts picture; `span` is how much of its width is on screen. */

  const parts = $('.parts');
  const pin = $('.parts-pin');
  const canvas = $('canvas', pin);
  const tiles = $$('.tiles li', pin);
  const START = 1.7;   // screens scrolled before the first category
  const EACH = 0.8;    // screens per category
  const TURN = 0.2;    // half of the camera move between two of them

  //        layer:    chassis   body     bonnet    roof       bumper     boot      front wheel  rear wheel
  const HOME = [[0, -45], [0, 20], [10, 45], [-30, 60], [70, -35], [-45, 0], [-20, -20], [-35, -5]];
  const DEPTH = [-0.05, 0, 0.05, 0.03, 0.1, -0.05, 0.08, 0.05];
  const LATE = [0.1, 0, 0.12, 0.2, 0, 0.06, 0.16, 0.24];
  const LIGHT = [
    { layers: [0.1, 1, 1, 1, 1, 1, 0.12, 0.12] },
    { layers: [0.05, 0.13, 0.13, 0.1, 0.13, 0.08, 0.06, 0.06], lamps: 1 },
    { layers: [0.16, 0.08, 0.06, 0.05, 0.06, 0.05, 0.08, 0.08], motor: 1 },
    { layers: [0.1, 0.08, 0.05, 0.05, 0.06, 0.05, 0.4, 0.4], brakes: 1 },
    { layers: [0.95, 1, 1, 1, 1, 1, 1, 1], lamps: 0.6, motor: 1, brakes: 1 },
  ];
  // centre x, centre y, span, then where on the screen that centre sits
  const CAMS = {
    wide: { car: [700, 415, 1780, 0.5, 0.63], all: [690, 370, 1700, 0.5, 0.54], steps: [[440, 370, 1240, 0.68, 0.5], [450, 385, 660, 0.68, 0.48], [540, 520, 720, 0.68, 0.47], [690, 540, 640, 0.68, 0.47], [700, 370, 2150, 0.675, 0.47]] },
    tall: { car: [700, 415, 1340, 0.5, 0.5], all: [690, 370, 1480, 0.5, 0.46], steps: [[400, 370, 760, 0.5, 0.36], [480, 385, 370, 0.5, 0.34], [540, 520, 430, 0.5, 0.35], [690, 545, 400, 0.5, 0.35], [690, 370, 1480, 0.5, 0.34]] },
  };

  const pan = (a, b, t, out = 0) => a.map((v, i) => (i === 2 ? Math.exp(mix(Math.log(v), Math.log(b[2]), t)) * (1 + out * Math.sin(Math.PI * t)) : mix(v, b[i], t)));

  // Everything on stage for one scroll position, in screens from the top of the section.
  const stage = (q, wide) => {
    const set = CAMS[wide ? 'wide' : 'tall'];
    const n = set.steps.length;
    const at = (q - START) / EACH;
    const step = Math.floor(at);
    const k = clamp(Math.round(at), 0, n - 1);        // nearest boundary: the move into category k
    const t = ease(START + k * EACH - TURN, START + k * EACH + TURN, q);
    const near = set.steps[k];
    const from = k ? set.steps[k - 1] : set.all;
    const drift = 1 - 0.055 * clamp(at - Math.max(step, 0) + (step < 0 ? -0.2 : 0));
    let cam;
    if (at < -TURN / EACH) cam = pan(set.car, set.all, ease(0.92, 1.5, q));
    else cam = pan(from, near, t, k ? 0.16 : 0);
    if (at > 0) cam[2] *= mix(drift, 1, clamp(Math.abs(t - 0.5) < 0.5 ? 1 - Math.abs(t - 0.5) * 2 : 0));
    const before = k ? LIGHT[k - 1] : LIGHT[4];
    const next = LIGHT[k];
    const up = ease(1.02, 1.3, q);
    const level = (key) => mix(before[key] || 0, next[key] || 0, t) * up;
    return {
      cam,
      move: Math.sin(Math.PI * t) * (k ? Math.sign(near[0] - from[0]) : 0),
      apart: LATE.map((d) => ease(1.02 + d * 0.5, 1.54 + d * 0.5, q)),
      swap: ease(0.94, 1.06, q),
      car: 1 - 0.68 * ease(0.74, 0.98, q),
      sweep: mix(-500, 2100, clamp((q - 0.02) / 0.5)),
      layers: before.layers.map((v, i) => Math.max(mix(v, next.layers[i], t) * up, 0.32 * (1 - up))),
      groups: [level('lamps'), level('motor'), level('brakes')],
      glow: mix(k - 1 === 1 ? 1 : 0, k === 1 ? 1 : 0, t),
      step, at,
      shade: ease(START - TURN, START + TURN, q),
      title: ease(0.04, 0.24, q) * (1 - ease(0.78, 0.98, q)),
    };
  };

  /* ---------------------------------------------------------------- parts scene: drawing */

  const VERT = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D uCar, uParts, uMap;
  uniform vec2 uRes;
  uniform float uCam[5];
  uniform vec2 uOff[8];
  uniform float uL[8];
  uniform vec3 uGroup;
  uniform float uSwap, uCarL, uSweep, uLod, uGlow, uIn, uSoft;
  out vec4 o;
  const vec2 S = vec2(1376., 768.);
  vec4 tile(int t, vec2 uv){
    vec2 h = .5 / S;
    return texture(uMap, clamp(uv * .5, h, .5 - h) + vec2(t & 1, t >> 1) * .5);
  }
  vec3 lit(vec3 c, float l){ return c * l * mix(vec3(1.06, .74, .78), vec3(1.), smoothstep(0., .8, l)); }
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec2 s = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    float k = uCam[2] / uRes.x;
    vec2 w = vec2(uCam[0], uCam[1]) + (s - vec2(uCam[3], uCam[4]) * uRes) * k;

    vec4 car = vec4(0.);
    if (uSwap < 1.) {
      vec2 uv = w / S;
      if (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) {
        car = textureLod(uCar, uv, uLod);
        float d = uSweep - w.x - (w.y - 400.) * .5;
        float shown = smoothstep(-160., 260., d);
        car.rgb = lit(car.rgb, uCarL * mix(.03, 1., shown)) + car.rgb * .5 * exp(-d * d / 26000.) * uCarL;
      }
    }

    vec4 all_ = vec4(0.);
    if (uSwap > 0.) for (int i = 0; i < 8; i++) {
      vec2 uv = (w - uOff[i]) / S;
      if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) continue;
      vec4 m = tile(i < 3 ? 0 : i < 6 ? 1 : 2, uv);
      float a = i == 0 || i == 3 || i == 6 ? m.r : i == 1 || i == 4 || i == 7 ? m.g : m.b;
      if (a < .004) continue;
      vec4 lampM = tile(2, uv), mech = tile(3, uv);
      float l = max(uL[i], max(uGroup.x * lampM.b, max(uGroup.y * mech.r, uGroup.z * mech.g)));
      vec4 c = textureLod(uParts, uv, uLod + (1. - smoothstep(.1, .7, l)) * 2.4 * uSoft) * a;
      c.rgb = lit(c.rgb, l) + vec3(.86, .94, 1.) * mech.b * a * uGlow * .45;
      all_ = c + all_ * min(1., (1. - c.a) / max(all_.a, .001));
    }

    vec4 pic = mix(car, all_, uSwap);

    // The room: a wide wine haze behind the subject, a pool of light on the floor, the shadow under the car.
    vec2 c0 = (s / uRes - vec2(uCam[3], uCam[4] - .06)) * vec2(uRes.x / uRes.y, 1.);
    c0.x /= max(1., uRes.x / uRes.y * .72);
    vec3 room = vec3(.135, .052, .066) * exp(-dot(c0, c0) * 5.2);
    vec2 f = (w - vec2(690., 640.)) / vec2(820., 74.);
    float whole = 1. - uSwap;
    room += vec3(.2, .13, .14) * exp(-dot(f, f) * 1.6) * whole * uCarL;
    vec2 h = (w - vec2(690., 622.)) / vec2(560., 26.);
    room *= 1. - .85 * exp(-dot(h, h) * 1.4) * whole;

    vec2 a1 = (w - uOff[2] - vec2(500., 380.)) / vec2(150., 92.), a2 = (w - uOff[2] - vec2(225., 428.)) / vec2(96., 70.);
    vec3 bloom = vec3(.72, .84, 1.) * (exp(-dot(a1, a1) * 2.2) * .26 + exp(-dot(a2, a2) * 2.2) * .16) * uGlow;

    vec3 rgb = room * (1. - pic.a) + pic.rgb + bloom;
    rgb += (rnd(s) - .5) / 160. * (1. - pic.a);
    o = vec4(rgb, pic.a) * uIn;
  }`;

  let gl;
  let u;
  let ready = false;
  const give = () => { root.classList.remove('cine'); ready = false; gl = null; };
  if (root.classList.contains('cine')) {
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (gl) {
      const program = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, text]) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, text);
        gl.compileShader(sh);
        gl.attachShader(program, sh);
      });
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.useProgram(program);
        u = Object.fromEntries(['uCar', 'uParts', 'uMap', 'uRes', 'uCam', 'uOff', 'uL', 'uGroup', 'uSwap', 'uCarL', 'uSweep', 'uLod', 'uGlow', 'uIn', 'uSoft'].map((n) => [n, gl.getUniformLocation(program, n)]));
        canvas.addEventListener('webglcontextlost', give);
      } else { console.warn(gl.getProgramInfoLog(program)); give(); }
    } else give();
  }

  const load = async () => {
    const blobs = await Promise.all(['car', 'parts', 'map'].map(async (n) => {
      const res = await fetch(`assets/img/scene-${n}.webp`);
      if (!res.ok) throw new Error(res.status);
      return createImageBitmap(await res.blob(), { premultiplyAlpha: n === 'map' ? 'none' : 'premultiply', colorSpaceConversion: 'none' });
    }));
    if (!gl) return;
    blobs.forEach((bitmap, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i < 2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (i < 2) gl.generateMipmap(gl.TEXTURE_2D);
      bitmap.close();
      gl.uniform1i([u.uCar, u.uParts, u.uMap][i], i);
    });
    ready = true;
    go(true);
  };

  const pins = $$('.pins li', pin).map((el) => {
    const [step, x, y] = el.dataset.at.split(' ').map(Number);
    el.innerHTML = `<span>${el.textContent}</span>`;
    return { el, step, x, y };
  });

  const steps = document.createElement('div');
  steps.className = 'parts-steps';
  steps.setAttribute('role', 'group');
  steps.setAttribute('aria-label', 'Go to a product category');
  const bars = tiles.map((li, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = $('h3', li).textContent;
    b.setAttribute('aria-label', b.textContent);
    b.addEventListener('click', () => show(i));
    steps.append(b);
    return b;
  });
  if (gl) pin.append(steps);

  const topOf = () => parts.getBoundingClientRect().top + scrollY;
  const show = (i) => scrollTo({ top: topOf() + (START + (i + 0.5) * EACH) * pin.offsetHeight, behavior: 'smooth' });
  tiles.forEach((li, i) => li.addEventListener('focusin', (e) => {
    if (gl && e.target.matches(':focus-visible') && !li.classList.contains('is-on')) show(i);
  }));

  let last = -2;
  const paint = (q) => {
    const W = pin.clientWidth;
    const H = pin.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, W < 768 ? 2 : 1.5);
    const w = Math.round(W * dpr);
    const h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const wide = W > H;
    const s = stage(q, wide);
    // A wide, low window needs more width to keep the same height of picture in view.
    if (wide) s.cam[2] *= Math.max(1, W / H / 1.6);

    // Until the pin is stuck the film still has the screen; both are the same dark when they change over.
    parts.classList.toggle('is-in', q > -0.01);
    pin.style.setProperty('--shade', s.shade.toFixed(3));
    pin.style.setProperty('--title', s.title.toFixed(3));
    pin.style.setProperty('--bar', s.shade.toFixed(3));
    const step = q < START ? -1 : clamp(s.step, 0, 4);
    if (step !== last) {
      tiles.forEach((li, i) => { li.classList.toggle('is-on', i === step); li.classList.toggle('is-past', i < step); });
      bars.forEach((b, i) => { if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      last = step;
    }
    bars.forEach((b, i) => b.style.setProperty('--f', clamp(s.at - i).toFixed(3)));

    const [cx, cy, span, fx, fy] = s.cam;
    const held = s.at - s.step;
    const settled = held > 0.24 && held < 0.76;
    pins.forEach((p) => {
      const on = settled && p.step === s.step;
      if (p.step === s.step) {
        const x = ((p.x - cx) / span + fx) * W;
        // No room at the right for the name: it goes to the left of its dot.
        if (on && !p.el.classList.contains('is-on')) p.el.classList.toggle('is-left', x + p.el.offsetWidth + 16 > W);
        p.el.style.transform = `translate(${x}px, ${(p.y - cy) / span * W + fy * H}px)${p.el.classList.contains('is-left') ? ' translateX(-100%)' : ''}`;
      }
      p.el.classList.toggle('is-on', on);
    });

    if (!ready) return;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1fv(u.uCam, s.cam);
    gl.uniform2fv(u.uOff, HOME.flatMap((v, i) => [v[0] * (1 - s.apart[i]) - s.move * DEPTH[i] * span * 0.3, v[1] * (1 - s.apart[i])]));
    gl.uniform1fv(u.uL, s.layers);
    gl.uniform3fv(u.uGroup, s.groups);
    gl.uniform1f(u.uSwap, s.swap);
    gl.uniform1f(u.uCarL, s.car);
    gl.uniform1f(u.uSweep, s.sweep);
    gl.uniform1f(u.uLod, Math.max(0, Math.log2(2 * span / w)));
    gl.uniform1f(u.uGlow, s.glow);
    gl.uniform1f(u.uIn, ease(0, 0.16, q));
    gl.uniform1f(u.uSoft, s.shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* ---------------------------------------------------------------- one clock: the scene follows the scroll with a little weight */

  let cur = null;
  let then = 0;
  let running = false;
  let forced = false;
  const tick = (now) => {
    const goal = scrollY;
    const dt = Math.min(0.05, (now - then) / 1000 || 0.016);
    then = now;
    const first = cur === null;
    const was = cur;
    cur = first || Math.abs(goal - cur) < 0.4 ? goal : cur + (goal - cur) * (1 - Math.exp(-dt * 8));
    if (cur !== was || forced) {
      forced = false;
      const vh = heroPin.offsetHeight;
      const p = clamp(cur / (hero.offsetHeight - (gl ? 0 : vh * 0.5)) * (gl ? 2 : 1));
      if (cur < hero.offsetHeight + vh) {
        heroPin.style.setProperty('--p', p.toFixed(4));
        const hid = p > 0.98;
        if (hid !== covered) { covered = hid; button.style.visibility = hid ? 'hidden' : ''; playIf(); }
      }
      if (gl) {
        const q = (cur - topOf()) / pin.offsetHeight;
        if (q > -1.05 && q < START + 5 * EACH + 1.1) paint(q);
      }
    }
    running = cur !== goal;
    if (running) requestAnimationFrame(tick);
  };
  function go(force) {
    if (force === true) forced = true;
    if (!running) { running = true; then = performance.now(); requestAnimationFrame(tick); }
  }
  addEventListener('scroll', go, { passive: true });
  addEventListener('resize', () => go(true));
  go(true);
  if (gl) {
    const fetchScene = () => load().catch(() => { give(); steps.remove(); });
    if (scrollY > 0 || location.hash) fetchScene(); else addEventListener('scroll', fetchScene, { once: true, passive: true });
  }
})();
