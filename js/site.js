/* LifeHub · Main site (Relive base) */
/* Photo safety net: a photo whose download fails (a dropped connection, a busy network) is fetched
   again, up to 3 times with a growing pause, instead of staying as a broken-image icon. */
(() => {
  const tries = new WeakMap();
  const retry = img => {
    const n = (tries.get(img) || 0) + 1;
    if (n > 3) return;
    tries.set(img, n);
    setTimeout(() => {
      const fix = u => { const [path, query = ''] = u.split('?'); const qs = query.split('&').filter(p => p && !/^r=/.test(p)); qs.push('r=' + n); return path + '?' + qs.join('&'); };
      if (img.srcset) img.srcset = img.srcset.split(',').map(c => { const [u, w] = c.trim().split(/\s+/); return fix(u) + (w ? ' ' + w : ''); }).join(', ');
      if (img.getAttribute('src')) img.src = fix(img.getAttribute('src'));
    }, 700 * n * n);
  };
  /* while it is being fetched again, hide the browser's broken-image icon and alt text */
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && !t.dataset.noRetry) { t.style.visibility = 'hidden'; retry(t); } }, true);
  document.addEventListener('load', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.style.visibility === 'hidden') t.style.visibility = ''; }, true);
  const sweep = () => document.querySelectorAll('img').forEach(i => { if (i.complete && !i.naturalWidth && i.getAttribute('src') && i.getAttribute('src') !== '#') retry(i); });
  addEventListener('load', sweep, { once: true });
  addEventListener('online', sweep);
})();
(() => {
  'use strict';
  const root = document.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lk = document.querySelector('.hero__lockup');
  const LATE = !!lk && +getComputedStyle(lk).opacity > 0.05; /* the CSS safety net has already shown the page */
  if (LATE) document.documentElement.classList.add('lh-static');
  document.documentElement.dataset.js = '1';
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
  /* web fonts load without holding up the first paint; the hero waits for them briefly */
  const wf = document.getElementById('webfonts');
  const fontsIn = new Promise(r => {
    const ok = () => requestAnimationFrame(() => (document.fonts ? document.fonts.ready.then(r) : r()));
    if (!wf) return ok();
    wf.addEventListener('load', ok, { once: true }); wf.addEventListener('error', r, { once: true });
    wf.media = 'all';
    if (wf.sheet) ok();
  });
  if (RM || LATE) { startEntry(); if (LATE) root.dataset.entry = 'done'; }
  else {
    const ready = Promise.race([
      Promise.all([
        heroImg.complete ? Promise.resolve() : new Promise(r => { heroImg.onload = r; heroImg.onerror = r; }),
        fontsIn
      ]),
      new Promise(r => setTimeout(r, 2500))
    ]);
    /* hold the welcome screen briefly so it never just flickers, then start everything together */
    ready.then(() => setTimeout(startEntry, Math.max(120, 750 - performance.now())));
  }

  /* ---------------- in-view reveals ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('is-in');
      if (el.hasAttribute('data-reveal')) setTimeout(() => el.classList.add('is-done'), 1500);
      if (el.hasAttribute('data-reveal-group') || el.hasAttribute('data-pop-group')) setTimeout(() => el.classList.add('is-settled'), 1900);
      io.unobserve(el);
      el.dispatchEvent(new CustomEvent('inview'));
    });
  }, { rootMargin: innerWidth < 700 ? '0px 0px 12% 0px' : '0px 0px -12% 0px' } /* phones: start just before the block scrolls in */);
  $$('[data-split], [data-reveal], [data-reveal-group], [data-pop], [data-pop-group], [data-legacy], [data-sdg], [data-plan], [data-org], .struck--view').forEach(el => {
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
  let lay = { story: 0, place: 1, light: [], nav: [], contact: Infinity, contactH: 0 };
  const contactImg = $('.contact__bg img');
  const measureSky = () => {
    const Y = window.scrollY, abs = el => el ? el.getBoundingClientRect().top + Y : Infinity;
    lay = {
      story: abs($('#story')), place: abs($('#sidhaloor')),
      light: lightSections.map(el => ({ top: abs(el), h: el.offsetHeight, off: parseFloat(el.dataset.lightOffset) || 0 })),
      nav: navTargets.map(abs), contact: abs($('#contact')), contactH: $('#contact').offsetHeight
    };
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
    const t = B === A ? 0 : Math.round(easeInOut(clamp((y - A.y) / (B.y - A.y))) * 48) / 48;
    const ca = mix(A.a, B.a, t), cb = mix(A.b, B.b, t);
    if (ca !== skyEl.__a || cb !== skyEl.__b) { skyEl.__a = ca; skyEl.__b = cb; skyEl.style.background = `linear-gradient(180deg, ${ca} 0%, ${cb} 100%)`; }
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

  /* ---------------- master scroll loop ---------------- */
  let lastY = -1;
  const BIG = matchMedia('(min-width: 62rem) and (pointer: fine)').matches;
  function frame() {
    const y = window.scrollY;
    if (y !== lastY) { lastY = y; onScroll(y); }
    requestAnimationFrame(frame);
  }
  function onScroll(y) {
    const H = vh();
    // nav
    const setD = (k, v) => { if (navWrap.dataset[k] !== v) navWrap.dataset[k] = v; };
    setD('scrolled', y > 4 ? 'true' : 'false');
    setD('condensed', y > 160 ? 'true' : 'false');
    const probe = 36;
    setD('light', lay.light.some(s => { const top = s.top - y; return top + s.off * H <= probe && top + s.h >= probe; }) ? 'true' : 'false');
    let cur = -1; lay.nav.forEach((t, i) => { if (t - y < H * .45) cur = i; });
    navLinks.forEach((a, i) => { const v = i === cur ? 'true' : 'false'; if (a.getAttribute('aria-current') !== v) a.setAttribute('aria-current', v); });

    // sky + sun glow
    paintSky(y);
    const rise = clamp((y - lay.story + H) / (lay.place - lay.story + H));
    skyEl.style.setProperty('--sun-rise', rise.toFixed(3));
    skyEl.style.setProperty('--sun-o', (Math.sin(rise * Math.PI) * .9).toFixed(3));

    if (RM) return;

    // hero push-out (blur, fade, settle)
    heroVisible = y < H * 1.1;
    if (heroVisible) {
      const u = clamp((y / H - .04) / (.45 - .04));
      const grid = $('.hero__grid');
      grid.style.opacity = String(1 - u);
      if (BIG) grid.style.filter = u ? `blur(${(26 * u).toFixed(2)}px)` : '';
      grid.style.transform = u ? `scale(${(1 - .04 * u).toFixed(4)})` : '';
      heroImg.parentElement.style.setProperty('--hy', (y * .28).toFixed(1) + 'px');
    }

    // contact background drift
    const ct = lay.contact - y;
    if (ct < H && ct + lay.contactH > 0) contactImg.style.setProperty('--cy', (ct * -.1).toFixed(1) + 'px');
  }

  const refresh = () => { measureSky(); sizeMotes(); lastY = -1; };
  addEventListener('resize', refresh);
  addEventListener('load', refresh);
  measureSky();
  if (window.ResizeObserver) { let rq = 0; new ResizeObserver(() => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { measureSky(); lastY = -1; }); }).observe(document.body); }
  requestAnimationFrame(frame);

  /* ---------------- craftsmen ---------------- */
  if (window.LifeHubCraftsmen) LifeHubCraftsmen.mount($('#team'), { imgBase: 'assets/team/', ext: '.webp' });

  /* ---------------- form (Netlify Forms, with an email fallback) ---------------- */
  const SHEET_URL = 'https://script.google.com/macros/s/AKfycbz9p0snQx_EU8bVQQm7OkkweAdNirsUgbGQDeIxyqQ1S9-gDaHlCX0RkaXeo_-JxFA/exec'; /* paste the Apps Script web-app address here */
  const form = $('.form');
  const err = $('.form__err', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.elements.name, email = form.elements.email, phone = form.elements.phone;
    const chips = $('.chips', form), miss = $('.form__miss', form);
    const digits = phone.value.replace(/\D/g, '');
    const checks = [
      [name, !!name.value.trim(), 'your name'],
      [email, /^\S+@\S+\.\S+$/.test(email.value.trim()), 'a valid email address'],
      [phone, digits.length >= 6 && digits.length <= 15, 'a valid mobile number'],
      [chips, !!form.elements.interest.value, 'what brings you here'],
      [form.elements.message, !!form.elements.message.value.trim(), 'a short message'],
    ];
    checks.forEach(([el, ok]) => el.setAttribute('aria-invalid', String(!ok)));
    const bad = checks.filter(c => !c[1]);
    if (bad.length) {
      miss.textContent = 'Please add ' + bad.map(c => c[2]).join(', ').replace(/, ([^,]*)$/, bad.length > 1 ? ' and $1' : ', $1') + '.';
      miss.hidden = false;
      const first = bad[0][0]; (first === chips ? $('input', chips) : first).focus();
      return;
    }
    miss.hidden = true;
    const data = new FormData(form);
    const done = () => {
      [...form.children].forEach(c => { if (!c.classList.contains('form__done')) c.style.display = 'none'; });
      $('.form__done', form).hidden = false;
    };
    const fallback = () => {
      err.hidden = false;
    };
    form.classList.add('is-sending'); err.hidden = true;
    data.set('company', data.get('lh_hp') || ''); data.delete('lh_hp'); /* spam trap, under a name browsers do not autofill */
    const body = new URLSearchParams(data).toString();
    /* Google Sheet (Apps Script web app) when its address is set; otherwise Netlify Forms */
    const undo = () => { [...form.children].forEach(c => { c.style.display = ''; }); $('.form__done', form).hidden = true; };
    let send;
    if (SHEET_URL) {
      /* show the thank-you at once; the sheet is written in the background (Google takes a few seconds to answer) */
      done();
      send = fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
        .catch(() => { undo(); fallback(); });
    } else {
      send = fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
        .then(r => { if (!r.ok) throw new Error(r.status); done(); }).catch(fallback);
    }
    send.finally(() => form.classList.remove('is-sending'));
  });
  form.addEventListener('input', e => { const t = e.target.type === 'radio' ? e.target.closest('.chips') : e.target; if (t.getAttribute('aria-invalid') === 'true') t.setAttribute('aria-invalid', 'false'); });
})();
