/* LifeHub Sidhaloor · gallery, 24-hour sun-dial, maintenance maths, wellbeing wheel, "Read more" pop-ups, form helpers */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const vh = () => window.innerHeight;
  const lenis = () => window.__lenis;
  const goTo = (y, opts = {}) => {
    const l = lenis();
    if (l && typeof l.scrollTo === 'function') l.scrollTo(y, opts);
    else window.scrollTo({ top: y, behavior: opts.immediate ? 'auto' : 'smooth' });
  };
  const onView = (el, fn, margin = '0px 0px -12% 0px') => {
    if (!el) return;
    if (RM) { fn(); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(); io.disconnect(); } }), { rootMargin: margin });
    io.observe(el);
  };

  /* ---------------- hero: live background video (starts after the page has loaded) ---------------- */
  const NC = navigator.connection || {};
  const SLOW = !!NC.saveData || /(^|-)2g|^3g$/.test(NC.effectiveType || '') || (NC.downlink > 0 && NC.downlink < 1.6)
    || performance.now() > 3500; /* the page itself took long to arrive */
  document.documentElement.classList.toggle('is-slow', SLOW);
  /* slow links: photos still to load come in their lighter version, so each screen fills quickly */
  if (SLOW) document.querySelectorAll('img[srcset][loading="lazy"]').forEach(im => { if (!im.complete) im.sizes = '(max-width: 40rem) 150px, 300px'; });
  const hv = $('.hero__video');
  if (hv && !RM && !SLOW) { /* slow links keep the still photo: the video would starve the page */
    const V = 'assets/video/';
    const nc = navigator.connection || {};
    const slow = /2g|3g/.test(nc.effectiveType || '') || (nc.downlink && nc.downlink < 3); /* slow links get the light file so photos are not starved */
    const pick = () => (Math.min(screen.width, innerWidth) >= 700 && !slow ? 'hero-720.mp4' : 'hero-480.mp4'); /* phones get the light file */
    const start = () => {
      hv.src = V + pick(); hv.preload = 'auto';
      hv.addEventListener('playing', () => hv.classList.add('is-on'), { once: true });
      const p = hv.play(); if (p && p.catch) p.catch(() => {});
    };
    if (document.readyState === 'complete') setTimeout(start, 300); else addEventListener('load', () => setTimeout(start, 300), { once: true });
    new IntersectionObserver(es => es.forEach(e => { if (!hv.src) return; e.isIntersecting ? hv.play().catch(() => {}) : hv.pause(); })).observe($('.hero'));
  }

  /* ---------------- buttons that preselect the enquiry type ---------------- */
  $$('[data-intent]').forEach(a => a.addEventListener('click', () => {
    const r = $(`.form input[data-intent-key="${a.dataset.intent}"]`);
    if (r) r.checked = true;
  }));

  /* ---------------- country code: preselect from the visitor's time zone ---------------- */
  const cc = $('select[name="country_code"]');
  if (cc) {
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* keep default */ }
    const map = { 'Asia/Kolkata': '+91', 'Asia/Calcutta': '+91', 'Asia/Dubai': '+971', 'Europe/London': '+44', 'Asia/Singapore': '+65', 'Asia/Riyadh': '+966',
      'Asia/Qatar': '+974', 'Asia/Muscat': '+968', 'Asia/Kuwait': '+965', 'Asia/Bahrain': '+973', 'Europe/Berlin': '+49', 'Europe/Paris': '+33', 'Europe/Zurich': '+41',
      'Europe/Amsterdam': '+31', 'Europe/Dublin': '+353', 'Europe/Rome': '+39', 'Europe/Madrid': '+34', 'Asia/Tokyo': '+81', 'Asia/Shanghai': '+86', 'Asia/Hong_Kong': '+852',
      'Asia/Kuala_Lumpur': '+60', 'Asia/Bangkok': '+66', 'Asia/Colombo': '+94', 'Asia/Kathmandu': '+977', 'Asia/Katmandu': '+977', 'Asia/Dhaka': '+880',
      'Africa/Johannesburg': '+27', 'Africa/Nairobi': '+254', 'Pacific/Auckland': '+64', 'America/Sao_Paulo': '+55', 'America/Mexico_City': '+52' };
    let v = map[tz];
    if (!v && /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|Indiana|Kentucky|Boise|Adak)/.test(tz)) v = '+1';
    if (!v && /^Pacific\/Honolulu$/.test(tz)) v = '+1';
    if (!v && /^Australia\//.test(tz)) v = '+61';
    if (v && cc.querySelector(`option[value="${v}"]`)) cc.value = v;
  }

  /* ---------------- decimal-aware count-ups ---------------- */
  $$('[data-num]').forEach(el => onView(el, () => {
    const to = parseFloat(el.dataset.num), dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = 1700;
    const show = v => { el.textContent = v.toFixed(dec); };
    if (RM) return show(to);
    const tick = t => { const p = clamp((t - t0) / dur); show(to * (1 - Math.pow(2, -10 * p))); if (p < 1) requestAnimationFrame(tick); else show(to); };
    requestAnimationFrame(tick);
  }, '0px 0px -15% 0px'));

  /* ---------------- "Read more" pop-ups ---------------- */
  const pop = $('.pop');
  /* ---------------- news pop-up: opens every time the page loads, closes with the X, the button, Esc or a click outside ---------------- */
  const news = document.querySelector('.news');
  if (news && typeof news.showModal === 'function') {
    const shut = () => {
      if (!news.open || news.classList.contains('is-closing')) return;
      news.classList.add('is-closing');
      setTimeout(() => { news.classList.remove('is-closing'); news.close(); }, RM ? 0 : 360);
    };
    news.addEventListener('cancel', e => { e.preventDefault(); shut(); }); /* Esc closes with the same soft exit */
    news.querySelectorAll('.news__x, .news__close').forEach(b => b.addEventListener('click', shut));
    news.addEventListener('click', e => { if (e.target === news) shut(); });
    /* open soon after the hero's opening animation has started; the pop-up itself eases in slowly (CSS) */
    const root = document.documentElement;
    let shown = false;
    /* photos are fetched now; the pop-up opens once the first one is ready, so it never appears empty */
    const pics = [...news.querySelectorAll('img[data-src]')];
    const firstPic = new Promise(r => {
      pics.forEach((im, k) => {
        if (k === 0) { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }
        if (im.dataset.srcset) im.srcset = im.dataset.srcset;
        im.src = im.dataset.src;
      });
      if (!pics.length || (pics[0].complete && pics[0].naturalWidth)) r();
    });
    const show = () => {
      if (shown) return; shown = true;
      const t0 = performance.now();
      firstPic.then(() => setTimeout(() => { if (!document.querySelector('dialog[open]')) news.showModal(); },
        Math.max(0, 2000 - (performance.now() - t0)))); /* after the opening words and logo have settled */
    };
    const started = () => root.dataset.entry === 'run' || root.dataset.entry === 'done';
    if (started()) show();
    else {
      const mo = new MutationObserver(() => { if (started()) { mo.disconnect(); show(); } });
      mo.observe(root, { attributes: true, attributeFilter: ['data-entry'] });
      setTimeout(show, 4000);
    }
  }

  if (pop && typeof pop.showModal === 'function') {
    const pk = $('.pop__k', pop), pt = $('.pop__t', pop), pb = $('.pop__body', pop), ps = $('.pop__scroll', pop);
    let opener = null;
    const open = key => {
      const tpl = document.getElementById('more-' + key);
      if (!tpl) return;
      pk.textContent = tpl.dataset.k || '';
      pt.textContent = tpl.dataset.t || '';
      pb.replaceChildren(tpl.content.cloneNode(true));
      ps.scrollTop = 0;
      opener = document.activeElement;
      pop.classList.remove('is-closing');
      pop.showModal();
      $('.pop__x', pop).focus({ preventScroll: true });
      lenis() && lenis().stop();
    };
    const close = () => {
      if (!pop.open || pop.classList.contains('is-closing')) return;
      if (RM) { pop.close(); return; }
      pop.classList.add('is-closing');
      setTimeout(() => { pop.classList.remove('is-closing'); pop.close(); }, 260);
    };
    pop.addEventListener('close', () => { lenis() && lenis().start(); if (opener && opener.focus) opener.focus({ preventScroll: true }); });
    pop.addEventListener('cancel', e => { e.preventDefault(); close(); });
    pop.addEventListener('click', e => { if (e.target === pop) close(); });
    $('.pop__x', pop).addEventListener('click', close);
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-more]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      open(b.dataset.more);
    });
    // a whole advancement card opens its story
    $$('.adv__card').forEach(card => {
      const key = $('[data-more]', card).dataset.more;
      card.addEventListener('click', () => open(key));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(key); } });
    });
  }

  /* ---------------- photo mosaic: pop in (hover only, no click-to-open) ---------------- */
  const grid = $('[data-gallery]');
  if (grid) {
    const tiles = $$('.tile', grid);
    const order = () => {
      const rects = tiles.map(t => t.getBoundingClientRect());
      tiles.map((t, i) => [t, rects[i]]).sort((a, b) => (a[1].top - b[1].top) || (a[1].left - b[1].left))
        .forEach(([t], k) => t.style.setProperty('--td', (k * 0.08).toFixed(3) + 's'));
    };
    order();
    onView(grid, () => grid.classList.add('is-in'), '0px 0px -18% 0px');

  }

  /* ---------------- 24-hour sun-dial (the brochure's daily routine) ---------------- */
  const DAY = [
    { h: 6, t: '6:00 am', s: 'Coach', what: 'A personal coach or yoga teacher visits your villa', d: 'A personal coach or yoga teacher visits your villa for a walk, stretching or strength work. Start with water and any supplements in your care plan.', img: 'yoga', lbl: '6 am' },
    { h: 8, t: '8:00 am', s: 'Breakfast', what: 'Breakfast arrives from the community kitchen', d: 'Breakfast arrives from the community kitchen: pesarattu, sambar, curd and fresh fruit for protein and fibre.', img: 'produce' },
    { h: 9, t: '9:00 am – 12:30 pm', s: 'Work', what: 'Work time', d: 'Work time, with an 11:00 am stretch break and an unsweetened cucumber, lime and mint cooler.', img: 'desk', lbl: '9 am' },
    { h: 13, t: '1:00 pm', s: 'Lunch', what: 'Lunch at home or with neighbours', d: 'Lunch at home or with neighbours: seasonal vegetables, dal, millet roti and a choice of fish, paneer or tofu.', img: 'chef', lbl: '1 pm' },
    { h: 13.5, t: '1:30 – 2:00 pm', s: 'Nap', what: 'Power nap or quiet time', d: 'Power nap or quiet time.', img: 'swing' },
    { h: 14, t: '2:00 – 5:00 pm', s: 'Work', what: 'Afternoon work', d: 'Afternoon work. A protein shake or creatine is available if included in your nutrition plan.', img: 'planter' },
    { h: 17.5, t: '5:30 pm', s: 'Trainer', what: 'Join your trainer', d: 'Join your trainer for badminton, a gym workout, aqua Zumba or a relaxed walk.', img: 'coach', lbl: '5:30' },
    { h: 18.5, t: '6:30 – 7:30 pm', s: 'Unwind', what: 'Unwind with an optional foot massage', d: 'Unwind with an optional foot massage, followed by dinner at 7:00 pm.', img: 'forest' },
    { h: 19.5, t: '7:30 – 8:30 pm', s: 'Meditation', what: 'Guided meditation', d: 'Guided meditation, breathing practice or quiet reflection.', img: 'chakra', lbl: '7:30' },
    { h: 20.5, t: '8:30 – 9:00 pm', s: 'Talk', what: 'A talk on purpose and wellbeing', d: 'On selected evenings, join a guest spiritual teacher or speaker for a talk on purpose and wellbeing.', img: 'hall' },
    { h: 22, t: '10:00 pm', s: 'Bedtime', what: 'Settle in for a regular bedtime', d: 'Settle in for a regular bedtime.', img: 'home', lbl: '10 pm' }
  ];
  const H0 = 5.5, H1 = 22.5, SPAN = H1 - H0;
  const SKY = [
    [5.5, '#9a8eae', '#f3c1a2'], [6.2, '#f4c6a7', '#fbe6d2'], [7.5, '#fbe3cb', '#fbf2e5'], [10, '#e9f0ec', '#fbf8f1'],
    [13, '#e3eeec', '#f8f5ec'], [15.5, '#f6e5c9', '#fbf1e1'], [17.5, '#f3c18e', '#f6b496'], [18.6, '#c9878e', '#f0a07c'],
    [19.4, '#51406f', '#b66f7a'], [20.5, '#262a4d', '#4b3b66'], [22.5, '#04050b', '#0d1024']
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
  const day = $('.dial');
  if (day) {
    const photos = $('.dial__photos'), sun = $('.dial__sun'), prog = $('.dial__progress');
    const ticksG = $('.dial__ticks'), list = $('.dial__list');
    const card = $('.dial__card'), cWhen = $('.dial__when'), cWhat = $('.dial__what'), cDesc = $('.dial__desc');
    const clockT = $('.dial__time'), clockA = $('.dial__ampm');
    const ARC_LEN = prog.getTotalLength();
    prog.style.strokeDasharray = `${ARC_LEN} ${ARC_LEN}`;
    const arcPt = (t, r = 270) => ({ x: 300 - r * Math.cos(Math.PI * t), y: 300 - r * Math.sin(Math.PI * t) });
    const DW = {"yoga":[480,800,1200,1800],"produce":[480,800,1200,1600],"desk":[480,800,1200,1800,2400],"chef":[480,800,1200,1600],"swing":[480,800,1200,1600],"planter":[480,800,1400],"coach":[480,800,1200,1800,2400],"forest":[480,800,1200,1800,2400],"chakra":[480,800,1200,1800,2400],"hall":[480,800,1200,2000],"home":[480,800,1200,1800,2400]};
    const dset = n => (DW[n] || []).map((w, k, a) => `assets/img/${n}${k < a.length - 1 ? '-' + w : ''}.webp?v=1216b ${w}w`).join(', ');
    photos.innerHTML = DAY.map((d, i) => `<img data-i="${i}" src="assets/img/${d.img}.webp?v=1216b" srcset="${dset(d.img)}" sizes="(max-width: 40rem) 100vw, 75vw" alt="" decoding="async" loading="lazy">`).join('');
    ticksG.innerHTML = DAY.map((d, i) => {
      const t = (d.h - H0) / SPAN, p = arcPt(t), q = arcPt(t, 296);
      return `<g data-i="${i}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"/>${d.lbl ? `<text x="${q.x.toFixed(1)}" y="${q.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${d.lbl}</text>` : ''}</g>`;
    }).join('');
    list.innerHTML = DAY.map((d, i) => `<li><button type="button" data-i="${i}"><b>${d.t.replace(/ – .*/, '').replace(':00', '')}</b><span>${d.s}</span></button></li>`).join('');
    const imgs = $$('img', photos), tickEls = $$('g', ticksG), listBtns = $$('button', list);

    let curIdx = -1;
    const fmt = h => { const mins = Math.round((h % 1) * 60 / 5) * 5; let hh = Math.floor(h) + (mins === 60 ? 1 : 0); const mm = mins === 60 ? 0 : mins; const ap = hh >= 12 ? 'pm' : 'am'; hh = hh % 12 || 12; return [`${hh}:${String(mm).padStart(2, '0')}`, ap]; };
    const setHour = h => {
      h = clamp(h, H0, H1);
      const t = (h - H0) / SPAN, p = arcPt(t);
      sun.style.left = (p.x / 6) + '%'; sun.style.top = (p.y / 3.2) + '%';
      sun.setAttribute('aria-valuenow', h.toFixed(2)); sun.setAttribute('aria-valuetext', fmt(h).join(' '));
      prog.style.strokeDashoffset = (ARC_LEN * (1 - t)).toFixed(1);
      const [tm, ap] = fmt(h); clockT.textContent = tm; clockA.textContent = ap;
      const [top, bot] = skyAt(Math.round(h * 12) / 12); /* colours move in 5-minute steps: far fewer full repaints */
      day.style.setProperty('--sky-top', top); day.style.setProperty('--sky-bot', bot);
      const night = clamp((h - 18.9) / .9);
      day.style.setProperty('--night', night.toFixed(3));
      const sx = (Math.round(p.x / 3) / 2) + '%', sy = (Math.round(p.y / 1.6) / 2) + '%';
      if (day.__sx !== sx || day.__sy !== sy) { day.__sx = sx; day.__sy = sy; day.style.setProperty('--sun-x', sx); day.style.setProperty('--sun-y', sy); }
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
        if (list.scrollWidth > list.clientWidth + 4) {
          const b = listBtns[idx].parentElement;
          list.scrollTo({ left: Math.max(0, b.offsetLeft - list.clientWidth / 2 + b.offsetWidth / 2), behavior: RM ? 'auto' : 'smooth' });
        }
      }
    };
    setHour(6);

    /* the dial's scroll range is measured on resize / size changes only, never inside the scroll loop */
    let rng = [0, 1];
    const measure = () => { const top = day.getBoundingClientRect().top + window.scrollY; rng = [top, top + day.offsetHeight - vh()]; };
    const range = () => rng;
    measure(); addEventListener('resize', measure); addEventListener('load', measure);
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(measure)).observe(document.body);
    let dragging = false, lastY = -1;
    const tick = () => {
      const y = window.scrollY;
      if (y !== lastY && !dragging) {
        lastY = y;
        const [a, b] = range();
        if (y > a - vh() && y < b + vh()) setHour(H0 + .5 + (SPAN - .5) * clamp((y - a) / (b - a)));
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const hourToY = h => { const [a, b] = range(); return a + clamp((h - H0 - .5) / (SPAN - .5)) * (b - a); };

    const stage = $('.dial__stage');
    const fromPointer = e => {
      const r = stage.getBoundingClientRect();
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
      goTo(hourToY(h), { immediate: true });
      lastY = -1;
    });
    const endDrag = () => { dragging = false; lastY = window.scrollY; };
    sun.addEventListener('pointerup', endDrag); sun.addEventListener('pointercancel', endDrag);
    sun.addEventListener('keydown', e => {
      const cur = +sun.getAttribute('aria-valuenow');
      const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key];
      if (!d) return; e.preventDefault();
      const h = clamp(cur + d, H0 + .5, H1); setHour(h); goTo(hourToY(h), { immediate: true });
    });
    listBtns.forEach((b, i) => b.addEventListener('click', () => goTo(hourToY(DAY[i].h + .05), { duration: 1.4 })));
  }

  /* ---------------- maintenance, designed to disappear: gauge + ledger + slider ---------------- */
  const maths = $('[data-maths]');
  if (maths) {
    const rangeIn = $('.range__in', maths), track = $('.range__track', maths), rv = $('.range__v', maths), bubble = $('.range__bubble', maths);
    const gN = $('.gauge__n', maths), gFg = $('.gauge__fg', maths), gauge = $('.gauge', maths), gSmall = $('.gauge__read small', maths);
    const fIn = $('.ledger__fill--income', maths), fYou = $('.ledger__fill--you', maths);
    const vIn = $('.ledger__v--in', maths), vYou = $('.ledger__v--you', maths), pct = $('.maths__pct', maths);
    const C = 2 * Math.PI * 94;
    gFg.style.strokeDasharray = `${C} ${C}`;
    let shown = 70, anim = 0;
    const setCover = c => {
      const you = 100 - c, zero = c >= 97;
      rv.textContent = bubble.textContent = c + '%';
      rangeIn.style.setProperty('--p', c + '%'); track.style.setProperty('--pn', (c / 100).toFixed(3));
      gFg.style.strokeDashoffset = (C * c / 100).toFixed(1);
      gFg.style.opacity = you < 1 ? '0' : '';
      fIn.style.setProperty('--w', c + '%'); fYou.style.setProperty('--w', you + '%');
      vIn.textContent = c + '%';
      vYou.textContent = pct.textContent = zero ? '≈0%' : you + '%';
      const to = you, from = shown, t0 = performance.now();
      cancelAnimationFrame(anim);
      const step = t => {
        const p = RM ? 1 : clamp((t - t0) / 600); shown = lerp(from, to, 1 - Math.pow(1 - p, 3));
        gN.innerHTML = (zero ? '≈0' : Math.round(shown)) + '<i>%</i>';
        if (p < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
      gauge.classList.toggle('is-zero', zero);
      gSmall.textContent = zero ? 'near-zero maintenance: an operating target' : 'residents\u2019 maintenance charges';
    };
    let touched = false;
    rangeIn.addEventListener('input', () => { touched = true; setCover(+rangeIn.value); });
    setCover(+rangeIn.value);
    onView(maths, () => {
      if (RM || touched) return;
      const t0 = performance.now();
      const sweep = t => { if (touched) return; const p = clamp((t - t0) / 2400); const v = Math.round(lerp(0, 70, p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)); rangeIn.value = v; setCover(v); if (p < 1) requestAnimationFrame(sweep); };
      requestAnimationFrame(sweep);
    }, '0px 0px -30% 0px');
  }

  /* ---------------- revenue-generating homes: months away ---------------- */
  const mWrap = $('.months');
  if (mWrap) {
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const away = new Set([4, 5, 6]);
    mWrap.innerHTML = MONTHS.map((m, i) => `<button type="button" aria-pressed="${away.has(i)}" data-m="${i}">${m}</button>`).join('');
    const mSum = () => { $('.months__n').textContent = away.size; $('.months__h').textContent = 12 - away.size; };
    $$('button', mWrap).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.m; away.has(i) ? away.delete(i) : away.add(i);
      b.setAttribute('aria-pressed', String(away.has(i))); mSum();
    }));
    mSum();
  }

  /* ---------------- wellbeing wheel: eight dimensions, the hub pops open on each ---------------- */
  const WHEEL = [
    { s: ['Nutrition'], t: 'Nutrition & dietary supplements', d: 'A dietitian would plan menus with the community chef around each resident\u2019s nutritional needs, food preferences and appetite.', c: '#0c9ce4' },
    { s: ['Organic'], t: 'Organic & natural products', d: 'Dietitians and chefs would work with growers to plan seasonal crops around residents\u2019 nutritional needs, bringing fresh produce from community farms and trusted local suppliers into meals served at home.', c: '#243c84' },
    { s: ['Fitness'], t: 'Fitness & wellness services', d: 'Walking, strength training, sport and pool sessions would offer choices suited to the resident\u2019s ability and interests.', c: '#540c6c' },
    { s: ['Healthcare'], t: 'Healthcare services', d: 'The on-site team would offer weekly nurse check-ins, weekend doctor appointments and home sample collection when prescribed tests are due.', c: '#b424cc' },
    { s: ['Mental'], t: 'Mental wellness & stress management', d: 'At LifeHub, guided breathing and yoga would help residents notice how their breathing and heart rate respond to stress.', c: '#e45484' },
    { s: ['Personal', 'care'], t: 'Personal care & beauty', d: 'Unwind with an optional foot massage, followed by dinner at 7:00 pm.', c: '#fc9c54' },
    { s: ['Preventive'], t: 'Preventive health solutions', d: 'Preventive care at LifeHub begins with knowing your health risks and having the support to act on them.', c: '#d9a23a' },
    { s: ['Sustain-', 'able'], t: 'Sustainable & eco-friendly products', d: 'Renewable energy, water harvesting and conservation would help keep essential services running when extreme weather or conflict disrupts supplies.', c: '#5e7a63' }
  ];
  const wsvg = $('.wheel__svg'), wd = $('.wheel__detail');
  if (wsvg) {
    const hub = $('.wheel__hub'), hn = $('.wheel__hn'), ht = $('.wheel__ht'), hpop = $('.wheel__hubface--pop');
    const R0 = 104, R1 = 204, GAP = 1.2;
    // a wheel piece with softly rounded corners (rc = corner radius)
    const roundSeg = (a0, a1, rc = 14) => {
      const f = n => n.toFixed(1), P = (r, a) => pol(r, a).map(f).join(' ');
      const dO = rc / R1 * 180 / Math.PI, dI = rc / R0 * 180 / Math.PI;
      return `M${P(R1, a0 + dO)} A${R1} ${R1} 0 0 1 ${P(R1, a1 - dO)} Q${P(R1, a1)} ${P(R1 - rc, a1)} L${P(R0 + rc, a1)} Q${P(R0, a1)} ${P(R0, a1 - dI)} A${R0} ${R0} 0 0 0 ${P(R0, a0 + dI)} Q${P(R0, a0)} ${P(R0 + rc, a0)} L${P(R1 - rc, a0)} Q${P(R1, a0)} ${P(R1, a0 + dO)}Z`;
    };
    const pol = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];
    wsvg.innerHTML = '<defs><linearGradient id="wseg-line" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c9ce4"/><stop offset=".3" stop-color="#b424cc"/><stop offset=".6" stop-color="#e45484"/><stop offset="1" stop-color="#fcc860"/></linearGradient></defs>' + WHEEL.map((w, i) => {
      const a0 = -90 - 22.5 + i * 45 + GAP, a1 = a0 + 45 - GAP * 2, am = (a0 + a1) / 2;
      const [x0, y0] = pol(R1, a0), [x1, y1] = pol(R1, a1), [x2, y2] = pol(R0, a1), [x3, y3] = pol(R0, a0);
      const [lx, ly] = pol((R0 + R1) / 2, am), [nx, ny] = pol(9, am);
      const lines = w.s.map((s, k) => `<text x="${lx.toFixed(1)}" y="${(ly + 9 + k * 15 - (w.s.length - 1) * 6).toFixed(1)}">${s}</text>`).join('');
      return `<g class="wseg" tabindex="0" role="button" aria-label="${w.t}" data-i="${i}" data-nx="${nx.toFixed(1)}" data-ny="${ny.toFixed(1)}" style="--c:${w.c}">
        <path d="${roundSeg(a0, a1)}"/>
        <text class="wseg__i" x="${lx.toFixed(1)}" y="${(ly - 12 - (w.s.length - 1) * 6).toFixed(1)}">${String(i + 1).padStart(2, '0')}</text>${lines}</g>`;
    }).join('');
    const segs = $$('.wseg', wsvg);
    let wCur = -1, wUser = false;
    const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const setW = (i, popHub = true) => {
      if (i === wCur) return; wCur = i;
      segs.forEach((g, j) => { g.classList.toggle('is-on', j === i); g.querySelector('path').style.transform = j === i ? `translate(${g.dataset.nx}px,${g.dataset.ny}px)` : ''; });
      const w = WHEEL[i], n = String(i + 1).padStart(2, '0');
      wd.innerHTML = `<p class="wheel__dn">${n} / 08</p><h3 class="wheel__dt">${w.t}</h3><p class="wheel__dd">${w.d}</p>`;
      restart(wd, 'is-swap');
      hub.style.setProperty('--hc', w.c); hn.textContent = n; ht.textContent = w.t;
      if (popHub) { hub.classList.add('is-pop'); restart(hub, 'is-pulse'); restart(hpop, 'is-swap'); }
    };
    segs.forEach((g, i) => {
      const go = () => { wUser = true; setW(i); };
      g.addEventListener('pointerenter', go); g.addEventListener('click', go); g.addEventListener('focus', go);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    setW(6, false);
    const wheel = $('.wheel');
    let wTimer = null;
    new IntersectionObserver(es => es.forEach(e => {
      clearInterval(wTimer);
      if (e.isIntersecting && !RM) wTimer = setInterval(() => { if (!wUser) setW((wCur + 1) % 8); }, 3200);
    }), { threshold: .3 }).observe(wheel);
    if (!RM) {
      let lw = -1;
      const spin = () => {
        const r = wheel.getBoundingClientRect();
        if (r.top !== lw && r.bottom > 0 && r.top < vh()) { lw = r.top; const p = clamp((vh() - r.top) / (vh() + r.height)); wsvg.style.transform = `rotate(${lerp(-16, 10, p).toFixed(2)}deg)`; }
        requestAnimationFrame(spin);
      };
      requestAnimationFrame(spin);
    }
  }
})();


