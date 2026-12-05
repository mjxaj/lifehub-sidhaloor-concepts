/* LifeHub · Site 01 "Relive" */
(() => {
  'use strict';
  const root = document.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; };
  const vh = () => window.innerHeight;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  window.__lenis = lenis;
  document.addEventListener('craftsmen:open', () => lenis && lenis.stop());
  document.addEventListener('craftsmen:close', () => lenis && lenis.start());
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    closeSheet();
    lenis ? lenis.scrollTo(t, { offset: id === '#top' ? 0 : -10, duration: 1.6 }) : t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  }));

  /* ---------------- split text ---------------- */
  function split(el) {
    let n = 0;
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const parts = ch.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = p;
            s.style.setProperty('--wd', `calc(var(--base, 0s) + ${(n++) * 0.055}s)`);
            frag.appendChild(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) {
          if (ch.classList.contains('line')) walk(ch);
          else if (ch.tagName === 'BR') return;
          else { ch.classList.add('w'); ch.style.setProperty('--wd', `calc(var(--base, 0s) + ${(n++) * 0.055}s)`); }
        }
      });
    };
    walk(el);
  }
  $$('[data-split]').forEach(split);

  /* ---------------- entry ("pop-up") ---------------- */
  const hero = $('.hero');
  const heroImg = $('.hero__img');
  const startEntry = () => {
    if (root.dataset.entry !== 'pending') return;
    root.dataset.entry = 'run';
    $$('[data-entry-delay]', hero).forEach(el => {
      const d = parseFloat(el.dataset.entryDelay) || 0;
      if (el.hasAttribute('data-split')) { el.style.setProperty('--base', d + 's'); requestAnimationFrame(() => el.classList.add('is-in')); }
      else setTimeout(() => el.classList.add('is-in'), d * 1000);
    });
    setTimeout(() => { root.dataset.entry = 'done'; }, 2600);
  };
  if (RM) { startEntry(); }
  else {
    const ready = Promise.race([
      Promise.all([
        heroImg.complete ? Promise.resolve() : new Promise(r => { heroImg.onload = r; heroImg.onerror = r; }),
        document.fonts ? document.fonts.ready : Promise.resolve()
      ]),
      new Promise(r => setTimeout(r, 1800))
    ]);
    ready.then(() => setTimeout(startEntry, 120));
  }

  /* ---------------- in-view reveals ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('is-in');
      if (el.hasAttribute('data-reveal')) setTimeout(() => el.classList.add('is-done'), 1500);
      io.unobserve(el);
      el.dispatchEvent(new CustomEvent('inview'));
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-split], [data-reveal], [data-reveal-group], [data-sdg], .struck--view').forEach(el => {
    if (el.closest('.hero')) return;
    if (RM) { el.classList.add('is-in', 'is-done'); return; }
    io.observe(el);
  });

  /* ---------------- count-ups ---------------- */
  const countUp = el => {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1700;
    const tick = t => { const p = clamp((t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(2, -10 * p))); if (p < 1) requestAnimationFrame(tick); else el.textContent = to; };
    RM ? (el.textContent = to) : requestAnimationFrame(tick);
  };
  const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ---------------- SDG ring (17 segments in the bird gradient) ---------------- */
  const sdg = $('[data-sdg]');
  if (sdg) {
    const g = $('.sdg__ring', sdg), stops = ['#0c9ce4', '#243c84', '#540c6c', '#b424cc', '#e45484', '#fc9c54', '#fcc860'];
    const colorAt = t => { const x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)); return mix(stops[i], stops[i + 1], x - i); };
    const R = 88, C = 100, N = 17, gap = 2.2;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * 360 + gap / 2 - 90, a1 = ((i + 1) / N) * 360 - gap / 2 - 90;
      const p = a => [C + R * Math.cos(a * Math.PI / 180), C + R * Math.sin(a * Math.PI / 180)];
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`);
      path.setAttribute('stroke', colorAt(i / (N - 1)));
      g.appendChild(path);
    }
    const light = () => $$('path', g).forEach((p, i) => setTimeout(() => p.classList.add('on'), RM ? 0 : 90 * i));
    RM ? light() : sdg.addEventListener('inview', light, { once: true });
  }

  /* ---------------- nav ---------------- */
  const navWrap = $('.nav-wrap');
  const burger = $('.nav__burger'), sheet = $('.nav__sheet');
  function closeSheet() { if (!sheet.hidden) { sheet.hidden = true; burger.setAttribute('aria-expanded', 'false'); } }
  burger.addEventListener('click', () => { const open = sheet.hidden; sheet.hidden = !open; burger.setAttribute('aria-expanded', String(open)); });
  const lightSections = $$('.section[data-theme="light"]');
  const navLinks = $$('.nav__link');
  const navTargets = navLinks.map(a => $(a.getAttribute('href')));

  /* ---------------- sky (the page is a sunrise) ---------------- */
  const skyEl = $('.sky');
  const skySections = $$('[data-sky]');
  let skyStops = [];
  const measureSky = () => {
    skyStops = [{ y: 0, a: '#070a14', b: '#14162e' }];
    skySections.forEach(s => {
      const [a, b] = s.dataset.sky.split(',');
      const top = s.getBoundingClientRect().top + window.scrollY;
      skyStops.push({ y: top + Math.min(s.offsetHeight, vh()) * .5 - vh() * .5, a, b });
    });
    skyStops.sort((p, q) => p.y - q.y);
  };
  const paintSky = y => {
    let i = 0; while (i < skyStops.length - 2 && y > skyStops[i + 1].y) i++;
    const A = skyStops[i], B = skyStops[i + 1] || A;
    const t = B === A ? 0 : easeInOut(clamp((y - A.y) / (B.y - A.y)));
    skyEl.style.setProperty('--sky-a', mix(A.a, B.a, t));
    skyEl.style.setProperty('--sky-b', mix(A.b, B.b, t));
    root.style.setProperty('--sky-a', mix(A.a, B.a, t));
    root.style.setProperty('--sky-b', mix(A.b, B.b, t));
  };

  /* ---------------- hero motes ---------------- */
  const cvs = $('.hero__motes'), ctx = cvs.getContext('2d');
  let motes = [], heroVisible = true;
  const sizeMotes = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cvs.width = cvs.offsetWidth * dpr; cvs.height = cvs.offsetHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, cvs.offsetWidth / 16));
    motes = Array.from({ length: n }, () => ({ x: Math.random() * cvs.offsetWidth, y: Math.random() * cvs.offsetHeight, r: .4 + Math.random() * 1.8,
      vy: -(.08 + Math.random() * .32), vx: (Math.random() - .5) * .12, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.6 }));
  };
  const drawMotes = t => {
    if (heroVisible && !RM) {
      const w = cvs.offsetWidth, h = cvs.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y += m.vy; m.x += m.vx + Math.sin(t / 2000 + m.ph) * .08;
        if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        const a = (.35 + .35 * Math.sin(t / 1000 * m.sp + m.ph)) * clamp(m.y / h * 1.4);
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283);
        ctx.fillStyle = `rgba(255,${200 + (m.r * 20 | 0)},150,${a.toFixed(3)})`; ctx.fill();
      }
    }
    requestAnimationFrame(drawMotes);
  };
  sizeMotes(); requestAnimationFrame(drawMotes);

  /* ---------------- story scrubs ---------------- */
  const manifesto = $('.story__manifesto');
  const strucks = $$('.story .struck');
  const verbs = $$('.verb');
  const hair = $('.story__hair');
  const LANES = [[.1, .24], [.18, .32], [.26, .4]];
  const lane = (p, a, b) => clamp((p - a) / (b - a));

  /* ---------------- plan, day, ledger ---------------- */
  const plan = $('[data-plan]'), plane = $('.plan__plane');
  const day = $('#day'), dayPin = $('.day__pin');
  const photos = $$('.day__photos img'), beats = $$('.beat');
  const hhEl = $('.day__hh'), mmEl = $('.day__mm'), apEl = $('.day__ampm');
  const orb = $('.day__orb'), arc = $('.day__arc'), arcFill = $('.day__arc-fill');
  arcFill.setAttribute('pathLength', '1'); arcFill.style.strokeDasharray = '1'; arcFill.style.strokeDashoffset = '1';
  const BEAT_T = [360, 480, 660, 780, 1050, 1140, 1185, 1320, 1350];         // minutes: 6:00 … 22:00 (+ tail)
  const SKY_T = [
    [360, '#1b2150', '#ee9a64'], [480, '#6e9fd0', '#f6d6a6'], [660, '#4f93d3', '#cfe6f5'], [780, '#3f87cf', '#bcdff2'],
    [1050, '#3b5aa6', '#f4ae76'], [1140, '#2a2b5a', '#e0775c'], [1185, '#141a3a', '#5b3a6b'], [1320, '#05070f', '#141a33'], [1350, '#04050b', '#0d1024']
  ];
  let curBeat = -1;
  const setBeat = i => {
    if (i === curBeat) return; curBeat = i;
    photos.forEach((p, k) => p.classList.toggle('is-on', k === i));
    beats.forEach((b, k) => b.classList.toggle('is-on', k === i));
  };
  const daySky = mins => {
    let i = 0; while (i < SKY_T.length - 2 && mins > SKY_T[i + 1][0]) i++;
    const A = SKY_T[i], B = SKY_T[i + 1], t = clamp((mins - A[0]) / (B[0] - A[0]));
    dayPin.style.setProperty('--day-a', mix(A[1], B[1], t));
    dayPin.style.setProperty('--day-b', mix(A[2], B[2], t));
  };
  const arcPoint = s => {
    const P0 = [20, 250], P1 = [500, -110], P2 = [980, 250];
    const x = (1 - s) ** 2 * P0[0] + 2 * (1 - s) * s * P1[0] + s * s * P2[0];
    const y = (1 - s) ** 2 * P0[1] + 2 * (1 - s) * s * P1[1] + s * s * P2[1];
    const r = arc.getBoundingClientRect(), pr = dayPin.getBoundingClientRect();
    return [r.left - pr.left + x / 1000 * r.width, r.top - pr.top + y / 260 * r.height];
  };
  const fmt = mins => {
    const h24 = Math.floor(mins / 60) % 24, m = Math.floor(mins % 60);
    const h = ((h24 + 11) % 12) + 1;
    return [String(h).padStart(2, '0'), String(Math.floor(m / 5) * 5).padStart(2, '0'), h24 < 12 ? 'am' : 'pm'];
  };

  const ledger = $('[data-ledger]');

  /* ---------------- master scroll loop ---------------- */
  let lastY = -1;
  function frame() {
    const y = window.scrollY;
    if (y !== lastY) { lastY = y; onScroll(y); }
    requestAnimationFrame(frame);
  }
  function onScroll(y) {
    const H = vh();
    // nav
    navWrap.dataset.scrolled = y > 4 ? 'true' : 'false';
    navWrap.dataset.condensed = y > 160 ? 'true' : 'false';
    const probe = 36;
    navWrap.dataset.light = lightSections.some(s => { const r = s.getBoundingClientRect(); const off = (parseFloat(s.dataset.lightOffset) || 0) * H; return r.top + off <= probe && r.bottom >= probe; }) ? 'true' : 'false';
    let cur = -1; navTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < H * .45) cur = i; });
    navLinks.forEach((a, i) => a.setAttribute('aria-current', i === cur ? 'true' : 'false'));

    // sky + sun glow
    paintSky(y);
    const storyTop = $('#story').offsetTop, placeTop = $('#sidhaloor').offsetTop;
    const rise = clamp((y - storyTop + H) / (placeTop - storyTop + H));
    skyEl.style.setProperty('--sun-rise', rise.toFixed(3));
    skyEl.style.setProperty('--sun-o', (Math.sin(rise * Math.PI) * .9).toFixed(3));

    if (RM) return;

    // hero push-out (blur, fade, settle)
    heroVisible = y < H * 1.1;
    if (heroVisible) {
      const u = clamp((y / H - .04) / (.45 - .04));
      const grid = $('.hero__grid');
      grid.style.opacity = String(1 - u);
      grid.style.filter = u ? `blur(${(26 * u).toFixed(2)}px)` : '';
      grid.style.transform = u ? `scale(${(1 - .04 * u).toFixed(4)})` : '';
      heroImg.style.setProperty('--hy', (y * .28).toFixed(1) + 'px');
    }

    // story manifesto scrubs
    if (manifesto) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((H - r.top) / (H + r.height));
      strucks.forEach((s, i) => { const [a, b] = LANES[Math.min(i, 2)]; const v = lane(p, a, b); s.style.setProperty('--strike', v.toFixed(3)); s.style.setProperty('--noun', v.toFixed(3)); });
      verbs.forEach((v, i) => { const m = Math.min(.24 + i * .045, .88); v.style.setProperty('--verb', lane(p, m, m + .12).toFixed(3)); });
      hair.style.setProperty('--hair', lane(p, 0, .14).toFixed(3));
    }

    // place background + plan plane
    const pb = $('.place__bg img'); const pr = $('#sidhaloor').getBoundingClientRect();
    if (pr.bottom > 0 && pr.top < H) pb.style.setProperty('--py', (pr.top * -.12).toFixed(1) + 'px');
    if (plan) {
      const r = plan.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - H));
      const pre = clamp((H - r.top) / H);                       // approach: rise into view
      const flat = easeOut(clamp(p / .6));
      plane.style.setProperty('--rx', lerp(54, 0, flat).toFixed(2) + 'deg');
      plane.style.setProperty('--rz', lerp(45, 0, flat).toFixed(2) + 'deg');
      plane.style.setProperty('--ps', lerp(.5 + .12 * pre, 1, flat).toFixed(3));
      plan.style.setProperty('--pins', clamp((p - .62) / .18).toFixed(3));
    }

    // day
    if (day) {
      const r = day.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - H));
      const n = BEAT_T.length - 1;
      const seg = Math.min(n - 1, Math.floor(p * n)), f = p * n - seg;
      const mins = lerp(BEAT_T[seg], BEAT_T[seg + 1], f);
      setBeat(seg);
      daySky(mins);
      const [hh, mm, ap] = fmt(mins);
      if (hhEl.textContent !== hh) hhEl.textContent = hh;
      if (mmEl.textContent !== mm) mmEl.textContent = mm;
      if (apEl.textContent !== ap) apEl.textContent = ap;
      const sunEnd = 1140;
      if (mins <= sunEnd) {
        const s = clamp((mins - 360) / (sunEnd - 360));
        const [ox, oy] = arcPoint(s); orb.style.transform = `translate(${ox}px, ${oy}px)`; orb.classList.remove('is-moon');
        arcFill.style.strokeDashoffset = String(1 - s);
      } else {
        const s = clamp((mins - sunEnd) / (1350 - sunEnd)) * .42;
        const [ox, oy] = arcPoint(s); orb.style.transform = `translate(${ox}px, ${oy}px)`; orb.classList.add('is-moon');
        arcFill.style.strokeDashoffset = '0';
      }
      dayPin.style.setProperty('--dp', p.toFixed(4));
    }

    // ledger
    if (ledger) {
      const r = ledger.getBoundingClientRect();
      const p = clamp((H * .9 - r.top) / (H * .55));
      const up = easeOut(clamp(p / .35)), inc = easeOut(clamp((p - .3) / .6)) * .92;
      ledger.style.setProperty('--l-up', up.toFixed(3));
      ledger.style.setProperty('--l-in', inc.toFixed(3));
      ledger.style.setProperty('--l-you', (up * (1 - inc)).toFixed(3));
      ledger.style.setProperty('--l-arrow', clamp((inc - .6) / .3).toFixed(3));
    }

    // contact background drift
    const cb = $('.contact__bg img'), cr = $('#contact').getBoundingClientRect();
    if (cr.top < H && cr.bottom > 0) cb.style.setProperty('--cy', (cr.top * -.1).toFixed(1) + 'px');
  }

  const refresh = () => { measureSky(); sizeMotes(); lastY = -1; };
  addEventListener('resize', refresh);
  addEventListener('load', refresh);
  measureSky();
  requestAnimationFrame(frame);

  /* ---------------- craftsmen ---------------- */
  if (window.LifeHubCraftsmen) LifeHubCraftsmen.mount($('#team'), { imgBase: 'assets/team/' });

  /* ---------------- form ---------------- */
  const form = $('.form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = form.name.value.trim() && /\S+@\S+\.\S+/.test(form.email.value);
    if (!ok) { (form.name.value.trim() ? form.email : form.name).focus(); return; }
    [...form.children].forEach(c => { if (!c.classList.contains('form__done')) c.style.display = 'none'; });
    $('.form__done', form).hidden = false;
  });
})();
