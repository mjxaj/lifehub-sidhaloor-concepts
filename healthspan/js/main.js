/* ==========================================================================
   LifeHub — Site 3 "Healthspan" · interactions
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const html = document.documentElement;

  gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: .95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  window.__lh = { get lenis() { return lenis; } };
  const scrollTo = (y, opts = {}) => {
    if (lenis) lenis.scrollTo(y, opts);
    else window.scrollTo({ top: typeof y === 'number' ? y : y.getBoundingClientRect().top + scrollY, behavior: opts.immediate || RM ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const t = id.length > 1 && $(id);
    if (!t) return;
    e.preventDefault();
    closeMenu();
    scrollTo(t, { offset: id === '#top' ? 0 : -10, duration: 1.6 });
  }));

  /* ---------------- aura (WebGL mesh-gradient) ---------------- */
  const aura = (() => {
    const cv = $('.aura');
    const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
    if (!gl) { cv.classList.add('is-fallback'); return { set() {} }; }
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;
      uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uScroll;
      float b(vec2 p,vec2 c,float r){vec2 d=p-c;return exp(-dot(d,d)/(r*r));}
      void main(){
        vec2 uv=gl_FragCoord.xy/uRes;float ar=uRes.x/uRes.y;vec2 p=vec2(uv.x*ar,uv.y);
        float t=uTime*.06;float s=uScroll;
        vec3 col=vec3(.969,.949,.910);
        vec2 c1=vec2(ar*(.12+.08*sin(t*1.3+s*3.)),.80+.08*cos(t*1.1+s));
        vec2 c2=vec2(ar*(.86+.07*cos(t*.9-s*2.)),.70+.10*sin(t*1.2));
        vec2 c3=vec2(ar*(.55+.18*sin(t*.7+s*1.5)),.10+.08*cos(t*.8));
        vec2 c4=vec2(ar*(.30+.12*cos(t*.6+2.)),.35+.10*sin(t*.9+s*2.));
        vec2 c5=vec2(ar*(.72+.10*sin(t*1.1+4.)),.30+.10*cos(t*.7-s));
        col=mix(col,vec3(.047,.612,.894),.20*b(p,c1,.42));
        col=mix(col,vec3(.894,.329,.518),.17*b(p,c2,.40));
        col=mix(col,vec3(.988,.784,.376),.30*b(p,c3,.50));
        col=mix(col,vec3(.706,.141,.800),.10*b(p,c4,.38));
        col=mix(col,vec3(.988,.612,.329),.18*b(p,c5,.36));
        col=mix(col,vec3(.616,.690,.592),.10*b(p,vec2(ar*.5,.55),.6));
        vec2 m=vec2(uMouse.x*ar,uMouse.y);
        col=mix(col,vec3(.93,.55,.70),.14*b(p,m,.22));
        col=mix(col,vec3(.55,.78,.95),.08*b(p,m+vec2(.12,-.08),.30));
        gl_FragColor=vec4(col,1.);
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.classList.add('is-fallback'); return { set() {} }; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const uRes = U('uRes'), uTime = U('uTime'), uMouse = U('uMouse'), uScroll = U('uScroll');
    const SCALE = .5;
    const size = () => { cv.width = Math.max(2, innerWidth * SCALE | 0); cv.height = Math.max(2, innerHeight * SCALE | 0); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uRes, cv.width, cv.height); };
    size(); addEventListener('resize', () => { size(); if (RM) draw(0); });
    let mx = .5, my = .5, tmx = .5, tmy = .5, sc = 0, tsc = 0, visible = true;
    addEventListener('pointermove', e => { tmx = e.clientX / innerWidth; tmy = 1 - e.clientY / innerHeight; }, { passive: true });
    const draw = t => {
      mx += (tmx - mx) * .04; my += (tmy - my) * .04; sc += (tsc - sc) * .05;
      gl.uniform1f(uTime, t / 1000); gl.uniform2f(uMouse, mx, my); gl.uniform1f(uScroll, sc);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = t => { if (visible) draw(t); requestAnimationFrame(loop); };
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
    if (RM) draw(12000); else requestAnimationFrame(loop);
    return { set(v) { tsc = v; } };
  })();
  addEventListener('scroll', () => aura.set(scrollY / Math.max(1, document.body.scrollHeight - innerHeight)), { passive: true });

  /* ---------------- custom cursor ---------------- */
  if (FINE && !RM) {
    html.classList.add('has-cursor');
    const c = $('.cursor'), dot = $('.cursor__dot', c), ring = $('.cursor__ring', c), label = $('.cursor__label', c);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; }, { passive: true });
    gsap.ticker.add(() => { rx += (x - rx) * .18; ry += (y - ry) * .18; ring.style.transform = label.style.transform = `translate(${rx}px,${ry}px)`; label.style.transform += ' translate(-50%,-50%)'; });
    const HOV = 'a,button,input[type=range],label,.wseg,.gap-row,[data-cursor]';
    document.addEventListener('pointerover', e => {
      const t = e.target.closest(HOV);
      c.classList.toggle('is-hover', !!t);
      label.textContent = t ? (t.closest('[data-cursor]') ? t.closest('[data-cursor]').dataset.cursor : '') : '';
    });
    addEventListener('pointerdown', () => c.classList.add('is-down'));
    addEventListener('pointerup', () => c.classList.remove('is-down'));
    document.addEventListener('pointerleave', () => c.style.opacity = 0);
    document.addEventListener('pointerenter', () => c.style.opacity = 1);
  }

  /* ---------------- nav ---------------- */
  const nav = $('.nav');
  const burger = $('.nav__burger'), menu = $('.menu');
  function closeMenu() { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); lenis && lenis.start(); }
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-hidden', String(!open));
    open ? lenis && lenis.stop() : lenis && lenis.start();
  });
  const navLinks = $$('.nav__links a');
  let heroP = 0;
  const navTick = () => {
    nav.dataset.scrolled = scrollY > 8 ? 'true' : 'false';
    const probe = 40;
    let dark = heroP > .62 && $('.hero').getBoundingClientRect().bottom > probe;
    ['.crafts', '.visit'].forEach(s => { const r = $(s).getBoundingClientRect(); if (r.top <= probe && r.bottom > probe) dark = true; });
    const d = $('.day').getBoundingClientRect(); if (d.top <= probe && d.bottom > probe && $('.day').classList.contains('is-night')) dark = true;
    if (menu.classList.contains('is-open')) dark = false;
    nav.dataset.tone = dark ? 'dark' : 'light';
    const mid = innerHeight * .4;
    navLinks.forEach(a => { const r = $(a.getAttribute('href')).getBoundingClientRect(); a.classList.toggle('is-on', r.top <= mid && r.bottom > mid); });
  };
  addEventListener('scroll', () => requestAnimationFrame(navTick), { passive: true });

  /* ---------------- hero: arch → full bleed ---------------- */
  const hero = $('.hero'), arch = $('.hero__arch'), himg = $('.hero__img'), over = $('.hero__over');
  const heroFades = $$('[data-hero-fade]'), title = $('.hero__title');
  let archReveal = 0, slot = null;
  const measureSlot = () => {
    const W = innerWidth, H = innerHeight;
    if (W > 820) {
      slot = { l: W * .615, t: H * .13, r: W * .055, b: H * .09 };
    } else {
      const tb = title.getBoundingClientRect();
      const foot = $('.hero__foot').getBoundingClientRect();
      // titles are transformed during intro; use layout box
      const top = title.offsetTop + title.offsetHeight + 18;
      const bottom = H - ($('.hero__foot').offsetTop) + 18;
      slot = { l: W * .06, t: Math.min(top, H * .5), r: W * .06, b: Math.max(bottom, H * .2) };
      void tb; void foot;
    }
  };
  const renderHero = () => {
    if (!slot) measureSlot();
    const W = innerWidth, H = innerHeight;
    const m = easeIO(clamp((heroP - .08) / .62));
    const w0 = W - slot.l - slot.r;
    const t = lerp(slot.t, 0, m), r = lerp(slot.r, 0, m), b = lerp(slot.b, 0, m), l = lerp(slot.l, 0, m);
    const h = H - t - b;
    // intro: arch grows up from its baseline
    const tt = lerp(H - b, t, ease(archReveal));
    const rad = lerp(w0 / 2, 0, m);
    const radV = Math.min(rad, h / 2);
    const bot = lerp(22, 0, m);
    arch.style.clipPath = `inset(${tt.toFixed(1)}px ${r.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round ${rad.toFixed(1)}px ${rad.toFixed(1)}px ${bot}px ${bot}px / ${radV.toFixed(1)}px ${radV.toFixed(1)}px ${bot}px ${bot}px)`;
    himg.style.transform = `scale(${lerp(1.22, 1, m) * lerp(1.08, 1, ease(archReveal))})`;
    arch.style.setProperty('--scrim', clamp((heroP - .55) / .25).toFixed(3));
    const o = clamp((heroP - .62) / .2);
    over.style.opacity = o; over.style.transform = `translateY(${(1 - o) * 30}px)`;
    const f = clamp(heroP / .32);
    if (introDone) {
      title.style.opacity = 1 - f;
      title.style.filter = f ? `blur(${(f * 18).toFixed(1)}px)` : '';
      title.style.transform = f ? `scale(${1 - f * .05}) translateY(${-f * 40}px)` : '';
      heroFades.forEach(el => el.style.opacity = 1 - clamp(heroP / .2));
    }
  };
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: s => { heroP = s.progress; renderHero(); navTick(); } });
  addEventListener('resize', () => { measureSlot(); renderHero(); });

  /* ---------------- intro: breathe in, breathe out ---------------- */
  let introDone = false;
  const breath = $('.breath');
  const heroWords = $$('.hero__w');
  gsap.set(heroWords, { opacity: 0, filter: 'blur(12px)', y: 14, scale: 1.03 });
  gsap.set(heroFades, { opacity: 0, y: 14 });
  const finishIntro = () => {
    introDone = true;
    html.classList.remove('is-loading');
    lenis && lenis.start();
    breath.style.display = 'none';
    ScrollTrigger.refresh();
  };
  const heroIn = tl => {
    const o = { v: 0 };
    tl.to(o, { v: 1, duration: 1.6, ease: 'expo.out', onUpdate: () => { archReveal = o.v; renderHero(); } }, 'hero')
      .to(heroWords, { opacity: 1, filter: 'blur(0px)', y: 0, scale: 1, duration: .9, ease: 'power3.out', stagger: .08 }, 'hero+=.1')
      .to('.hero__u', { scaleX: 1, duration: 1.2, ease: 'expo.out' }, 'hero+=.7')
      .to(heroFades, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .1 }, 'hero+=.5');
  };
  lenis && lenis.stop();
  measureSlot(); renderHero();
  if (RM) {
    breath.style.display = 'none';
    archReveal = 1; gsap.set(heroWords, { clearProps: 'all' }); gsap.set(heroFades, { opacity: 1, y: 0 }); gsap.set('.hero__u', { scaleX: 1 });
    renderHero(); finishIntro();
  } else {
    const orb = $('.breath__orb'), wIn = $('.breath__word--in'), wOut = $('.breath__word--out');
    const tl = gsap.timeline({ delay: .25, onComplete: finishIntro });
    tl.to(orb, { opacity: 1, scale: .6, duration: .7, ease: 'power2.out' })
      .to(wIn, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' }, '<.2')
      .to(orb, { scale: 1, duration: 1.5, ease: 'sine.inOut' }, '<')
      .to(wIn, { opacity: 0, duration: .4 }, '-=.35')
      .to(wOut, { opacity: 1, duration: .5 }, '<.15')
      .to(orb, { scale: .74, duration: 1.2, ease: 'sine.inOut' }, '<')
      .addLabel('exit', '-=.25')
      .to(wOut, { opacity: 0, duration: .35 }, 'exit')
      .to(orb, { scale: 5, opacity: 0, duration: 1.1, ease: 'power2.in' }, 'exit')
      .to('.breath__core', { opacity: 0, duration: .45, ease: 'power1.in' }, 'exit+=.15')
      .to(breath, { opacity: 0, duration: .7, ease: 'power1.inOut', onStart: () => html.classList.remove('is-loading') }, 'exit+=.55')
      .addLabel('hero', 'exit+=.75');
    heroIn(tl);
    $('.breath__skip').addEventListener('click', () => tl.seek('exit'));
  }

  /* ---------------- split headings + reveals ---------------- */
  const splitAll = () => {
    $$('.split').forEach(el => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'sl-inner', autoSplit: true,
        onSplit(self) {
          if (RM) return;
          return gsap.from(self.lines, { yPercent: 115, duration: 1.15, ease: 'expo.out', stagger: .09, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
        }
      });
    });
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { splitAll(); ScrollTrigger.refresh(); measureSlot(); renderHero(); });

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains('reveal')) : [];
    const idx = Math.max(0, sib.indexOf(el));
    el.style.transitionDelay = (idx * .08) + 's';
    el.classList.add('is-in');
    io.unobserve(el);
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  // count-ups
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.count, o = { v: 0 };
    gsap.to(o, { v: to, duration: RM ? 0 : 2, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v) });
    cio.unobserve(el);
  }), { rootMargin: '0px 0px -15% 0px' });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ---------------- manifesto: strikes & verbs ---------------- */
  ScrollTrigger.create({
    trigger: '.manifesto__nots', start: 'top 72%', once: true,
    onEnter: () => $$('.manifesto [data-strike]').forEach((s, i) => setTimeout(() => s.classList.add('is-struck'), RM ? 0 : 350 + i * 420))
  });
  ScrollTrigger.create({
    trigger: '.manifesto__verbs', start: 'top 80%', once: true,
    onEnter: () => $$('.verb').forEach((v, i) => setTimeout(() => v.classList.add('is-on'), RM ? 0 : 200 + i * 160))
  });

  /* ---------------- 24 hours ---------------- */
  const DAY = [
    { h: 6, t: '6:00 am', s: 'Coach', what: 'Your coach comes to you', d: 'A personal coach or yoga teacher visits your villa for a walk, stretching or strength work. Start with water and anything in your care plan.', img: 'yoga-mountain-sunrise', lbl: '6 am' },
    { h: 8, t: '8:00 am', s: 'Breakfast', what: 'Breakfast, delivered', d: 'From the community kitchen: pesarattu, sambar, curd and fresh fruit. Protein and fibre, cooked the way you like it.', img: 'breakfast-bowls' },
    { h: 9, t: '9:00 am – 12:30 pm', s: 'Work', what: 'Deep work, with a pause', d: 'Work from home, with an 11 o’clock stretch break and an unsweetened cucumber, lime and mint cooler.', img: 'glass-house-trees', lbl: '9 am' },
    { h: 13, t: '1:00 pm', s: 'Lunch', what: 'Lunch with neighbours', d: 'Seasonal vegetables, dal and millet roti, with fish, paneer or tofu. At home, or at the long table with friends.', img: 'fruit-salad', lbl: '1 pm' },
    { h: 13.5, t: '1:30 pm', s: 'Rest', what: 'Quiet time', d: 'A power nap, or half an hour with absolutely nothing on the agenda.', img: 'bench-mountain' },
    { h: 14, t: '2:00 – 5:00 pm', s: 'Work', what: 'The afternoon stretch', d: 'Back to it. A protein shake is on hand if it’s part of your nutrition plan.', img: 'glass-house-pool' },
    { h: 17.5, t: '5:30 pm', s: 'Play', what: 'Play something', d: 'Badminton, the gym, aqua Zumba or an easy walk, with your trainer at your side.', img: 'pool-palms', lbl: '5:30' },
    { h: 18.5, t: '6:30 pm', s: 'Unwind', what: 'Unwind', d: 'An optional foot massage, then dinner at seven. Early, light and unhurried.', img: 'resort-pool-sunset' },
    { h: 19.5, t: '7:30 pm', s: 'Breathe', what: 'Breathe out', d: 'Guided meditation, breathing practice or quiet reflection as the day settles.', img: 'yoga-silhouette', lbl: '7:30' },
    { h: 20.5, t: '8:30 pm', s: 'Talk', what: 'An evening talk', d: 'On selected evenings, a guest teacher or speaker on purpose and wellbeing.', img: 'hilltop-sunset' },
    { h: 22, t: '10:00 pm', s: 'Sleep', what: 'Lights out, on time', d: 'A regular bedtime: the quiet foundation everything else is built on.', img: 'water-lily', lbl: '10 pm' }
  ];
  const H0 = 5.5, H1 = 22.5, SPAN = H1 - H0;
  const SKY = [
    [5.5, '#9a8eae', '#f3c1a2'], [6.2, '#f4c6a7', '#fbe6d2'], [7.5, '#fbe3cb', '#fbf2e5'], [10, '#e9f0ec', '#fbf8f1'],
    [13, '#e3eeec', '#f8f5ec'], [15.5, '#f6e5c9', '#fbf1e1'], [17.5, '#f3c18e', '#f6b496'], [18.6, '#c9878e', '#f0a07c'],
    [19.4, '#51406f', '#b66f7a'], [20.5, '#262a4d', '#4b3b66'], [22.5, '#0c1128', '#1a1f3e']
  ];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixHex = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; };
  const skyAt = h => {
    for (let i = 0; i < SKY.length - 1; i++) {
      const [ha, ta, ba] = SKY[i], [hb, tb, bb] = SKY[i + 1];
      if (h <= hb) { const t = clamp((h - ha) / (hb - ha)); return [mixHex(ta, tb, t), mixHex(ba, bb, t)]; }
    }
    return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]];
  };

  const day = $('.day'), photos = $('.day__photos'), sun = $('.day__sun'), prog = $('.day__progress');
  const ticksG = $('.day__ticks'), list = $('.day__list');
  const card = $('.day__card'), cWhen = $('.day__when'), cWhat = $('.day__what'), cDesc = $('.day__desc');
  const clockT = $('.day__time'), clockA = $('.day__ampm');
  const ARC_LEN = prog.getTotalLength();
  prog.style.strokeDasharray = `${ARC_LEN} ${ARC_LEN}`;
  const arcPt = (t, r = 270) => ({ x: 300 - r * Math.cos(Math.PI * t), y: 300 - r * Math.sin(Math.PI * t) });
  photos.innerHTML = DAY.map((d, i) => `<img data-i="${i}" src="assets/img/${d.img}-sm.jpg" alt="" loading="${i < 2 ? 'eager' : 'lazy'}">`).join('');
  ticksG.innerHTML = DAY.map((d, i) => {
    const t = (d.h - H0) / SPAN, p = arcPt(t), q = arcPt(t, 300);
    return `<g data-i="${i}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"/>${d.lbl ? `<text x="${q.x.toFixed(1)}" y="${q.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${d.lbl}</text>` : ''}</g>`;
  }).join('');
  list.innerHTML = DAY.map((d, i) => `<li><button type="button" data-i="${i}"><b>${d.t.replace(/ – .*/, '').replace(':00', '')}</b><span>${d.s}</span></button></li>`).join('');
  const imgs = $$('img', photos), tickEls = $$('g', ticksG), listBtns = $$('button', list);
  sun.dataset.cursor = 'Drag';

  let curIdx = -1;
  const fmt = h => { const mins = Math.round((h % 1) * 60 / 5) * 5; let hh = Math.floor(h) + (mins === 60 ? 1 : 0); const mm = mins === 60 ? 0 : mins; const ap = hh >= 12 ? 'pm' : 'am'; hh = hh % 12 || 12; return [`${hh}:${String(mm).padStart(2, '0')}`, ap]; };
  function setHour(h) {
    h = clamp(h, H0, H1);
    const t = (h - H0) / SPAN;
    const p = arcPt(t);
    sun.style.left = (p.x / 6) + '%'; sun.style.top = (p.y / 3.2) + '%';
    sun.setAttribute('aria-valuenow', h.toFixed(2)); sun.setAttribute('aria-valuetext', fmt(h).join(' '));
    prog.style.strokeDashoffset = (ARC_LEN * (1 - t)).toFixed(1);
    const [tm, ap] = fmt(h); clockT.textContent = tm; clockA.textContent = ap;
    const [top, bot] = skyAt(h);
    day.style.setProperty('--sky-top', top); day.style.setProperty('--sky-bot', bot);
    const night = clamp((h - 18.9) / .9);
    day.style.setProperty('--night', night.toFixed(3));
    day.style.setProperty('--sun-x', (p.x / 6) + '%'); day.style.setProperty('--sun-y', (p.y / 3.2) + '%');
    day.classList.toggle('is-night', night > .5);
    let idx = 0; DAY.forEach((d, i) => { if (h >= d.h - .01) idx = i; });
    if (idx !== curIdx) {
      curIdx = idx;
      const d = DAY[idx];
      cWhen.textContent = d.t; cWhat.textContent = d.what; cDesc.textContent = d.d;
      card.classList.remove('is-swap'); void card.offsetWidth; card.classList.add('is-swap');
      imgs.forEach((im, i) => im.classList.toggle('is-on', i === idx));
      tickEls.forEach((g, i) => g.classList.toggle('is-on', i === idx));
      listBtns.forEach((b, i) => b.classList.toggle('is-on', i === idx));
    }
  }
  setHour(6);
  const dayST = ScrollTrigger.create({ trigger: day, start: 'top top', end: 'bottom bottom', onUpdate: s => { if (!dragging) setHour(H0 + .5 + (SPAN - .5) * s.progress); navTick(); } });
  const hourToY = h => dayST.start + clamp((h - H0 - .5) / (SPAN - .5)) * (dayST.end - dayST.start);
  let dragging = false;
  const dial = $('.day__dial');
  const fromPointer = e => {
    const r = dial.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * (300 / 320);
    let a = Math.atan2(cy - e.clientY, e.clientX - cx);
    if (a < 0) a = e.clientX < cx ? Math.PI : 0;
    return H0 + (1 - a / Math.PI) * SPAN;
  };
  sun.addEventListener('pointerdown', e => { dragging = true; sun.setPointerCapture(e.pointerId); e.preventDefault(); });
  sun.addEventListener('pointermove', e => {
    if (!dragging) return;
    const h = Math.max(H0 + .5, fromPointer(e));
    setHour(h);
    scrollTo(hourToY(h), { immediate: true });
  });
  const endDrag = () => { dragging = false; };
  sun.addEventListener('pointerup', endDrag); sun.addEventListener('pointercancel', endDrag);
  sun.addEventListener('keydown', e => {
    const cur = +sun.getAttribute('aria-valuenow');
    const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key];
    if (!d) return; e.preventDefault();
    const h = clamp(cur + d, H0 + .5, H1); setHour(h); scrollTo(hourToY(h), { immediate: true });
  });
  listBtns.forEach((b, i) => b.addEventListener('click', () => scrollTo(hourToY(DAY[i].h + .05), { duration: 1.4 })));

  /* ---------------- the gap ---------------- */
  const rows = $$('.gap-row'), toggle = $('.gap__toggle'), tBtns = $$('button', toggle);
  let manual = false;
  rows.forEach(r => r.dataset.cursor = 'Flip');
  const setMode = m => {
    toggle.dataset.mode = m;
    tBtns.forEach(b => b.classList.toggle('is-on', b.dataset.mode === m));
  };
  tBtns.forEach(b => b.addEventListener('click', () => {
    manual = true; setMode(b.dataset.mode);
    rows.forEach((r, i) => setTimeout(() => r.classList.toggle('is-lh', b.dataset.mode === 'lh'), i * 70));
  }));
  rows.forEach(r => r.addEventListener('click', () => { manual = true; r.classList.toggle('is-lh'); }));
  const gio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const r = e.target; gio.unobserve(r);
    setTimeout(() => { if (!manual) { r.classList.add('is-lh'); if (rows.every(x => x.classList.contains('is-lh'))) setMode('lh'); } }, RM ? 0 : 650);
  }), { rootMargin: '0px 0px -38% 0px' });
  rows.forEach(r => gio.observe(r));

  /* ---------------- the place ---------------- */
  const PLACE = [
    { k: 'Active &amp; Family Wellness Homes', h: 'Your own front door.', p: 'Private villas designed for independence: your rooms, your routine, your guests. Dining, housekeeping and your care team are a short call away, and never in the way.', inset: 'wellness-home', tag: 'Mood imagery' },
    { k: 'Preventive Care &amp; Wellness Centre', h: 'Where your plan begins.', p: 'Health reviews, screenings and the doctor-guided plan your whole team works from. When something changes, this is where it gets noticed early, and acted on.', tag: 'Mood imagery' },
    { k: 'Community Fitness Centre', h: 'Sport, a short walk away.', p: 'A gym, pool, courts and studios. Badminton at 5:30, aqua Zumba, strength sessions with your trainer, or an easy loop with the neighbours.', tag: 'Mood imagery' },
    { k: 'The Ecotel', h: 'Try the life first.', p: 'Five-star stays on site. Live the LifeHub rhythm (the food, the hospitality, the daily routine) before choosing a home. Guest stays and retreats also earn towards community upkeep.', tag: 'Artist’s impression' },
    { k: 'LifeHub Research Institute', h: 'A community that keeps learning.', p: 'A proposed global nonprofit at the heart of the community. Expert talks, workshops and plain-language briefs on what new science means, and what it doesn’t mean yet.', tag: 'Artist’s impression' }
  ];
  const anchors = $$('.anchor'), pImgs = $$('.place__frame img'), pText = $('.place__text'), pTag = $('.place__tag');
  let pCur = 0;
  const setPlace = i => {
    if (i === pCur) return;
    pImgs.forEach(im => im.classList.remove('was-on'));
    pImgs[pCur].classList.remove('is-on'); pImgs[pCur].classList.add('was-on');
    pImgs[i].classList.add('is-on');
    setTimeout(() => pImgs.forEach((im, j) => j !== i && im.classList.remove('was-on')), 1200);
    anchors.forEach((a, j) => { a.classList.toggle('is-on', j === i); a.setAttribute('aria-selected', String(j === i)); });
    const d = PLACE[i];
    pText.innerHTML = `<p class="place__k">${d.k}</p><h3 class="place__h">${d.h}</h3><p class="place__p">${d.p}</p>` +
      (d.inset ? `<figure class="place__inset"><img src="assets/project/${d.inset}.jpg" alt="A Wellness Home, artist's impression"><figcaption>Artist's impression</figcaption></figure>` : '');
    pText.classList.remove('is-swap'); void pText.offsetWidth; pText.classList.add('is-swap');
    pTag.textContent = d.tag;
    pCur = i;
  };
  anchors.forEach((a, i) => {
    a.addEventListener('click', () => setPlace(i));
    a.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return; e.preventDefault(); const n = (i + d + anchors.length) % anchors.length; anchors[n].focus(); setPlace(n);
    });
  });

  /* ---------------- ownership ---------------- */
  const range = $('.range__in'), rv = $('.range__v'), gN = $('.gauge__n'), gFg = $('.gauge__fg'), gauge = $('.gauge'), gSmall = $('.gauge__read small');
  const C = 2 * Math.PI * 92;
  gFg.style.strokeDasharray = `${C} ${C}`;
  const shown = { v: 70 };
  const setCover = c => {
    rv.textContent = c + '%';
    range.style.setProperty('--p', c + '%');
    gFg.style.strokeDashoffset = (C * (1 - c / 100)).toFixed(1);
    const res = 100 - c;
    gsap.to(shown, { v: res, duration: RM ? 0 : .6, ease: 'power3.out', onUpdate: () => { gN.textContent = c >= 97 ? '≈0' : Math.round(shown.v); } });
    gauge.classList.toggle('is-zero', c >= 97);
    $('.gauge__u').style.display = c >= 97 ? 'none' : '';
    gSmall.textContent = c >= 97 ? 'Near-zero maintenance: the operating target' : 'of upkeep still paid by residents';
  };
  range.addEventListener('input', () => setCover(+range.value));
  setCover(+range.value);
  // gentle demo sweep the first time the card enters
  ScrollTrigger.create({ trigger: '.own-card--calc', start: 'top 70%', once: true, onEnter: () => {
    if (RM) return;
    const o = { v: 0 };
    gsap.fromTo(o, { v: 0 }, { v: 65, duration: 2.2, ease: 'power2.inOut', onUpdate: () => { range.value = Math.round(o.v); setCover(+range.value); } });
  } });

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const away = new Set([4, 5, 6]);
  const mWrap = $('.months');
  mWrap.innerHTML = MONTHS.map((m, i) => `<button type="button" aria-pressed="${away.has(i)}" data-m="${i}">${m}</button>`).join('');
  const mSum = () => { $('.months__n').textContent = away.size; $('.months__h').textContent = 12 - away.size; };
  $$('button', mWrap).forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.m; away.has(i) ? away.delete(i) : away.add(i);
    b.setAttribute('aria-pressed', String(away.has(i))); mSum();
  }));
  mSum();

  /* ---------------- wellbeing wheel ---------------- */
  const WHEEL = [
    { s: ['Nutrition'], t: 'Nutrition & dietary supplements', d: 'Dietitian-planned menus from the community kitchen, with supplements only where your care plan calls for them.', c: '#0c9ce4' },
    { s: ['Organic'], t: 'Organic & natural products', d: 'Seasonal produce from community farms and trusted local growers, traceable from field to plate.', c: '#243c84' },
    { s: ['Fitness'], t: 'Fitness & wellness services', d: 'Coaches, yoga teachers and physiotherapists who come to you, plus the pool, courts and gym.', c: '#540c6c' },
    { s: ['Healthcare'], t: 'Healthcare services', d: 'Doctor-guided plans, weekly nurse check-ins and hospital-linked support when you’re recovering.', c: '#b424cc' },
    { s: ['Mind'], t: 'Mental wellness & stress management', d: 'Guided breathing, meditation and a daily rhythm that protects time to unwind and sleep well.', c: '#e45484' },
    { s: ['Personal', 'care'], t: 'Personal care & beauty', d: 'Massage and personal-care rituals woven into the week, as part of the hospitality rather than another errand.', c: '#fc9c54' },
    { s: ['Preventive'], t: 'Preventive health solutions', d: 'Know your risks early, act on them daily, and review them together with your doctor.', c: '#d9a23a' },
    { s: ['Sustain-', 'able'], t: 'Sustainable & eco-friendly products', d: 'Renewable energy, harvested water and composting, built into everyday life rather than bolted on.', c: '#5e7a63' }
  ];
  const wsvg = $('.wheel__svg'), wd = $('.wheel__detail');
  const R0 = 104, R1 = 204, GAP = 1.2;
  const pol = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];
  wsvg.innerHTML = WHEEL.map((w, i) => {
    const a0 = -90 - 22.5 + i * 45 + GAP, a1 = a0 + 45 - GAP * 2, am = (a0 + a1) / 2;
    const [x0, y0] = pol(R1, a0), [x1, y1] = pol(R1, a1), [x2, y2] = pol(R0, a1), [x3, y3] = pol(R0, a0);
    const [lx, ly] = pol((R0 + R1) / 2, am);
    const [nx, ny] = pol(9, am);
    const lines = w.s.map((s, k) => `<text x="${lx.toFixed(1)}" y="${(ly + 9 + k * 15 - (w.s.length - 1) * 6).toFixed(1)}">${s}</text>`).join('');
    return `<g class="wseg" tabindex="0" role="button" aria-label="${w.t}" data-i="${i}" style="--c:${w.c};--nx:${nx.toFixed(1)}px;--ny:${ny.toFixed(1)}px">
      <path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R1} ${R1} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} A${R0} ${R0} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z"/>
      <text class="wseg__i" x="${lx.toFixed(1)}" y="${(ly - 12 - (w.s.length - 1) * 6).toFixed(1)}">${String(i + 1).padStart(2, '0')}</text>${lines}</g>`;
  }).join('');
  const segs = $$('.wseg', wsvg);
  let wCur = -1, wUser = false;
  const setW = i => {
    if (i === wCur) return; wCur = i;
    segs.forEach((g, j) => { g.classList.toggle('is-on', j === i); g.querySelector('path').style.transform = j === i ? `translate(${g.style.getPropertyValue('--nx')},${g.style.getPropertyValue('--ny')})` : ''; });
    const w = WHEEL[i];
    wd.innerHTML = `<p class="wheel__dn">${String(i + 1).padStart(2, '0')} / 08</p><h3 class="wheel__dt">${w.t}</h3><p class="wheel__dd">${w.d}</p>`;
    wd.classList.remove('is-swap'); void wd.offsetWidth; wd.classList.add('is-swap');
  };
  segs.forEach((g, i) => {
    const go = () => { wUser = true; setW(i); };
    g.addEventListener('pointerenter', go); g.addEventListener('click', go); g.addEventListener('focus', go);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  setW(6);
  let wTimer = null;
  ScrollTrigger.create({ trigger: '.wheel', start: 'top 70%', end: 'bottom 30%',
    onToggle: s => { clearInterval(wTimer); if (s.isActive && !RM) wTimer = setInterval(() => { if (!wUser) setW((wCur + 1) % 8); }, 3200); } });
  if (!RM) gsap.fromTo(wsvg, { rotate: -16 }, { rotate: 10, ease: 'none', scrollTrigger: { trigger: '.wheel', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------------- earth ---------------- */
  ScrollTrigger.create({ trigger: '.cycle', start: 'top 75%', once: true, onEnter: () => $('.cycle').classList.add('is-in') });

  /* ---------------- craftsmen ---------------- */
  LifeHubCraftsmen.mount($('#team'), { imgBase: 'assets/team/' });
  document.addEventListener('craftsmen:open', () => lenis && lenis.stop());
  document.addEventListener('craftsmen:close', () => lenis && lenis.start());
  $$('.cm-p__hit').forEach(b => b.dataset.cursor = 'Open');

  /* ---------------- visit ---------------- */
  if (!RM) gsap.fromTo('.visit__bg img', { yPercent: -8 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'bottom top', scrub: true } });
  const form = $('.form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = form.name.value.trim() && /\S+@\S+\.\S+/.test(form.email.value);
    if (!ok) { (form.name.value.trim() ? form.email : form.name).focus(); gsap.fromTo(form, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); return; }
    form.classList.add('is-done');
  });

  // parallax on manifesto arches
  if (!RM) $$('.m-card').forEach((c, i) => gsap.fromTo(c, { y: 40 + i * 20 }, { y: -20 - i * 20, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } }));

  addEventListener('load', () => { ScrollTrigger.refresh(); measureSlot(); renderHero(); navTick(); });
  navTick();
})();
