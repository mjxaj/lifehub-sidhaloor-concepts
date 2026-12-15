/* ==========================================================================
   LifeHub — "The Craftsmen Behind LifeHub" (vanilla, no dependencies)
   Mirrors the client's reference: staggered 3-column grid (middle raised),
   clip-path frame reveal + portrait settle, name rise with tracking tighten,
   pointer sheen, middle-column parallax, gradient ribbon between rows, and a
   card → dossier morph with prev / next, swipe, arrow keys and swipe-down close.

   Usage:
     <link rel="stylesheet" href="craftsmen.css">
     <div id="team"></div>
     <script src="craftsmen.js"></script>
     <script>LifeHubCraftsmen.mount(document.getElementById('team'), { imgBase: 'assets/team/' })</script>
   Events on document: 'craftsmen:open', 'craftsmen:close' (pause smooth-scroll libs there).
   ========================================================================== */
(function () {
  'use strict';

  const PEOPLE = [
    { slug: 'gangadhar-gouri', name: 'Gangadhar Gouri', role: 'Founder & Director',
      bio: 'A seasoned real estate developer with more than 20 years of industry experience, Gangadhar has built a distinguished career transforming land into thriving communities. From acquisition and planning to construction and sales, he combines strategic vision with execution excellence to deliver landmark residential and commercial developments that create lasting value for investors and communities alike.' },
    { slug: 'vikas-abbi', name: 'Vikas Abbi', role: 'Founder & Director',
      bio: 'With over 25 years of global entrepreneurial, technology, and investment experience, Vikas has built a distinguished career creating scalable businesses and strategic real estate investments across the United States, Dubai, and India. His expertise in business strategy, capital allocation, asset development, and long-term value creation, combined with an unwavering commitment to integrity and excellence, forms the foundation for developing thoughtfully planned, future-ready residential communities.' },
    { slug: 'vijay-madipalli', name: 'Vijay Madipalli', role: 'Founder & Director',
      bio: 'With over a decade of experience in real estate development, construction, and infrastructure, Vijay Madipalli has built a reputation for delivering thoughtfully planned communities that combine quality, trust, and long-term value. His portfolio includes 10 successful residential layouts, 10 apartment developments, and over 400 premium homes, reflecting his commitment to excellence, timely execution, and customer satisfaction.' },
    { slug: 'venkat-suryadevara', name: 'Venkat Suryadevara', role: 'Founder & Director',
      bio: 'Driven by a passion for creating exceptional real estate, Venkat brings over two decades of experience in developing thoughtfully planned residential, commercial, and mixed-use projects. His comprehensive understanding of land acquisition, planning, construction, and project commercialisation enables him to consistently deliver developments that combine quality, functionality, and enduring value.' },
    { slug: 'sanket-uttarwar', name: 'Sanket Uttarwar', role: 'Founder & Director',
      bio: 'Since 2021, Sanket has been actively involved in real estate development and construction. He has successfully led government infrastructure projects, residential land developments, statutory approvals, and end-to-end execution of plotting ventures while overseeing infrastructure development and expanding diversified business interests across real estate, construction, investments, and energy, bringing together technology-driven thinking with hands-on execution in large-scale development projects.' },
    { slug: 'satyanarayana-patti', name: 'Satyanarayana Patti', role: 'Founder & Director',
      bio: 'With extensive experience in residential development, Satyanarayana has successfully delivered multiple apartment developments in Madhapur, each thoughtfully designed with spacious residences. His expertise in project execution, quality construction, and customer-centric development reflects a strong commitment to creating lasting value and premium urban living environments.' }
  ];

  // Motion constants lifted from the reference build
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  const DUR = 900;            // ms
  const STAGGER = 0.06;       // s per beat
  const BEAT = { column: [3, 0, 3], row: 6, frame: 0, name: 3, role: 4, bio: 6 };
  const DOSSIER = { beats: { name: 2, role: 3, rule: 3, bio: 5, nav: 7 }, slide: 40, exitRatio: 0.6, turnHold: 0.18, swipe: { px: 90, velocity: 0.5 } };
  const TRAVEL = 24;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = () => matchMedia('(min-width: 64rem)').matches;
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function mount(root, opts = {}) {
    const people = opts.people || PEOPLE;
    const imgBase = opts.imgBase || 'assets/team/';
    const ext = opts.ext || '.jpg';
    const readLabel = opts.readLabel || 'Read more';
    const src = p => imgBase + p.slug + ext;

    root.classList.add('cm');
    root.innerHTML = `
      <span class="cm__rule" aria-hidden="true"></span>
      <div class="cm__spread">
        <div class="cm__ribbon" aria-hidden="true"><div class="cm__ribbon-drift">
          <svg preserveAspectRatio="none"><defs><linearGradient id="cm-ribbon-grad" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="0">
            ${[1,2,3,4,5,6,7].map((n,i)=>`<stop offset="${i/6}" style="stop-color:var(--g-${n})"/>`).join('')}
          </linearGradient></defs>
          <path class="cm__ribbon-glow"/><path class="cm__ribbon-line"/></svg>
        </div></div>
        <ul class="cm__people">
          ${people.map((p, i) => `
          <li class="cm-p" data-i="${i}">
            <button type="button" class="cm-p__hit" aria-haspopup="dialog" aria-expanded="false">
              <div class="cm-p__plate"><div class="cm-p__frame">
                <div class="cm-p__shared"><div class="cm-p__pic"><img class="cm-p__img" src="${src(p)}" alt="${esc(p.name)}, ${esc(p.role)} at LifeHub" width="720" height="900" loading="lazy" decoding="async"></div></div>
                <span class="cm-p__sheen" aria-hidden="true"></span>
              </div></div>
              <div class="cm-p__panel">
                <span class="cm-p__mask cm-p__mask--name"><span class="cm-p__name">${esc(p.name)}</span></span>
                <span class="cm-p__mask cm-p__mask--role"><span class="cm-p__role">${esc(p.role)}</span></span>
                <span class="cm-p__excerpt">${esc(p.bio)}</span>
                <span class="cm-p__read">${esc(readLabel)}<span class="cm-p__arrow" aria-hidden="true">→</span></span>
              </div>
            </button>
          </li>`).join('')}
        </ul>
      </div>
      <dialog class="cm-dossier" aria-labelledby="cm-dossier-name">
        <article class="cm-dossier__plate">
          <span class="cm-dossier__grabber" aria-hidden="true"></span>
          <div class="cm-dossier__stage"></div>
          <div class="cm-dossier__chrome">
            <div class="cm-dossier__nav">
              <button type="button" class="cm-dossier__btn" data-step="-1" aria-label="Previous director"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
              <button type="button" class="cm-dossier__btn" data-step="1" aria-label="Next director"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>
            </div>
            <button type="button" class="cm-dossier__btn cm-dossier__close" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>
        </article>
      </dialog>`;

    const spread = root.querySelector('.cm__spread');
    const list = root.querySelector('.cm__people');
    const items = [...list.children];
    const ribbon = root.querySelector('.cm__ribbon');
    const svg = ribbon.querySelector('svg');
    const [glowPath, linePath] = svg.querySelectorAll('path');
    const dialog = root.querySelector('.cm-dossier');
    const plate = dialog.querySelector('.cm-dossier__plate');
    const stage = dialog.querySelector('.cm-dossier__stage');

    /* ---------------- reveal ---------------- */
    items.forEach((li, i) => {
      const column = [1, 0, 2][i % 3], row = Math.floor(i / 3);
      const base = BEAT.column[column] + row * BEAT.row;
      li.style.setProperty('--d0', (base + BEAT.frame) * STAGGER + 's');
      li.style.setProperty('--d3', (base + BEAT.name) * STAGGER + 's');
      li.style.setProperty('--d4', (base + BEAT.role) * STAGGER + 's');
      li.style.setProperty('--d6', (base + BEAT.bio) * STAGGER + 's');
    });
    const reveal = () => {
      root.classList.add('is-in');
      items.forEach(li => li.classList.add('is-in'));
      setTimeout(() => items.forEach(li => li.classList.add('is-done')), reduced() ? 0 : 2600);
    };
    if (reduced()) reveal();
    else {
      const io = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting)) { reveal(); io.disconnect(); }
      }, { rootMargin: '0px 0px -18% 0px' });
      io.observe(list);
    }

    /* ---------------- parallax (middle column) ---------------- */
    let parallaxRaf = 0;
    const parallax = () => {
      parallaxRaf = 0;
      if (reduced()) return;
      const r = list.getBoundingClientRect();
      const vh = innerHeight;
      // offset ["start end","end start"]
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const y = -TRAVEL + p * TRAVEL * 2;
      const desk = isDesktop();
      items.forEach((li, i) => {
        const moves = desk ? i % 3 === 0 : i % 2 === 1;
        li.style.transform = moves ? `translateY(${y.toFixed(2)}px)` : '';
      });
    };
    let near = true; /* only track scrolling while the team is on or near the screen */
    if (window.IntersectionObserver) new IntersectionObserver(es => { near = es[0].isIntersecting; if (near) onScroll(); }, { rootMargin: '50% 0px' }).observe(list);
    const onScroll = () => { if (near && !parallaxRaf) parallaxRaf = requestAnimationFrame(parallax); };
    addEventListener('scroll', onScroll, { passive: true });
    parallax();

    /* ---------------- pointer sheen (spring-ish) ---------------- */
    items.forEach(li => {
      const frame = li.querySelector('.cm-p__frame');
      let tx = 50, ty = 30, x = 50, y = 30, raf = 0;
      const tick = () => {
        x += (tx - x) * 0.12; y += (ty - y) * 0.12;
        frame.style.setProperty('--mx', x.toFixed(2)); frame.style.setProperty('--my', y.toFixed(2));
        raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(tick) : 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
      frame.addEventListener('pointermove', e => {
        if (reduced()) return;
        const b = frame.getBoundingClientRect();
        tx = (e.clientX - b.left) / b.width * 100; ty = (e.clientY - b.top) / b.height * 100; kick();
      });
      frame.addEventListener('pointerleave', () => { tx = 50; ty = 30; kick(); });
    });

    /* ---------------- ribbon routing ---------------- */
    const offsetIn = (el, anc) => { let x = 0, y = 0, n = el; while (n && n !== anc) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y }; };
    const box = li => {
      const parts = [li.querySelector('.cm-p__plate'), li.querySelector('.cm-p__panel')];
      const rs = parts.map(el => { const o = offsetIn(el, spread); return { l: o.x, t: o.y, r: o.x + el.offsetWidth, b: o.y + el.offsetHeight }; });
      return { l: Math.min(...rs.map(r => r.l)), t: Math.min(...rs.map(r => r.t)), r: Math.max(...rs.map(r => r.r)), b: Math.max(...rs.map(r => r.b)) };
    };
    const t1 = v => Math.round(v * 10) / 10;
    const drawRibbon = () => {
      const W = document.documentElement.clientWidth;
      const H = spread.offsetHeight;
      const shift = (W - spread.offsetWidth) / 2;          // ribbon is 100vw centred on spread
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const b = items.map(box).map(r => ({ l: r.l + shift, t: r.t, r: r.r + shift, b: r.b }));
      let d;
      if (isDesktop() && b.length === 6) {
        // side columns: 1,2 (row1) / 4,5 (row2); middle: 0 (row1) / 3 (row2)
        const side = (Math.max(b[1].b, b[2].b) + Math.min(b[4].t, b[5].t)) / 2;
        const mid = (b[0].b + b[3].t) / 2;
        const o = W / 2, l = (o + 80) / 3;
        d = `M ${t1(-80)} ${t1(side)} C ${t1(-80 + l)} ${t1(side)}, ${t1(o - l)} ${t1(mid)}, ${t1(o)} ${t1(mid)} S ${t1(W + 80 - l)} ${t1(side)}, ${t1(W + 80)} ${t1(side)}`;
      } else {
        const y = (Math.max(b[0].b, b[1].b) + Math.min(b[2].t, b[3].t)) / 2;
        const k = 10;
        d = `M -40 ${t1(y + k)} C ${t1(W * .3)} ${t1(y + k)}, ${t1(W * .7)} ${t1(y - k)}, ${t1(W + 40)} ${t1(y - k)}`;
      }
      glowPath.setAttribute('d', d); linePath.setAttribute('d', d);
    };
    let rr = 0; const queueRibbon = () => { if (!rr) rr = requestAnimationFrame(() => { rr = 0; drawRibbon(); }); };
    new ResizeObserver(queueRibbon).observe(spread);
    items.forEach(li => li.querySelector('img').addEventListener('load', queueRibbon));
    document.fonts && document.fonts.ready.then(queueRibbon);
    addEventListener('resize', () => { queueRibbon(); parallax(); });
    queueRibbon();

    /* ---------------- dossier ---------------- */
    let index = null, from = null, navigated = false, busy = false;

    const contentHTML = (p, i) => `
      <div class="cm-dossier__content">
        <div class="cm-dossier__portrait"><img src="${src(p)}" alt="${esc(p.name)}, ${esc(p.role)} at LifeHub"></div>
        <div class="cm-dossier__body">
          <span class="cm-dossier__mask"><h3 class="cm-dossier__name cm-dr" id="cm-dossier-name" style="--dd:${DOSSIER.beats.name * STAGGER}s">${esc(p.name)}</h3></span>
          <span class="cm-dossier__mask"><p class="cm-dossier__role cm-dr" style="--dd:${DOSSIER.beats.role * STAGGER}s">${esc(p.role)}</p></span>
          <span class="cm-dossier__rule" aria-hidden="true"></span>
          <p class="cm-dossier__bio cm-df" style="--dd:${DOSSIER.beats.bio * STAGGER}s">${esc(p.bio)}</p>
          <p class="cm-dossier__count cm-df" style="--dd:${DOSSIER.beats.nav * STAGGER}s"><span>${pad(i + 1)}</span><span class="cm-dossier__count-of">of</span><span>${pad(people.length)}</span></p>
        </div>
      </div>`;

    const setYield = (i, on) => {
      if (i == null) return;
      const li = items[i];
      li.querySelector('.cm-p__panel').toggleAttribute('data-yielded', on);
      li.querySelector('.cm-p__shared').toggleAttribute('data-yielded', on);
    };
    const setActive = (i, on) => {
      if (i == null) return;
      items[i].toggleAttribute('data-active', on);
      items[i].querySelector('.cm-p__hit').setAttribute('aria-expanded', on ? 'true' : 'false');
    };

    const flyPortrait = (fromEl, toEl, dur) => {
      const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
      const fly = document.createElement('figure');
      fly.className = 'cm-fly';
      fly.innerHTML = `<img src="${(fromEl.querySelector('img') || toEl.querySelector('img')).currentSrc || ''}" alt="">`;
      Object.assign(fly.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
      // must live inside the dialog: a modal dialog sits in the top layer above any z-index
      (dialog.open ? dialog : document.body).appendChild(fly);
      const anim = fly.animate([
        { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`, transformOrigin: '0 0' },
        { transform: 'none', transformOrigin: '0 0' }
      ], { duration: dur, easing: EASE, fill: 'both' });
      return anim.finished.then(() => fly).catch(() => fly);
    };

    const morphPlate = (rectFrom, dur, reverse) => {
      const b = plate.getBoundingClientRect();
      const fromT = `translate(${rectFrom.left - b.left}px, ${rectFrom.top - b.top}px) scale(${rectFrom.width / b.width}, ${rectFrom.height / b.height})`;
      const kf = [{ transform: fromT, opacity: 1 }, { transform: 'none', opacity: 1 }];
      return plate.animate(reverse ? kf.reverse() : kf, { duration: dur, easing: EASE, fill: 'both' });
    };

    const lockScroll = on => {
      document.documentElement.style.overflow = on ? 'hidden' : '';
      document.dispatchEvent(new CustomEvent(on ? 'craftsmen:open' : 'craftsmen:close'));
    };

    function open(i) {
      if (busy || index !== null) return;
      busy = true; index = i; from = i; navigated = false;
      stage.innerHTML = contentHTML(people[i], i);
      const content = stage.firstElementChild;
      const dPortrait = content.querySelector('.cm-dossier__portrait');
      const card = items[i];
      const panelRect = card.querySelector('.cm-p__panel').getBoundingClientRect();
      const frameEl = card.querySelector('.cm-p__frame');

      document.body.dataset.dossier = 'true';
      lockScroll(true);
      dialog.showModal();
      requestAnimationFrame(() => dialog.classList.add('is-open'));
      setActive(i, true);

      if (reduced()) { content.classList.add('is-shown'); busy = false; return; }

      dialog.setAttribute('data-morphing', '');
      dPortrait.classList.add('is-hidden');
      content.style.opacity = '0';
      setYield(i, true);
      morphPlate(panelRect, DUR, false);
      flyPortrait(frameEl, dPortrait, DUR).then(fly => {
        dPortrait.classList.remove('is-hidden');
        fly.remove();
      });
      // body copy comes in as the plate settles
      setTimeout(() => {
        dialog.removeAttribute('data-morphing');
        content.style.transition = 'opacity .35s ease';
        content.style.opacity = '1';
        content.classList.add('is-shown');
      }, DUR * 0.45);
      setTimeout(() => { busy = false; }, DUR);
    }

    function close() {
      if (busy || index === null) return;
      busy = true;
      const finish = () => {
        dialog.classList.remove('is-open');
        dialog.close();
        plate.getAnimations().forEach(a => a.cancel());
        plate.style.opacity = '';
        stage.innerHTML = '';
        setYield(from, false);
        setActive(index, false); setActive(from, false);
        delete document.body.dataset.dossier;
        lockScroll(false);
        const back = items[from] && items[from].querySelector('.cm-p__hit');
        index = null; from = null; busy = false;
        back && back.focus({ preventScroll: true });
      };
      if (reduced()) return finish();

      dialog.classList.remove('is-open');
      const card = items[from];
      if (!navigated && index === from) {
        const content = stage.firstElementChild;
        const dPortrait = content.querySelector('.cm-dossier__portrait');
        const frameEl = card.querySelector('.cm-p__frame');
        const panelRect = card.querySelector('.cm-p__panel').getBoundingClientRect();
        // portrait flies home while the plate folds back into the card
        flyPortrait(dPortrait, frameEl, DUR * 0.8).then(fly => { setYield(from, false); fly.remove(); finish(); });
        dPortrait.classList.add('is-hidden');
        content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
        dialog.setAttribute('data-morphing', '');
        const b = plate.getBoundingClientRect();
        plate.getAnimations().forEach(a => a.cancel());
        plate.animate([
          { transform: 'none' },
          { transform: `translate(${panelRect.left - b.left}px, ${panelRect.top - b.top}px) scale(${panelRect.width / b.width}, ${panelRect.height / b.height})` }
        ], { duration: DUR * 0.8, easing: EASE, fill: 'forwards' });
        setTimeout(() => dialog.removeAttribute('data-morphing'), DUR);
      } else {
        plate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR * DOSSIER.exitRatio, easing: EASE, fill: 'forwards' })
          .finished.then(finish);
      }
    }

    function step(dir) {
      if (busy || index === null) return;
      const next = (index + dir + people.length) % people.length;
      if (!navigated) { navigated = true; setYield(from, false); }
      setActive(index, false); setActive(next, true);
      index = next;
      const old = stage.firstElementChild;
      stage.insertAdjacentHTML('beforeend', contentHTML(people[next], next));
      const fresh = stage.lastElementChild;
      old.querySelector('h3') && old.querySelector('h3').removeAttribute('id');
      if (reduced()) { old.remove(); fresh.classList.add('is-shown'); return; }
      busy = true;
      old.style.pointerEvents = 'none';
      old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * DOSSIER.slide}px)`, opacity: 0 }],
        { duration: DUR * DOSSIER.exitRatio, easing: EASE, fill: 'forwards' }).finished.then(() => old.remove());
      fresh.animate([{ transform: `translateX(${dir * DOSSIER.slide}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: DUR, delay: DOSSIER.turnHold * 1000, easing: EASE, fill: 'backwards' });
      setTimeout(() => fresh.classList.add('is-shown'), DOSSIER.turnHold * 1000);
      setTimeout(() => { busy = false; }, DOSSIER.turnHold * 1000 + 250);
    }

    items.forEach((li, i) => li.querySelector('.cm-p__hit').addEventListener('click', () => open(i)));
    dialog.querySelector('.cm-dossier__close').addEventListener('click', close);
    dialog.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => step(+b.dataset.step)));
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });

    // drag / swipe (horizontal = turn, down = close)
    let drag = null;
    plate.addEventListener('pointerdown', e => {
      if (busy || e.target.closest('button') || e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), on: false, id: e.pointerId };
    });
    addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on && Math.hypot(dx, dy) > 8) { drag.on = true; drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; }
      if (!drag.on) return;
      const tx = drag.axis === 'x' ? dx * 0.25 : 0, ty = drag.axis === 'y' ? Math.max(0, dy) * 0.6 : 0;
      plate.style.translate = `${tx}px ${ty}px`;
    });
    const endDrag = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      plate.style.transition = 'translate .5s cubic-bezier(.16,1,.3,1)';
      plate.style.translate = '';
      setTimeout(() => { plate.style.transition = ''; }, 500);
      if (!d.on) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = Math.max(1, performance.now() - d.t);
      const vx = dx / dt, vy = dy / dt;
      if (d.axis === 'x') {
        if (dx < -DOSSIER.swipe.px || vx < -DOSSIER.swipe.velocity) step(1);
        else if (dx > DOSSIER.swipe.px || vx > DOSSIER.swipe.velocity) step(-1);
      } else if (dy > 110 || vy > 0.6) close();
    };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);

    return { open, close, step, redraw: queueRibbon };
  }

  window.LifeHubCraftsmen = { mount, PEOPLE };
})();
