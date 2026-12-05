/* ==========================================================================
   LifeHub — "The Build" · procedural Three.js film
   Everything is a pure function of film progress p ∈ [0,1] (plus a little
   time-based life: drifting mist, breathing figure, birds, water shimmer),
   so scrubbing backwards is exactly as smooth as forwards.
   ========================================================================== */
import * as THREE from 'three';

/* ---------------- helpers ---------------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const eOut3 = t => 1 - Math.pow(1 - t, 3);
const eInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eBack = t => { const c1 = 1.5, c3 = c1 + 1; return t <= 0 ? 0 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const GRAD = ['#0c9ce4', '#243c84', '#540c6c', '#b424cc', '#e45484', '#fc9c54', '#fcc860'].map(c => new THREE.Color(c));
const gradAt = t => { t = clamp(t) * (GRAD.length - 1); const i = Math.min(GRAD.length - 2, Math.floor(t)); return GRAD[i].clone().lerp(GRAD[i + 1], t - i); };

/** Box whose origin sits at the centre of its base, so scale.y "grows" it. */
function baseBox(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; }
function meshAt(geo, mat, x, y, z, opt = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = opt.cast !== false; m.receiveShadow = opt.receive !== false; return m;
}
/** Box spanning [x0,x1]×[z0,z1] from y0 upward with height h. */
function spanBox(mat, x0, x1, y0, h, z0, z1, opt) {
  return meshAt(baseBox(x1 - x0, h, z1 - z0), mat, (x0 + x1) / 2, y0, (z0 + z1) / 2, opt);
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4; return t;
}
function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128) {
  return canvasTex(size, size, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, w, w); });
}
/** Piecewise interpolation of keyed {p, ...} objects (Color / number fields). */
function sampler(keys) {
  return p => {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i], b = keys[i + 1], t = smooth(seg(p, a.p, b.p)), o = {};
    for (const k in a) {
      if (k === 'p') continue;
      o[k] = a[k] instanceof THREE.Color ? a[k].clone().lerp(b[k], t) : lerp(a[k], b[k], t);
    }
    return o;
  };
}