/* Warm every remaining photo in the background once the first screen is in,
   so nothing is still loading when the visitor scrolls to it. */
(() => {
  const warm = () => {
    if (document.documentElement.classList.contains('is-slow')) return; /* slow links: load photos only as they come near */
    const q = [...document.querySelectorAll('img[loading="lazy"]')];
    let live = 0;
    const next = () => {
      while (live < 4 && q.length) {
        const im = q.shift();
        im.loading = 'eager';
        if (im.complete) continue;
        live++;
        const done = () => { live--; next(); };
        im.addEventListener('load', done, { once: true });
        im.addEventListener('error', done, { once: true });
      }
    };
    next();
  };
  const go = () => setTimeout(warm, 600);
  document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
})();

/* Flying-bird cursor: a small bird that follows the mouse. Mouse devices only; the plain bird
   cursor stays for touch, reduced motion, text fields and while a pop-up is open. */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const bird = document.createElement('div');
  bird.className = 'birdcur'; bird.setAttribute('aria-hidden', 'true');
  bird.innerHTML = '<span class="birdcur__turn"><img src="assets/brand/macaw-256.webp" alt="" width="44" height="44"></span>';
  document.body.appendChild(bird);
  const HOT = 'a, button, [role="button"], label, summary, select, .wseg, .pin, .dial__sun, .chips span, .range__in, .cm-p, .adv__card';
  const TEXT = 'input[type="text"], input[type="email"], input[type="tel"], input:not([type]), textarea';
  let tx = -100, ty = -100, x = -100, y = -100, px = 0, raf = 0, idle = 0, on = false, tilt = 0;
  const show = v => { if (v === on) return; on = v; bird.classList.toggle('is-on', v); root.classList.toggle('birdcur-on', v); };
  const tick = () => {
    const dx = tx - x, dy = ty - y;
    x += dx * 0.34; y += dy * 0.34;
    bird.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    const speed = Math.hypot(dx, dy);
    if (speed > 1.2) {
      bird.classList.add('is-flying'); clearTimeout(idle);
      idle = setTimeout(() => bird.classList.remove('is-flying'), 260);
      if (Math.abs(tx - px) > 3) { bird.classList.toggle('is-right', tx > px); px = tx; }
      tilt += (Math.max(-16, Math.min(16, dy * 0.9)) - tilt) * 0.2;
    } else tilt *= 0.85;
    bird.style.setProperty('--tilt', (bird.classList.contains('is-right') ? -tilt : tilt).toFixed(1) + 'deg');
    raf = speed > 0.15 || Math.abs(tilt) > 0.2 ? requestAnimationFrame(tick) : 0;
  };
  addEventListener('mousemove', e => {
    tx = e.clientX; ty = e.clientY;
    if (!on && x < 0) { x = tx; y = ty; px = tx; }
    const t = e.target;
    const plain = (t.closest && t.closest(TEXT)) || document.querySelector('dialog:modal');
    show(!plain);
    bird.classList.toggle('is-hot', !!(t.closest && t.closest(HOT)));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener('mouseleave', () => show(false));
  addEventListener('blur', () => show(false));
})();