/* ======================================================================== */
export function createFilm(canvas, opts = {}) {
  const mobile = opts.mobile;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 4000);
  scene.fog = new THREE.Fog(0x1c2442, 40, 420);

  /* ---------------- time-of-day ---------------- */
  const C = h => new THREE.Color(h);
  const sky = sampler([
    { p: 0.00, zen: C('#070b22'), hor: C('#26305a'), sun: C('#ff8a5a'), elev: -9, az: -70, sunI: 0.0, hemS: C('#5b6ca8'), hemG: C('#1a1d22'), hemI: 0.55, fog: C('#1b2343'), fogN: 25, fogF: 260, exp: 1.05, star: 1.0, glow: 0.15 },
    { p: 0.11, zen: C('#1c2756'), hor: C('#c98078'), sun: C('#ff8f5a'), elev: -2, az: -66, sunI: 0.4, hemS: C('#9294c4'), hemG: C('#3a2e28'), hemI: 1.15, fog: C('#7c6278'), fogN: 30, fogF: 300, exp: 1.4, star: 0.35, glow: 0.5 },
    { p: 0.20, zen: C('#2f5596'), hor: C('#ffc195'), sun: C('#ffb27a'), elev: 7, az: -60, sunI: 2.0, hemS: C('#a9bfe0'), hemG: C('#4a3a2c'), hemI: 0.75, fog: C('#e2b9a0'), fogN: 50, fogF: 420, exp: 1.0, star: 0, glow: 0.9 },
    { p: 0.38, zen: C('#3b7fd0'), hor: C('#d4e4f0'), sun: C('#fff0da'), elev: 34, az: -35, sunI: 3.0, hemS: C('#b8d4f0'), hemG: C('#5a4a38'), hemI: 0.85, fog: C('#cdd9e3'), fogN: 70, fogF: 620, exp: 1.0, star: 0, glow: 0.35 },
    { p: 0.58, zen: C('#3678c8'), hor: C('#dbe8f1'), sun: C('#fff4e4'), elev: 52, az: 10, sunI: 3.1, hemS: C('#bcd6ef'), hemG: C('#56503c'), hemI: 0.9, fog: C('#d3dee6'), fogN: 80, fogF: 700, exp: 0.98, star: 0, glow: 0.3 },
    { p: 0.72, zen: C('#4577bb'), hor: C('#f3d9b8'), sun: C('#ffdcaa'), elev: 24, az: 42, sunI: 2.8, hemS: C('#c3cfe2'), hemG: C('#5a4632'), hemI: 0.85, fog: C('#e7d3bd'), fogN: 90, fogF: 760, exp: 1.0, star: 0, glow: 0.55 },
    { p: 0.84, zen: C('#34447c'), hor: C('#ffad66'), sun: C('#ff9a4a'), elev: 7, az: 58, sunI: 2.3, hemS: C('#b4a0b8'), hemG: C('#4a3426'), hemI: 0.75, fog: C('#d99a72'), fogN: 90, fogF: 720, exp: 1.05, star: 0, glow: 1.0 },
    { p: 0.92, zen: C('#161a44'), hor: C('#b35e6a'), sun: C('#ff7a52'), elev: -3, az: 64, sunI: 0.25, hemS: C('#5d6494'), hemG: C('#1a1618'), hemI: 0.6, fog: C('#4a3352'), fogN: 70, fogF: 600, exp: 1.1, star: 0.35, glow: 0.6 },
    { p: 1.00, zen: C('#04061a'), hor: C('#151a3d'), sun: C('#ff6a48'), elev: -14, az: 70, sunI: 0.0, hemS: C('#41558c'), hemG: C('#0d0f16'), hemI: 0.5, fog: C('#0c1029'), fogN: 60, fogF: 560, exp: 1.15, star: 1.0, glow: 0.1 },
  ]);
  const SHIFT = sampler([{ p: 0, s: 0 }, { p: .09, s: 0 }, { p: .12, s: .1 }, { p: .2, s: .1 }, { p: .235, s: .17 }, { p: .49, s: .17 }, { p: .52, s: -.15 }, { p: .62, s: -.15 }, { p: .645, s: .16 }, { p: .75, s: .16 }, { p: .78, s: .05 }, { p: .9, s: .05 }, { p: .93, s: 0 }, { p: 1, s: 0 }]);
  const HOUR = sampler([{ p: 0, h: 4.75 }, { p: .11, h: 5.75 }, { p: .2, h: 6.4 }, { p: .38, h: 9.2 }, { p: .58, h: 12.4 }, { p: .72, h: 15.8 }, { p: .84, h: 17.9 }, { p: .92, h: 18.75 }, { p: 1, h: 21.4 }]);

  /* sky dome */
  const skyUniforms = { uZen: { value: C('#000') }, uHor: { value: C('#000') }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: C('#fff') }, uGlow: { value: .5 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 uZen,uHor,uSunDir,uSunCol; uniform float uGlow; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uHor, uZen, pow(clamp(h,0.,1.), .55));
        col = mix(col, uHor*0.55, smoothstep(0.,-.25,h));
        float s = max(dot(d, normalize(uSunDir)), 0.);
        col += uSunCol * (pow(s, 6.) * .35 + pow(s, 64.) * .6) * uGlow;
        col += uSunCol * pow(1.-abs(h), 8.) * .12 * uGlow;
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), skyMat);
  scene.add(skyMesh);

  /* environment map from the sky (glass + water reflections) */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), skyMat));
  let envRT = null, envP = -1, envT = 0;

  /* stars */
  const starGeo = new THREE.BufferGeometry(); {
    const n = mobile ? 900 : 1800, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = hash(i + 1), v = hash(i + 7.3); const th = u * Math.PI * 2, ph = Math.acos(1 - v * 0.95); pos.set([Math.sin(ph) * Math.cos(th) * 1500, Math.cos(ph) * 1500, Math.sin(ph) * Math.sin(th) * 1500], i * 3); }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 1, depthWrite: false, fog: false });
  scene.add(new THREE.Points(starGeo, starMat));

  /* sun disc */
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunSprite.scale.setScalar(180); scene.add(sunSprite);

  /* lights */
  const hemi = new THREE.HemisphereLight(0xbcd6ef, 0x4a3a2c, 0.8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42;
  scene.add(sun, sun.target);

  /* ---------------- materials ---------------- */
  const M = {
    concrete: new THREE.MeshStandardMaterial({ color: 0xb6b0a6, roughness: 0.95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.85 }),
    wallFinish: new THREE.MeshStandardMaterial({ color: 0xb6b0a6, roughness: 0.9 }),   // lerps concrete → white
    timber: new THREE.MeshStandardMaterial({ color: 0x9c6b44, roughness: 0.7 }),
    darkTimber: new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.8 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
    ridge: new THREE.MeshStandardMaterial({ color: 0x8d3a22, roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x24343d, metalness: 0.35, roughness: 0.06, transparent: true, opacity: 0, emissive: 0xffb062, emissiveIntensity: 0, envMapIntensity: 1.4 }),
    mullion: new THREE.MeshStandardMaterial({ color: 0x23211f, roughness: 0.5, metalness: 0.4 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xe4ddd0, roughness: 0.9 }),
    deck: new THREE.MeshStandardMaterial({ color: 0xa97a52, roughness: 0.75 }),
    poolTile: new THREE.MeshStandardMaterial({ color: 0x9fd7df, roughness: 0.4 }),
    water: new THREE.MeshStandardMaterial({ color: 0x2fa9bb, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.88, emissive: 0x0d5d6a, emissiveIntensity: 0.6, envMapIntensity: 1.6 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 1 }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1 }),
    frond: new THREE.MeshStandardMaterial({ color: 0x5f8f3c, roughness: 0.8, side: THREE.DoubleSide, flatShading: true }),
    hedge: new THREE.MeshStandardMaterial({ color: 0x3f6b32, roughness: 1, flatShading: true }),
    road: new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.95 }),
    crane: null,
    lamp: new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0xffc27a, emissiveIntensity: 0 }),
    interior: new THREE.MeshBasicMaterial({ color: 0xffc887, transparent: true, opacity: 0 }),
    skin: new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 }),
    cloth: new THREE.MeshStandardMaterial({ color: 0xf3efe8, roughness: 0.9 }),
    mat: new THREE.MeshStandardMaterial({ color: 0xb424cc, roughness: 0.8 }),
    umbrella: new THREE.MeshStandardMaterial({ color: 0xe45484, roughness: 0.8, side: THREE.DoubleSide }),
  };
  // per-instance colours multiply these
  M.terracotta.color.set(0xffffff); M.foliage.color.set(0xffffff);

  /* ---------------- ground ---------------- */
  const groundU = { uDirt: { value: 0 }, uLawn: { value: 0 }, uMeadow: { value: C('#3f4a2a') }, uMeadow2: { value: C('#625f3a') }, uDirtC: { value: C('#7a5c40') }, uDirtC2: { value: C('#9a7650') }, uLawnC: { value: C('#4e8a35') }, uLawnC2: { value: C('#6fa548') } };
  const groundMat = new THREE.MeshStandardMaterial({ roughness: 1, color: 0xffffff });
  groundMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, groundU);
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWPos = (modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = `varying vec3 vWPos; uniform float uDirt, uLawn; uniform vec3 uMeadow,uMeadow2,uDirtC,uDirtC2,uLawnC,uLawnC2;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*vn(p);p*=2.03;a*=.5;}return v;}
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 xz = vWPos.xz;
        float n1 = fbm(xz*.08), n2 = fbm(xz*.6+7.), n3 = fbm(xz*.015+3.);
        vec3 col = mix(uMeadow, uMeadow2, smoothstep(.3,.75,n1)) * (.82 + .3*n2);
        col = mix(col, col*vec3(.86,.92,.8), smoothstep(.4,.7,n3));
        vec2 half_ = vec2(15.,12.)*uDirt;
        vec2 q = abs(xz) - half_;
        float dRect = length(max(q,0.)) + min(max(q.x,q.y),0.);
        float dirt = (1.-smoothstep(-.5,1.2+n2*1.5,dRect)) * step(.001,uDirt);
        col = mix(col, mix(uDirtC,uDirtC2,n2)*(.85+.25*n1), dirt);
        float dL = length(xz - vec2(0.,2.)) + (n1-.5)*8.;
        float lawn = 1.-smoothstep(uLawn-2.5, uLawn, dL);
        vec3 lc = mix(uLawnC, uLawnC2, smoothstep(.25,.8,n1)) * (.88+.22*n2);
        lc *= 1. - .08*step(.5, fract(xz.x*.25));   // mowing stripes
        col = mix(col, lc, lawn*step(.01,uLawn));
        diffuseColor.rgb = col;`);
  };
  groundMat.customProgramCacheKey = () => 'lh-ground';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  /* distant hills — layered low-poly silhouettes that the fog turns into depth */
  {
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x40523a, roughness: 1, flatShading: true });
    const g = new THREE.IcosahedronGeometry(1, 1);
    const n = 46, im = new THREE.InstancedMesh(g, hillMat, n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash(i) * .2, r = 420 + hash(i + 3) * 380;
      const s = 70 + hash(i + 9) * 120;
      m4.compose(new THREE.Vector3(Math.cos(a) * r, -s * .55, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, hash(i) * 6, 0)), new THREE.Vector3(s * 1.8, s * (0.7 + hash(i + 5) * .5), s * 1.4));
      im.setMatrixAt(i, m4);
    }
    scene.add(im);
  }

  /* ---------------- mist ---------------- */
  const mistTex = canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0, a = .5, f = 1 / 48;
      for (let k = 0; k < 4; k++) { v += a * (Math.sin(x * f * 6.3 + Math.sin(y * f * 4.1 + k) * 2 + k * 1.7) * .5 + .5) * (Math.sin(y * f * 5.7 + Math.cos(x * f * 3.3) + k) * .5 + .5); a *= .5; f *= 2; }
      const dx = x / w - .5, dy = y / h - .5, fall = clamp(1 - Math.sqrt(dx * dx + dy * dy) * 2);
      const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = clamp(v * 1.4 - .1) * fall * 255;
    }
    g.putImageData(img, 0, 0);
  });
  const mists = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0, depthWrite: false, color: 0xd8dcf0, fog: true }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = hash(i) * 6; m.position.set((hash(i + 1) - .5) * 120, 0.6 + i * 0.9, (hash(i + 2) - .5) * 120);
    m.renderOrder = 2; scene.add(m); mists.push(m);
  }

  /* ---------------- survey lines (bird gradient, drawn on) ---------------- */
  const survey = [];
  const surveyGroup = new THREE.Group(); scene.add(surveyGroup);
  function surveyLine(points, radius, startP, endP, closed = false) {
    const curve = points.length === 2 ? new THREE.LineCurve3(points[0], points[1]) : new THREE.CatmullRomCurve3(points, closed, 'centripetal');
    const segs = points.length === 2 ? 48 : 160;
    const mk = (r, op) => {
      const geo = new THREE.TubeGeometry(curve, segs, r, 5, false);
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { const c = gradAt((pos.getX(i) + 18) / 36); col.set([c.r, c.g, c.b], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      m.renderOrder = 3; surveyGroup.add(m); return m;
    };
    const core = mk(radius, 1), glow = mk(radius * 4.5, .28);
    const entry = { core, glow, startP, endP, total: core.geometry.index.count, per: 6 * 5 };
    survey.push(entry); return entry;
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = 0.05;
  // plot boundary
  [[V(-15, Y, -12), V(15, Y, -12)], [V(15, Y, -12), V(15, Y, 12)], [V(15, Y, 12), V(-15, Y, 12)], [V(-15, Y, 12), V(-15, Y, -12)]]
    .forEach((pts, i) => surveyLine(pts, .07, .095 + i * .012, .13 + i * .012));
  // house footprint + upper floor + pool
  [[V(-7, Y, -4.5), V(7, Y, -4.5)], [V(7, Y, -4.5), V(7, Y, 4.5)], [V(7, Y, 4.5), V(-7, Y, 4.5)], [V(-7, Y, 4.5), V(-7, Y, -4.5)],
   [V(1, Y, 6.5), V(9, Y, 6.5)], [V(9, Y, 6.5), V(9, Y, 10)], [V(9, Y, 10), V(1, Y, 10)], [V(1, Y, 10), V(1, Y, 6.5)]]
    .forEach((pts, i) => surveyLine(pts, .05, .125 + (i % 4) * .008 + (i > 3 ? .02 : 0), .15 + (i % 4) * .008 + (i > 3 ? .02 : 0)));
  // setting-out grid
  for (let x = -7; x <= 7; x += 3.5) surveyLine([V(x, Y, -6.5), V(x, Y, 6.5)], .025, .14 + (x + 7) * .002, .17 + (x + 7) * .002);
  for (let z = -4.5; z <= 4.5; z += 4.5) surveyLine([V(-9, Y, z), V(9, Y, z)], .025, .145 + (z + 4.5) * .002, .175 + (z + 4.5) * .002);
  // sun path — the house is drawn around the sun
  {
    const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); pts.push(V(Math.cos(a) * -19, Math.sin(a) * 15 + 0.2, -Math.sin(a) * 6 + 2)); }
    surveyLine(pts, .06, .13, .2);
  }
  // stakes
  const stakeGeo = baseBox(.08, .9, .08), stakeCapGeo = new THREE.SphereGeometry(.12, 10, 8);
  const stakes = [];
  [[-15, -12], [15, -12], [15, 12], [-15, 12], [-7, -4.5], [7, -4.5], [7, 4.5], [-7, 4.5], [1, 6.5], [9, 6.5], [9, 10], [1, 10]].forEach(([x, z], i) => {
    const s = new THREE.Group(); s.position.set(x, 0, z);
    const post = new THREE.Mesh(stakeGeo, new THREE.MeshStandardMaterial({ color: 0xe9d9b6 })); post.castShadow = true;
    const cap = new THREE.Mesh(stakeCapGeo, new THREE.MeshBasicMaterial({ color: gradAt(i / 11), toneMapped: false })); cap.position.y = .95;
    s.add(post, cap); s.userData.t = .1 + i * .006; s.scale.setScalar(0); scene.add(s); stakes.push(s);
  });

  /* ---------------- the house ---------------- */
  const house = new THREE.Group(); scene.add(house);
  const parts = [];   // {obj, a, b, mode, ...}
  const add = (obj, a, b, mode = 'grow', extra = {}) => { house.add(obj); parts.push({ obj, a, b, mode, ...extra }); return obj; };

  // plinth
  add(spanBox(M.concrete, -7.5, 7.5, 0, .6, -5, 5), .20, .24, 'grow');
  // entry steps
  for (let i = 0; i < 3; i++) add(spanBox(M.concrete, -6.6, -4.4, 0, .2 * (3 - i), 5 + i * .4, 5.4 + i * .4), .225 + i * .006, .245 + i * .006, 'grow');
  // ground columns
  const colXs = [-7, -3.5, 0, 3.5, 7], colZs = [-4.5, 4.5];
  colXs.forEach((x, i) => colZs.forEach((z, j) => add(meshAt(baseBox(.36, 3.2, .36), M.wallFinish, clamp(x, -6.82, 6.82), .6, clamp(z, -4.32, 4.32)), .245 + (i * 2 + j) * .004, .27 + (i * 2 + j) * .004, 'grow')));
  // first-floor slab (drops in)
  add(spanBox(M.concrete, -7.4, 7.4, 3.8, .32, -4.9, 4.9), .285, .31, 'drop', { from: 7 });
  // ground walls (rise)
  const gw = [[-7, 7, -4.5, -4.22], [-7, -6.72, -4.5, 4.5], [6.72, 7, -4.5, 4.5], [-7, -5.2, 4.22, 4.5], [4.8, 7, 4.22, 4.5]];
  gw.forEach((w, i) => add(spanBox(M.wallFinish, w[0], w[1], .6, 3.2, w[2], w[3]), .31 + i * .007, .345 + i * .007, 'grow'));
  // upper columns + walls
  [[-6, -4], [1.5, -4], [-6, 3], [1.5, 3]].forEach(([x, z], i) => add(meshAt(baseBox(.3, 3, .3), M.wallFinish, clamp(x, -5.85, 1.35), 4.12, clamp(z, -3.85, 2.85)), .315 + i * .004, .335 + i * .004, 'grow'));
  const uw = [[-6, 1.5, -4, -3.75], [-6, -5.75, -4, 3], [1.25, 1.5, -4, 3]];
  uw.forEach((w, i) => add(spanBox(M.wallFinish, w[0], w[1], 4.12, 3, w[2], w[3]), .34 + i * .008, .372 + i * .008, 'grow'));
  // slatted front panel (dark wall + timber slats)
  add(spanBox(M.darkTimber, -1.2, 1.25, 4.12, 3, 2.72, 2.95), .36, .385, 'grow');
  const slatG = baseBox(.09, 3, .14), slats = new THREE.InstancedMesh(slatG, M.timber, 12); slats.castShadow = true;
  house.add(slats);
  // gable ends (triangles in the z-y plane, thickness along x)
  const gableShape = new THREE.Shape([new THREE.Vector2(-4, 0), new THREE.Vector2(3, 0), new THREE.Vector2(-.5, 1.85)].map(v => v));
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: .25, bevelEnabled: false });
  gableGeo.rotateY(-Math.PI / 2);   // shape x → world z (negated), depth → world x
  [-5.75, 1.5].forEach((x, i) => { const m = meshAt(gableGeo.clone(), M.wallFinish, x, 7.12, 0); add(m, .372 + i * .006, .395 + i * .006, 'grow'); });
  // glazing
  const glassParts = [];
  const gpane = (x0, x1, y0, h, z) => { const m = spanBox(M.glass, x0, x1, y0, h, z - .03, z + .03, { cast: false }); add(m, .375, .41, 'fade'); glassParts.push(m); return m; };
  gpane(-5.2, 4.8, .6, 3.2, 4.36);
  gpane(-5.75, -1.2, 4.12, 3, 2.86);
  gpane(-6.72, -6.7, .6, 3.2, 0); // (tiny, keeps side reading as glass at night)
  [-1.9, 1.5].forEach(x => add(spanBox(M.mullion, x - .04, x + .04, .6, 3.2, 4.3, 4.42, { cast: false }), .39, .41, 'grow'));
  add(spanBox(M.mullion, -3.5, -3.45, 4.12, 3, 2.82, 2.92, { cast: false }), .39, .41, 'grow');
  // door
  add(spanBox(M.timber, -6.6, -5.5, .6, 2.6, 4.46, 4.56), .4, .42, 'grow');
  // interior glow (visible through glass at dusk)
  const interior = [];
  [[-6.7, 6.7, 3.78, -4.2, 4.2], [-5.7, 1.2, 6.9, -3.7, 2.7]].forEach(([x0, x1, y, z0, z1]) => {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M.interior); pl.rotation.x = Math.PI / 2; pl.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); house.add(pl); interior.push(pl);
  });
  { const back = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 3), M.interior); back.position.set(0, 2.2, -4.2); house.add(back); }

  // rafters, fascia
  const RIDGE_Y = 9.0, EAVE_Y = 7.05, RZ = -.5, FZ = 3.65, BZ = -4.65, RX0 = -6.7, RX1 = 2.2;
  const slopeLenF = Math.hypot(FZ - RZ, RIDGE_Y - EAVE_Y), slopeA = Math.atan2(RIDGE_Y - EAVE_Y, FZ - RZ);
  for (let i = 0; i < 9; i++) {
    const x = lerp(RX0 + .2, RX1 - .2, i / 8);
    [1, -1].forEach(side => {
      const g = new THREE.BoxGeometry(.12, .16, slopeLenF); const m = new THREE.Mesh(g, M.timber); m.castShadow = true;
      m.position.set(x, (EAVE_Y + RIDGE_Y) / 2 - .1, side > 0 ? (FZ + RZ) / 2 : (BZ + RZ) / 2); m.rotation.x = side > 0 ? slopeA : -slopeA;
      add(m, .42 + i * .002, .44 + i * .002, 'pop');
    });
  }
  // terracotta tiles (instanced cascade)
  const TROWS = 11, TCOLS = 22;
  const tileGeo = new THREE.BoxGeometry((RX1 - RX0) / TCOLS * 1.02, .06, slopeLenF / TROWS * 1.12);
  const tiles = new THREE.InstancedMesh(tileGeo, M.terracotta, TROWS * TCOLS * 2); tiles.castShadow = true; tiles.receiveShadow = true;
  const tileInfo = [];
  { let k = 0; const col = new THREE.Color();
    for (const side of [1, -1]) for (let r = 0; r < TROWS; r++) for (let c = 0; c < TCOLS; c++) {
      const s = (r + .5) / TROWS * slopeLenF, x = RX0 + (c + .5) * (RX1 - RX0) / TCOLS;
      const ez = side > 0 ? FZ : BZ, dirz = side > 0 ? -1 : 1;
      const y = EAVE_Y + s * Math.sin(slopeA) + .08, z = ez + dirz * s * Math.cos(slopeA);
      tileInfo.push({ x, y, z, rx: side > 0 ? slopeA : -slopeA, t: (r / TROWS) * .55 + (c / TCOLS) * .25 + (side < 0 ? .12 : 0) + hash(k) * .06 });
      col.setHSL(.04 + hash(k * 3) * .012, .55 + hash(k * 5) * .1, .38 + hash(k * 7) * .07); tiles.setColorAt(k, col); k++;
    } }
  house.add(tiles);
  add(spanBox(M.ridge, RX0, RX1, RIDGE_Y - .02, .2, RZ - .18, RZ + .18), .49, .5, 'pop');
  [FZ, BZ].forEach(z => add(spanBox(M.darkTimber, RX0, RX1, EAVE_Y - .18, .22, z - .06, z + .06), .43, .45, 'grow'));

  // roof terrace: parapet + pergola
  [[1.5, 7.4, 4.65, 4.9], [7.15, 7.4, -4.9, 4.9], [1.5, 7.4, -4.9, -4.65]].forEach((w, i) => add(spanBox(M.wallFinish, w[0], w[1], 4.12, .9, w[2], w[3]), .36 + i * .005, .38 + i * .005, 'grow'));
  [[2.2, -3.6], [6.6, -3.6], [2.2, 3.6], [6.6, 3.6]].forEach(([x, z], i) => add(meshAt(baseBox(.18, 2.6, .18), M.timber, x, 4.12, z), .45 + i * .004, .47 + i * .004, 'grow'));
  for (let i = 0; i < 9; i++) { const z = lerp(-3.8, 3.8, i / 8); add(spanBox(M.timber, 1.9, 6.9, 6.7, .16, z - .06, z + .06), .47 + i * .003, .49 + i * .003, 'pop'); }
  [-3.6, 3.6].forEach(z => add(spanBox(M.timber, 1.9, 6.9, 6.62, .14, z - .1, z + .1), .465, .48, 'pop'));

  /* ---------------- landscape (deck, pool, plants) ---------------- */
  const land = new THREE.Group(); scene.add(land);
  const landParts = [];
  const addL = (obj, a, b, mode = 'grow', extra = {}) => { land.add(obj); landParts.push({ obj, a, b, mode, ...extra }); return obj; };
  [[-7.5, 1, 5, 12.4], [9, 10.6, 5, 12.4], [1, 9, 10, 12.4], [1, 9, 5, 6.5]].forEach((d, i) => addL(spanBox(M.stone, d[0], d[1], 0, .6, d[2], d[3]), .5 + i * .005, .52 + i * .005));
  addL(spanBox(M.deck, -7.3, .8, .6, .04, 5.2, 12.2), .515, .53);
  addL(spanBox(M.poolTile, 1, 9, 0, .12, 6.5, 10), .51, .52);
  const water = spanBox(M.water, 1.02, 8.98, 0, .5, 6.52, 9.98, { cast: false }); addL(water, .53, .575, 'grow');
  // caustic shimmer
  const caustic = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(160,255,250,.55)'; g.lineWidth = 2.2;
    for (let i = 0; i < 40; i++) { g.beginPath(); const x = hash(i) * w, y = hash(i + 3) * w; g.ellipse(x, y, 10 + hash(i + 5) * 26, 6 + hash(i + 8) * 16, hash(i + 9) * 3, 0, Math.PI * 2); g.stroke(); } }, [3, 1.4]);
  M.water.emissiveMap = caustic; M.water.needsUpdate = true;
  // stepping stones to the street
  for (let i = 0; i < 8; i++) addL(spanBox(M.stone, -6.9 + (i % 2) * .3, -5.3 + (i % 2) * .3, 0, .06, 12.8 + i * .45 * 1, 13.15 + i * .45), .535 + i * .003, .55 + i * .003, 'pop');
  // hedge around the plot (front gap for the gate)
  { const hg = baseBox(1, 1, 1); const segs = [];
    for (let x = -15; x < 15; x += 1.5) { if (x > -8 && x < -4) continue; segs.push([x + .75, 12]); segs.push([x + .75, -12]); }
    for (let z = -12; z < 12; z += 1.5) { segs.push([-15, z + .75]); segs.push([15, z + .75]); }
    segs.forEach(([x, z], i) => { const m = meshAt(hg, M.hedge, x, 0, z); m.scale.set(x === -15 || x === 15 ? .9 : 1.55, 1.1, x === -15 || x === 15 ? 1.55 : .9); m.userData.base = m.scale.clone(); addL(m, .52 + (i / segs.length) * .05, .54 + (i / segs.length) * .05, 'growS'); });
  }
  // front street (appears with the landscape)
  const street = spanBox(M.road, -260, 260, .01, .02, 15.5, 20.5, { cast: false }); addL(street, .5, .56, 'stretchX');
  // garden bollards
  const bollards = [];
  [[-8, 13], [-3, 13], [-8, 15], [-3, 15], [11, 11], [11, 3], [-10, 3], [-10, -6]].forEach(([x, z], i) => { const b = meshAt(baseBox(.15, .7, .15), M.lamp, x, 0, z); addL(b, .55 + i * .003, .56 + i * .003, 'grow'); bollards.push(b); });

  /* trees & palms */
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  function tree(x, z, s, hue) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const t = meshAt(baseBox(.35, 2.6, .35), M.trunk, 0, 0, 0); g.add(t);
    const mat = M.foliage.clone(); mat.color.setHSL(hue + .02, .32, .2);
    [[0, 3.4, 0, 1.9], [.9, 3, .4, 1.3], [-.8, 3.1, -.3, 1.4], [.1, 4.3, -.2, 1.3]].forEach(([cx, cy, cz, r]) => { const c = new THREE.Mesh(crownGeo, mat); c.position.set(cx, cy, cz); c.scale.setScalar(r); c.castShadow = true; g.add(c); });
    g.scale.setScalar(s); g.userData.s = s; return g;
  }
  function palm(x, z, h, lean) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = hash(x * z) * 6;
    const tg = new THREE.CylinderGeometry(.13, .22, h, 7, 10); tg.translate(0, h / 2, 0);
    const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + lean * y * y); }
    tg.computeVertexNormals();
    const trunk = new THREE.Mesh(tg, M.palmTrunk); trunk.castShadow = true; g.add(trunk);
    const crown = new THREE.Group(); crown.position.set(lean, h, 0); g.add(crown);
    const fg = new THREE.PlaneGeometry(.7, 3.4, 1, 8); fg.translate(0, 1.7, 0);
    const fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const y = fp.getY(i) / 3.4; fp.setZ(i, -y * y * 1.6); fp.setX(i, fp.getX(i) * (1 - y * .85)); }
    fg.computeVertexNormals();
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(fg, M.frond); f.castShadow = true; f.rotation.set(-.35 - hash(i) * .3, (i / 9) * Math.PI * 2, 0, 'YXZ'); crown.add(f); }
    g.userData.crown = crown; return g;
  }
  const plants = [];
  const preserved = [];   // existing rain trees, standing from frame one
  [[-26, -16, 2.1, .27], [24, -20, 2.4, .25], [-32, 9, 2.0, .28], [30, 4, 2.2, .26], [2, -28, 2.6, .24], [-18, -30, 1.9, .27], [40, -30, 2.4, .25], [-44, -8, 2.2, .26]].forEach(([x, z, s, h]) => { const t = tree(x, z, s, h); scene.add(t); preserved.push(t); });
  [[-12, -8, 1, .26], [-12, 6.5, .85, .28], [12, -9, 1.05, .25], [-9, -10.5, .8, .27], [11.5, -2, .9, .29]].forEach(([x, z, s, hu], i) => { const t = tree(x, z, s, hu); t.userData.t = .53 + i * .008; t.scale.setScalar(0); land.add(t); plants.push(t); });
  [[11.5, 8.2, 7.5, .9], [12.8, 5.4, 6.2, -.6], [-11, 10.5, 6.8, .7], [-13, 2, 7.8, -.8], [16.5, 15.5, 5.6, .5], [-4, -9.8, 7.2, .4], [4.5, -10.4, 6.4, -.5]].forEach(([x, z, h, l], i) => { const p = palm(x, z, h, l); p.userData.t = .545 + i * .007; p.userData.s = 1; p.scale.setScalar(0); land.add(p); plants.push(p); });

  /* ---------------- life ---------------- */
  const life = new THREE.Group(); scene.add(life);
  const lifeParts = [];
  const addLife = (obj, t) => { obj.userData.t = t; obj.userData.s = obj.scale.x || 1; obj.scale.setScalar(0); life.add(obj); lifeParts.push(obj); return obj; };
  // yoga mat + figure on the deck
  const figure = new THREE.Group(); figure.position.set(-3.6, .64, 8.6); figure.rotation.y = Math.PI / 2;
  { const mat = new THREE.Mesh(baseBox(.65, .02, 1.85), M.mat); mat.receiveShadow = true; figure.add(mat);
    const body = new THREE.Group(); figure.add(body);
    const cap = (r, l, mat) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 8), mat); m.castShadow = true; return m; };
    // warrior II, facing +x in local space
    const legF = cap(.09, .75, M.cloth); legF.position.set(0, .48, .42); legF.rotation.x = -.55; body.add(legF);
    const shinF = cap(.08, .5, M.skin); shinF.position.set(0, .22, .62); body.add(shinF);
    const legB = cap(.09, .9, M.cloth); legB.position.set(0, .45, -.35); legB.rotation.x = .55; body.add(legB);
    const torso = cap(.17, .45, M.cloth); torso.position.set(0, 1.12, 0); body.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), M.skin); head.position.set(0, 1.58, 0); head.castShadow = true; body.add(head);
    const arms = cap(.05, 1.35, M.skin); arms.position.set(0, 1.33, 0); arms.rotation.x = Math.PI / 2; body.add(arms);
    figure.userData.body = body;
  }
  addLife(figure, .628);
  // loungers by the pool
  [3.2, 6.6].forEach((x, i) => { const g = new THREE.Group(); g.position.set(x, .64, 11.4);
    const base = meshAt(baseBox(.8, .25, 1.9), M.white, 0, 0, 0); const back = meshAt(baseBox(.8, .1, .7), M.white, 0, .3, -.6); back.rotation.x = -.7; g.add(base, back); addLife(g, .645 + i * .006); });
  // breakfast under the pergola
  { const g = new THREE.Group(); g.position.set(4.4, 4.12, .2);
    const top = meshAt(new THREE.CylinderGeometry(.75, .75, .06, 24).translate(0, .76, 0), M.timber, 0, 0, 0); const leg = meshAt(baseBox(.1, .76, .1), M.darkTimber, 0, 0, 0);
    g.add(top, leg);
    [[-1.1, 0], [1.1, 0], [0, 1.1]].forEach(([x, z]) => g.add(meshAt(baseBox(.5, .46, .5), M.white, x, 0, z)));
    const fruit = ['#fc9c54', '#e45484', '#fcc860', '#7fb045'];
    fruit.forEach((c, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshStandardMaterial({ color: c, roughness: .5 })); s.position.set(-.25 + i * .17, .86, .1 * (i % 2)); g.add(s); });
    addLife(g, .675);
  }
  // potted plants on the terrace
  [[2.1, -4.2], [6.8, -4.2], [6.8, 4.3]].forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 4.12, z);
    g.add(meshAt(baseBox(.5, .5, .5), M.stone, 0, 0, 0)); const c = new THREE.Mesh(crownGeo, M.hedge); c.position.y = .9; c.scale.setScalar(.5); g.add(c); addLife(g, .66 + i * .005); });

  /* birds (bird-gradient flock) */
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .5, -1.1, .35, -.2, 0, 0, -.2, 0, 0, .5, 1.1, .35, -.2, 0, 0, -.2]), 3));
  birdGeo.computeVertexNormals();
  const NB = 16;
  const birds = new THREE.InstancedMesh(birdGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), NB);
  for (let i = 0; i < NB; i++) birds.setColorAt(i, gradAt(i / (NB - 1)));
  birds.frustumCulled = false; scene.add(birds);

  /* fireflies */
  const ffN = 60, ffGeo = new THREE.BufferGeometry(), ffPos = new Float32Array(ffN * 3);
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ map: radialTex('rgba(255,230,150,1)', 'rgba(255,200,90,0)'), size: .45, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: 0xffe2a0 });
  scene.add(new THREE.Points(ffGeo, ffMat));

  /* ---------------- crane ---------------- */
  const lattice = canvasTex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(3, 0, w - 6, w); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, w); g.moveTo(w, 0); g.lineTo(0, w); g.lineWidth = 4; g.stroke(); });
  const latMat = (rx, ry) => { const t = lattice.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color: 0xe9b43c, map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .6 }); };
  const crane = new THREE.Group(); crane.position.set(-13, 0, -9); scene.add(crane);
  const mast = meshAt(baseBox(1.1, 24, 1.1), latMat(1, 20), 0, 0, 0); crane.add(mast);
  const slew = new THREE.Group(); slew.position.y = 24; crane.add(slew);
  slew.add(meshAt(new THREE.BoxGeometry(26, .9, .9).translate(8, .45, 0), latMat(28, 1), 0, 0, 0));
  slew.add(meshAt(new THREE.BoxGeometry(2, 1.6, 1.6).translate(0, .8, 0), new THREE.MeshStandardMaterial({ color: 0xdedad0 }), 0, 0, 0));
  slew.add(meshAt(baseBox(2, 1.8, 1.4), M.concrete, -6, -.6, 0));
  slew.add(meshAt(new THREE.BoxGeometry(8, .6, .6).translate(-3.5, .3, 0), latMat(8, 1), 0, 0, 0));
  const hookLine = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 4).translate(0, -.5, 0), M.mullion); hookLine.position.set(14, 0, 0); slew.add(hookLine);
  const hook = meshAt(new THREE.BoxGeometry(.5, .5, .5), new THREE.MeshStandardMaterial({ color: 0xe9b43c }), 14, -10, 0); slew.add(hook);
  crane.scale.set(1, 0, 1);

  /* ---------------- community ---------------- */
  const community = new THREE.Group(); scene.add(community);
  // villa part geometries (local, base at 0)
  const vParts = [
    { g: baseBox(12, 3.6, 8), m: M.white, o: [0, 0, 0] },
    { g: baseBox(7, 3, 6), m: M.white, o: [-1.5, 3.6, -.5] },
    { g: (() => { const s = new THREE.Shape([new THREE.Vector2(-3.6, 0), new THREE.Vector2(3.6, 0), new THREE.Vector2(0, 1.9)]); const e = new THREE.ExtrudeGeometry(s, { depth: 7.8, bevelEnabled: false }); e.translate(0, 0, -3.9); e.rotateY(Math.PI / 2); return e; })(), m: new THREE.MeshStandardMaterial({ color: 0xa8492b, roughness: .8 }), o: [-1.5, 6.6, -.5] },
    { g: baseBox(8.4, 2.3, .14), m: null, o: [.6, .8, 4.02], glass: true },
    { g: baseBox(4.4, 2, .14), m: null, o: [-2.3, 4.1, 2.52], glass: true },
    { g: baseBox(12.4, .45, 5), m: M.stone, o: [0, 0, 6.2] },
    { g: baseBox(6, .1, 2.6), m: M.water, o: [2.8, .42, 6.3] },
  ];
  const vGlass = new THREE.MeshStandardMaterial({ color: 0x24343d, metalness: .35, roughness: .08, emissive: 0xffb062, emissiveIntensity: 0, envMapIntensity: 1.2 });
  const villaSpots = [];
  for (let gx = -6; gx <= 6; gx++) for (let gz = -5; gz <= 2; gz++) {
    const x = gx * 22, z = gz * 30 + (gz % 2 ? 0 : 0);
    if (gx === 0 && gz === 0) continue;                         // our home
    if (Math.abs(x) <= 66 && z <= -40 && z >= -140) continue;   // amenity core
    if (x <= -60 && z >= 20) continue;                          // farm
    if (x >= 60 && z >= 30) continue;                           // solar & entrance
    if (Math.abs(x) <= 25 && z === 30) continue;          // open green in front of home (finale camera)
    const d = Math.hypot(x, z);
    villaSpots.push({ x: x + (hash(gx * 13 + gz) - .5) * 2, z, rot: gz % 2 === 0 ? 0 : Math.PI, d, t: .775 + clamp(d / 170) * .07 + hash(gx * 7 + gz * 3) * .01 });
  }
  if (mobile) villaSpots.splice(60);
  const villaMeshes = vParts.map(vp => { const im = new THREE.InstancedMesh(vp.g, vp.glass ? vGlass : vp.m, villaSpots.length); im.castShadow = !vp.glass; im.receiveShadow = true; im.frustumCulled = false; community.add(im); return { im, vp }; });
  const _m = new THREE.Matrix4(), _p = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler();
  function placeVillas(p) {
    villaSpots.forEach((v, i) => {
      const k = eBack(seg(p, v.t, v.t + .035));
      _m.compose(_v.set(v.x, 0, v.z), _q.setFromEuler(_e.set(0, v.rot, 0)), _s.set(1, Math.max(k, 0.0001), 1));
      villaMeshes.forEach(({ im, vp }) => { _p.makeTranslation(vp.o[0], vp.o[1], vp.o[2]); im.setMatrixAt(i, _p.premultiply(_m)); });
    });
    villaMeshes.forEach(({ im }) => { im.instanceMatrix.needsUpdate = true; });
  }

  // roads
  const roads = [];
  const roadMat = M.road;
  const addRoad = (x0, x1, z0, z1, t) => { const r = spanBox(roadMat, x0, x1, .015, .02, z0, z1, { cast: false }); r.userData.t = t; r.userData.axis = (x1 - x0) > (z1 - z0) ? 'x' : 'z'; r.scale[r.userData.axis] = 0.0001; community.add(r); roads.push(r); };
  for (let gz = -5; gz <= 2; gz += 1) if (gz !== 0) addRoad(-150, 150, gz * 30 + 15.5, gz * 30 + 20.5, .765 + Math.abs(gz) * .004);
  [-11, 11].forEach(x => addRoad(x - 2.5, x + 2.5, -160, 90, .768));
  addRoad(-2.5, 2.5, 20, 110, .762);   // entrance boulevard

  // anchors
  const anchors = [];
  const anchor = (g, t, label, at) => { g.userData.t = t; g.scale.set(1, 0.0001, 1); community.add(g); anchors.push(g); if (label) hotspots.push({ label, pos: at, show: [t + .02, 1.0] }); return g; };
  const hotspots = [{ label: 'Your Wellness Home', sub: 'Plot 01 · where we began', pos: V(0, 11, 0), show: [.775, 1] }];
  const glassBand = new THREE.MeshStandardMaterial({ color: 0x24343d, metalness: .35, roughness: .08, emissive: 0xffb062, emissiveIntensity: 0, envMapIntensity: 1.2 });
  // Ecotel — stacked garden floors
  {
    const g = new THREE.Group(); g.position.set(-42, 0, -80);
    for (let f = 0; f < 7; f++) {
      const off = (f % 2 ? 1.6 : -1.6), y = f * 3.4;
      g.add(meshAt(baseBox(22, 3.0, 14), M.white, off, y, 0));
      g.add(meshAt(baseBox(21.4, 1.8, .2), glassBand, off, y + .7, 7.05, { cast: false }));
      g.add(meshAt(baseBox(22.4, .7, 1.1), M.hedge, off, y + 3.0, 7.3));
      g.add(meshAt(baseBox(1.1, .7, 14.2), M.hedge, off + 11.3, y + 3.0, 0));
    }
    g.add(meshAt(baseBox(24, .5, 16), M.timber, 0, 23.8, 0));
    anchor(g, .80, 'Ecotel', V(-42, 30, -80));
    hotspots[hotspots.length - 1].sub = 'Stay first · try the life before you buy';
  }
  // Preventive Care & Wellness Centre — a ring around a reflecting pond
  {
    const g = new THREE.Group(); g.position.set(8, 0, -92);
    const ring = new THREE.Shape(); ring.absarc(0, 0, 17, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, 10, 0, Math.PI * 2, true); ring.holes.push(hole);
    const rg = new THREE.ExtrudeGeometry(ring, { depth: 1, bevelEnabled: false, curveSegments: 48 }); rg.rotateX(-Math.PI / 2);
    const slabA = new THREE.Mesh(rg, M.white); slabA.castShadow = slabA.receiveShadow = true; g.add(slabA);
    const slabB = slabA.clone(); slabB.position.y = 4.6; g.add(slabB);
    const roofG = new THREE.Mesh(rg, M.hedge); roofG.position.y = 5.6; roofG.scale.y = .35; g.add(roofG);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(16.2, 16.2, 3.6, 48, 1, true).translate(0, 2.8, 0), glassBand); g.add(cyl);
    const cyl2 = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 10.8, 3.6, 40, 1, true).translate(0, 2.8, 0), glassBand); g.add(cyl2);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(9.8, 40), M.water); pond.rotation.x = -Math.PI / 2; pond.position.y = .3; g.add(pond);
    anchor(g, .805, 'Preventive Care & Wellness Centre', V(8, 10, -92));
    hotspots[hotspots.length - 1].sub = 'Doctor-guided plans, close to home';
  }
  // Community Fitness Centre — saw-tooth roof + courts
  {
    const g = new THREE.Group(); g.position.set(46, 0, -66);
    g.add(meshAt(baseBox(30, 6, 14), M.white, 0, 0, 0));
    g.add(meshAt(baseBox(29, 3.6, .2), glassBand, 0, 1.2, 7.05, { cast: false }));
    const st = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(5, 0), new THREE.Vector2(0, 2.4)]);
    const stg = new THREE.ExtrudeGeometry(st, { depth: 14, bevelEnabled: false }); stg.translate(0, 0, -7);
    for (let i = 0; i < 6; i++) g.add(meshAt(stg, M.white, -15 + i * 5, 6, 0));
    const courtTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#3f7d5a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4efe6'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w / 2, h - 10); c.moveTo(10, h / 2); c.lineTo(w - 10, h / 2); c.stroke(); });
    for (let i = 0; i < 3; i++) { const ct = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ map: courtTex, roughness: .9 })); ct.rotation.x = -Math.PI / 2; ct.position.set(-17 + i * 17, .05, -16); ct.receiveShadow = true; g.add(ct); }
    anchor(g, .81, 'Community Fitness Centre', V(46, 12, -66));
    hotspots[hotspots.length - 1].sub = 'Badminton · gym · aqua Zumba';
  }
  // LifeHub Research Institute — bamboo vault
  {
    const g = new THREE.Group(); g.position.set(-38, 0, -122);
    const bamboo = new THREE.MeshStandardMaterial({ color: 0xc9a165, roughness: .7 });
    const arch = new THREE.TorusGeometry(7.5, .32, 6, 28, Math.PI);
    const n = 12, im = new THREE.InstancedMesh(arch, bamboo, n * 2); im.castShadow = true;
    for (let i = 0; i < n; i++) {
      _m.compose(_v.set(-14 + i * 2.5, 0, 0), _q.setFromEuler(_e.set(0, Math.PI / 2, .18)), _s.set(1, 1, 1)); im.setMatrixAt(i * 2, _m);
      _m.compose(_v.set(-14 + i * 2.5, 0, 0), _q.setFromEuler(_e.set(0, Math.PI / 2, -.18)), _s.set(1, 1, 1)); im.setMatrixAt(i * 2 + 1, _m);
    }
    g.add(im);
    g.add(meshAt(baseBox(30, .4, 16), M.stone, 0, 0, 0));
    g.add(meshAt(baseBox(26, 3, 10), glassBand, 0, .4, 0, { cast: false }));
    anchor(g, .815, 'LifeHub Research Institute', V(-38, 11, -122));
    hotspots[hotspots.length - 1].sub = 'Science, explained in plain language';
  }
  // farm-to-fork plots + greenhouse
  {
    const g = new THREE.Group(); g.position.set(-100, 0, 46);
    const rowMat = new THREE.MeshStandardMaterial({ color: 0x5c8f3a, roughness: 1, flatShading: true });
    const soil = new THREE.MeshStandardMaterial({ color: 0x6e5038, roughness: 1 });
    for (let px = 0; px < 3; px++) for (let pz = 0; pz < 2; pz++) {
      const ox = -24 + px * 24, oz = -10 + pz * 22;
      g.add(spanBox(soil, ox - 10, ox + 10, 0, .08, oz - 8, oz + 8, { cast: false }));
      const rows = new THREE.InstancedMesh(baseBox(18, .45, .5), rowMat, 9);
      for (let r = 0; r < 9; r++) { _m.makeTranslation(ox, .08, oz - 7 + r * 1.75); rows.setMatrixAt(r, _m); }
      rows.castShadow = true; g.add(rows);
    }
    g.add(meshAt(baseBox(14, 4.5, 8), new THREE.MeshStandardMaterial({ color: 0xcfe8e6, transparent: true, opacity: .45, roughness: .1, metalness: .1, envMapIntensity: 1.2 }), 34, 0, 0));
    anchor(g, .79, 'Farm-to-fork gardens', V(-100, 5, 46));
    hotspots[hotspots.length - 1].sub = 'Seasonal crops planned with dietitians';
  }
  // solar canopies
  {
    const g = new THREE.Group(); g.position.set(98, 0, 52);
    const panel = new THREE.MeshStandardMaterial({ color: 0x1b2c55, metalness: .6, roughness: .25, envMapIntensity: 1.5 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = -24 + c * 16, z = -14 + r * 10;
      g.add(meshAt(baseBox(.3, 3, .3), M.mullion, x, 0, z));
      const pnl = meshAt(new THREE.BoxGeometry(14, .2, 6), panel, x, 3.4, z); pnl.rotation.x = -.25; g.add(pnl);
    }
    anchor(g, .795, 'Solar canopies', V(98, 6, 52));
    hotspots[hotspots.length - 1].sub = 'Renewable power, water harvesting';
  }
  hotspots.splice(1, 0, { label: 'Active & Family Wellness Homes', sub: 'A neighbourhood, fully managed', pos: V(66, 8, -6), show: [.8, 1] });

  // estate trees (instanced)
  const ETN = mobile ? 160 : 320;
  const etTrunk = new THREE.InstancedMesh(baseBox(.35, 2.4, .35), M.trunk, ETN);
  const etCrown = new THREE.InstancedMesh(crownGeo, M.foliage, ETN);
  etTrunk.castShadow = etCrown.castShadow = true; etTrunk.frustumCulled = etCrown.frustumCulled = false;
  const etInfo = [];
  { const col = new THREE.Color();
    for (let i = 0; i < ETN; i++) {
      let x, z, tries = 0;
      do { x = (hash(i * 3.1 + tries) - .5) * 320; z = -160 + hash(i * 5.7 + tries) * 260; tries++; }
      while (tries < 20 && (Math.abs(x) < 18 && Math.abs(z) < 16 || ((z % 30 + 30) % 30 > 13 && (z % 30 + 30) % 30 < 23) || (Math.abs(x + 42) < 16 && Math.abs(z + 80) < 12) || (Math.hypot(x - 8, z + 92) < 19)));
      etInfo.push({ x, z, s: .7 + hash(i + 2) * .7, t: .79 + hash(i + 11) * .08 });
      col.setHSL(.25 + hash(i) * .07, .28 + hash(i + 1) * .15, .17 + hash(i + 4) * .07); etCrown.setColorAt(i, col);
    } }
  community.add(etTrunk, etCrown);
  function placeTrees(p) {
    etInfo.forEach((t, i) => {
      const k = eBack(seg(p, t.t, t.t + .04)) * t.s;
      _m.compose(_v.set(t.x, 0, t.z), _q.identity(), _s.set(k + 1e-4, k + 1e-4, k + 1e-4)); etTrunk.setMatrixAt(i, _m);
      _m.compose(_v.set(t.x, 3.2 * k, t.z), _q.identity(), _s.set(2 * k + 1e-4, 2.2 * k + 1e-4, 2 * k + 1e-4)); etCrown.setMatrixAt(i, _m);
    });
    etTrunk.instanceMatrix.needsUpdate = etCrown.instanceMatrix.needsUpdate = true;
  }
  // street lamps (night)
  const lampPts = [];
  for (let gz = -5; gz <= 2; gz++) { if (gz === 0) continue; for (let x = -140; x <= 140; x += 20) lampPts.push(x, 1.6, gz * 30 + 15); }
  for (let z = -150; z <= 85; z += 18) lampPts.push(-14, 1.6, z, 14, 1.6, z);
  const lampGeo = new THREE.BufferGeometry(); lampGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lampPts), 3));
  const lampMat = new THREE.PointsMaterial({ map: radialTex('rgba(255,214,150,1)', 'rgba(255,170,80,0)'), size: 7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  community.add(new THREE.Points(lampGeo, lampMat));

  /* ---------------- camera rig ---------------- */
  const camKeys = [
    { p: 0.00, pos: V(38, 5.5, 44), tgt: V(0, 2, 0) },
    { p: 0.06, pos: V(30, 7, 34), tgt: V(0, 1.5, 0) },
    { p: 0.12, pos: V(4, 40, 36), tgt: V(0, 0, 0) },
    { p: 0.18, pos: V(-8, 40, 22), tgt: V(0, 0, 0) },
    { p: 0.24, pos: V(-22, 14, 26), tgt: V(0, 1.5, 0) },
    { p: 0.30, pos: V(-24, 9, 18), tgt: V(0, 3, 0) },
    { p: 0.36, pos: V(-8, 6.5, 26), tgt: V(0, 3.5, 0) },
    { p: 0.43, pos: V(16, 15, 24), tgt: V(-1, 5.5, 0) },
    { p: 0.50, pos: V(26, 10, 26), tgt: V(0, 3.5, 2) },
    { p: 0.57, pos: V(17, 4.5, 26), tgt: V(2, 2.4, 5) },
    { p: 0.64, pos: V(-2, 2.7, 18.5), tgt: V(-3.4, 1.3, 8.4) },
    { p: 0.70, pos: V(13, 9.5, 15), tgt: V(3.4, 4.4, 0.4) },
    { p: 0.755, pos: V(14, 18, 34), tgt: V(0, 3, 0) },
    { p: 0.82, pos: V(48, 70, 110), tgt: V(0, 0, -30) },
    { p: 0.88, pos: V(-10, 150, 170), tgt: V(0, 0, -36) },
    { p: 0.94, pos: V(-60, 46, 72), tgt: V(0, 4, -24) },
    { p: 1.00, pos: V(-24, 4.5, 33), tgt: V(0, 8.5, 0) },
  ];
  const posCurve = new THREE.CatmullRomCurve3(camKeys.map(k => k.pos), false, 'centripetal');
  const tgtCurve = new THREE.CatmullRomCurve3(camKeys.map(k => k.tgt), false, 'centripetal');
  const camU = p => { let i = 0; while (i < camKeys.length - 2 && p > camKeys[i + 1].p) i++; const a = camKeys[i], b = camKeys[i + 1]; return (i + clamp((p - a.p) / (b.p - a.p))) / (camKeys.length - 1); };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });

  /* ---------------- sizing ---------------- */
  let W = 1, H = 1;
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    camera.fov = camera.aspect < .8 ? 62 : camera.aspect < 1.2 ? 52 : 42;
    camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  /* ======================= per-frame update ======================= */
  const tmp = new THREE.Vector3(), sunDir = new THREE.Vector3(), projected = new THREE.Vector3();
  let lastVillaP = -1, lastTreeP = -1;

  function update(p, time, reduced) {
    /* time of day */
    const s = sky(p);
    skyUniforms.uZen.value.copy(s.zen); skyUniforms.uHor.value.copy(s.hor); skyUniforms.uSunCol.value.copy(s.sun); skyUniforms.uGlow.value = s.glow;
    const el = THREE.MathUtils.degToRad(s.elev), az = THREE.MathUtils.degToRad(s.az);
    sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    // keep shadows readable: light never drops below ~6°
    const lightEl = Math.max(el, THREE.MathUtils.degToRad(6));
    skyUniforms.uSunDir.value.copy(sunDir);
    sunSprite.position.copy(sunDir).multiplyScalar(1500); sunSprite.material.color.copy(s.sun); sunSprite.material.opacity = clamp((s.elev + 4) / 6) * .95;
    sun.color.copy(s.sun); sun.intensity = s.sunI;
    const focus = p > .76 && p < .97 ? tmp.set(0, 0, -30) : tmp.set(0, 0, 2);
    sun.position.set(Math.sin(az) * Math.cos(lightEl), Math.sin(lightEl), -Math.cos(az) * Math.cos(lightEl)).multiplyScalar(140).add(focus);
    sun.target.position.copy(focus);
    const wide = p > .76 && p < .97; const ext = wide ? 150 : 42;
    if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.far = wide ? 600 : 400; sc.updateProjectionMatrix(); }
    hemi.color.copy(s.hemS); hemi.groundColor.copy(s.hemG); hemi.intensity = s.hemI;
    scene.fog.color.copy(s.fog); scene.fog.near = s.fogN; scene.fog.far = s.fogF;
    renderer.toneMappingExposure = s.exp;
    starMat.opacity = s.star;
    const night = clamp(seg(p, .86, .97));
    const dusk = seg(p, .62, .76) * .35 + night * .65;

    /* environment map refresh (throttled) */
    if (Math.abs(p - envP) > .025 && time - envT > .25) {
      envP = p; envT = time; const rt = pmrem.fromScene(envScene, 0.02);
      if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture;
    }

    /* mist */
    const mistA = (1 - seg(p, .05, .11)) * .2 + night * .05;
    mists.forEach((m, i) => { m.material.opacity = mistA * (1 - i * .08); m.material.color.copy(s.fog).lerp(C('#ffffff'), .35); if (!reduced) m.rotation.z += .00025 * (i % 2 ? 1 : -1); });

    /* ground */
    groundU.uDirt.value = eInOut(seg(p, .1, .2));
    groundU.uLawn.value = eInOut(seg(p, .5, .585)) * 26 + eInOut(seg(p, .765, .86)) * 400;

    /* survey */
    const surveyFade = 1 - seg(p, .27, .34);
    survey.forEach(l => {
      const f = eOut3(seg(p, l.startP, l.endP));
      const n = Math.floor(f * l.total / l.per) * l.per;
      l.core.geometry.setDrawRange(0, n); l.glow.geometry.setDrawRange(0, n);
      l.core.material.opacity = surveyFade; l.glow.material.opacity = .28 * surveyFade * (1 + Math.sin(time * 3) * .15);
      l.core.visible = l.glow.visible = n > 0 && surveyFade > .001;
    });
    stakes.forEach(st => { const k = eBack(seg(p, st.userData.t, st.userData.t + .02)) * (1 - seg(p, .3, .34)); st.scale.setScalar(Math.max(k, 1e-4)); st.visible = k > .001; });

    /* house build */
    parts.forEach(pt => {
      const t = seg(p, pt.a, pt.b), o = pt.obj;
      if (pt.mode === 'grow') { o.scale.y = Math.max(eOut3(t), 1e-4); o.visible = t > 0; }
      else if (pt.mode === 'drop') { const e = eOut3(t); o.position.y = 3.8 + (1 - e) * pt.from; o.visible = t > 0; o.scale.y = 1; }
      else if (pt.mode === 'pop') { const e = eBack(t); o.scale.setScalar(Math.max(e, 1e-4)); o.visible = t > 0; }
      else if (pt.mode === 'fade') { o.visible = t > 0; }
    });
    M.glass.opacity = eOut3(seg(p, .375, .41)) * .62;
    M.glass.emissiveIntensity = dusk * 1.35;
    vGlass.emissiveIntensity = night * 1.4 + seg(p, .84, .9) * .25; glassBand.emissiveIntensity = night * .75 + seg(p, .84, .9) * .15;
    M.interior.opacity = dusk * .85;
    M.wallFinish.color.copy(M.concrete.color).lerp(M.white.color, eInOut(seg(p, .395, .43)));
    // slats
    for (let i = 0; i < 12; i++) {
      const t = eOut3(seg(p, .4 + i * .0025, .415 + i * .0025));
      _m.compose(_v.set(-1.1 + i * .21, 4.12, 3.02), _q.identity(), _s.set(1, Math.max(t, 1e-4), 1)); slats.setMatrixAt(i, _m);
    }
    slats.instanceMatrix.needsUpdate = true;
    // tiles cascade
    {
      const a = .44, span = .055;
      tileInfo.forEach((ti, k) => {
        const t = seg(p, a + ti.t * span * .75, a + ti.t * span * .75 + span * .25);
        if (t <= 0) { _m.makeScale(0, 0, 0); tiles.setMatrixAt(k, _m); return; }
        const e = eOut3(t);
        _m.compose(_v.set(ti.x, ti.y + (1 - e) * 4.5, ti.z), _q.setFromEuler(_e.set(ti.rx + (1 - e) * .8, 0, (1 - e) * (hash(k) - .5))), _s.set(1, 1, 1));
        tiles.setMatrixAt(k, _m);
      });
      tiles.instanceMatrix.needsUpdate = true;
    }
    /* crane */
    const craneIn = eOut3(seg(p, .19, .235)), craneOut = eInOut(seg(p, .49, .53));
    const cs = craneIn * (1 - craneOut);
    crane.scale.y = Math.max(cs, 1e-4); crane.visible = cs > .002;
    slew.rotation.y = lerp(-.9, 2.2, seg(p, .23, .5)) + Math.sin(time * .3) * .02;
    const hookDrop = 8 + Math.sin(p * 90) * 4;
    hookLine.scale.y = hookDrop; hook.position.y = -hookDrop - .25;

    /* landscape */
    landParts.forEach(pt => {
      const t = seg(p, pt.a, pt.b), o = pt.obj;
      if (pt.mode === 'grow') { o.scale.y = Math.max(eOut3(t), 1e-4); o.visible = t > 0; }
      else if (pt.mode === 'growS') { const e = eBack(t); o.scale.set(o.userData.base.x * Math.max(e, 1e-4), o.userData.base.y * Math.max(e, 1e-4), o.userData.base.z * Math.max(e, 1e-4)); o.visible = t > 0; }
      else if (pt.mode === 'pop') { o.scale.setScalar(Math.max(eBack(t), 1e-4)); o.visible = t > 0; }
      else if (pt.mode === 'stretchX') { o.scale.x = Math.max(eInOut(t), 1e-4); o.visible = t > 0; }
    });
    water.scale.y = Math.max(eInOut(seg(p, .53, .575)), 1e-4) * 1.04;
    caustic.offset.x = time * .02; caustic.offset.y = Math.sin(time * .3) * .05;
    M.water.emissiveIntensity = .45 + night * 1.4;
    plants.forEach(pl => {
      const t = seg(p, pl.userData.t, pl.userData.t + .04), e = eBack(t) * pl.userData.s;
      pl.scale.setScalar(Math.max(e, 1e-4)); pl.visible = t > 0;
      if (pl.userData.crown) pl.userData.crown.scale.setScalar(Math.max(eOut3(seg(p, pl.userData.t + .015, pl.userData.t + .05)), 1e-4));
      if (pl.userData.crown && !reduced) pl.userData.crown.rotation.z = Math.sin(time * .8 + pl.position.x) * .03;
    });
    M.lamp.emissiveIntensity = night * 4 + dusk * .5;

    /* life */
    lifeParts.forEach(o => { const t = seg(p, o.userData.t, o.userData.t + .02); o.scale.setScalar(Math.max(eBack(t) * o.userData.s, 1e-4)); o.visible = t > 0; });
    if (!reduced && figure.userData.body) figure.userData.body.position.y = Math.sin(time * 1.1) * .012;
    // birds — sweep across the sky in the life & community chapters
    {
      const vis = seg(p, .6, .64) * (1 - seg(p, .9, .94));
      for (let i = 0; i < NB; i++) {
        const lane = (time * .045 + i * .013) % 1, row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
        const x = lerp(-90, 90, lane) - row * 2.2, y = 26 + Math.sin(lane * 6 + i) * 1.5 + row * .4, z = -20 + side * row * 2.2 - 10;
        const flap = Math.sin(time * 9 + i) * .6 + .4;
        _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, Math.PI / 2, 0)), _s.set(vis * 1.4 + 1e-4, (flap) * vis * 1.4 + 1e-4, vis * 1.4 + 1e-4));
        birds.setMatrixAt(i, _m);
      }
      birds.instanceMatrix.needsUpdate = true; birds.visible = vis > 0;
    }
    // fireflies
    ffMat.opacity = night * .95;
    if (night > 0) { for (let i = 0; i < ffN; i++) { const a = hash(i) * 6.28 + time * (.2 + hash(i + 1) * .3); ffPos.set([Math.cos(a) * (6 + hash(i + 2) * 12) + Math.sin(time + i) * .6, .5 + hash(i + 3) * 2.2 + Math.sin(time * 1.7 + i) * .3, 4 + Math.sin(a) * (5 + hash(i + 4) * 8)], i * 3); } ffGeo.attributes.position.needsUpdate = true; }

    /* community */
    const comm = p > .755;
    community.visible = comm;
    if (comm || lastVillaP > .755) {
      if (Math.abs(p - lastVillaP) > 1e-4) { placeVillas(p); placeTrees(p); lastVillaP = p; }
    }
    roads.forEach(r => { const t = eInOut(seg(p, r.userData.t, r.userData.t + .02)); r.scale[r.userData.axis] = Math.max(t, 1e-4); });
    anchors.forEach(a => { const t = eOut3(seg(p, a.userData.t, a.userData.t + .04)); a.scale.y = Math.max(t, 1e-4); a.visible = t > 0; });
    lampMat.opacity = night;

    /* camera */
    const u = camU(p);
    posCurve.getPoint(clamp(u), camera.position);
    tgtCurve.getPoint(clamp(u), tmp);
    if (camera.aspect < 1) {   // portrait: pull back along the view ray
      const back = camera.position.clone().sub(tmp).multiplyScalar(camera.aspect < .7 ? .55 : .3);
      camera.position.add(back);
    }
    if (!reduced) {
      pointer.sx += (pointer.x - pointer.sx) * .04; pointer.sy += (pointer.y - pointer.sy) * .04;
      camera.position.x += Math.sin(time * .17) * .35 + pointer.sx * 1.6;
      camera.position.y += Math.sin(time * .23) * .2 - pointer.sy * .8;
    }
    camera.lookAt(tmp);

    /* lens shift: slide the subject away from whichever side the caption sits on */
    const sh = SHIFT(p).s;
    if (camera.aspect >= 1) camera.setViewOffset(W, H, -sh * W, 0, W, H);
    else camera.setViewOffset(W, H, 0, Math.abs(sh) > .02 ? H * .14 : 0, W, H);

    renderer.render(scene, camera);
  }

  function project(list) {
    return list.map(h => { projected.copy(h.pos).project(camera); return { ...h, x: (projected.x * .5 + .5) * W, y: (-projected.y * .5 + .5) * H, behind: projected.z > 1 }; });
  }
  function hour(p) { return HOUR(p).h; }

  return { update, resize, project, hotspots, hour, renderer };
}
