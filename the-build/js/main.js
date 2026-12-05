import { createFilm } from './scene.js';
/* LifeHub — The Build · page orchestration */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 60rem)').matches || matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const html = document.documentElement;

/* ---------- split headings into words (blur → focus) ---------- */
$$('[data-split]').forEach(el => {
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = tok; frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
});

/* ---------- intro "pop-up" ---------- */
const ready = () => requestAnimationFrame(() => { html.classList.remove('is-loading'); html.classList.add('is-ready'); });
if (document.fonts && !reduced) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(() => setTimeout(ready, 250));
else ready();

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
  if (window.gsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
}
window.__lenis = lenis;
document.addEventListener('craftsmen:open', () => lenis && lenis.stop());
document.addEventListener('craftsmen:close', () => lenis && lenis.start());
const scrollToY = y => lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault();
  scrollToY(t.getBoundingClientRect().top + scrollY - (a.getAttribute('href') === '#film' || a.getAttribute('href') === '#top' ? 0 : 40));
}));

/* ---------- nav: hidden until scroll begins ---------- */
const nav = $('.nav');
const setNav = () => nav.dataset.scrolled = scrollY > 8 ? 'true' : 'false';
addEventListener('scroll', setNav, { passive: true }); setNav();

/* ---------- film ---------- */
const film = $('#film'), stage = $('.stage'), hero = $('.hero');
const caps = $$('.cap').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
const ticks = $$('.ticks li').map(li => ({ li, at: +li.dataset.at }));
const tickEnds = ticks.map((t, i) => (ticks[i + 1] ? ticks[i + 1].at : .5));
const dayItems = $$('.day li');
const railItems = $$('.rail li');
const railStops = [0, .09, .215, .51, .635, .77, .915];
const chapterNames = ['First light', 'Setting out', 'The build', 'Landscape', 'A day in it', 'Neighbourhood', 'Home'];
const hud = { clock: $('.hud__clock'), num: $('.hud__num'), name: $('.hud__name'), bar: $('.hud__bar') };
const fallbackImgs = $$('.fallback img');
const hsLayer = $('.hotspots');

const filmProgress = () => {
  const r = film.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
};
railItems.forEach(li => li.querySelector('button').addEventListener('click', () => {
  const go = +li.querySelector('button').dataset.go;
  const top = film.getBoundingClientRect().top + scrollY;
  scrollToY(top + go * (film.offsetHeight - innerHeight));
}));

let api = null;
try {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
  api = createFilm($('#scene'), { mobile });
} catch (err) {
  console.warn('[LifeHub] WebGL unavailable — showing the still-frame version.', err && err.message);
  html.classList.add('no-webgl');
}

// hotspot elements
const hsEls = api ? api.hotspots.map((h, i) => {
  const d = document.createElement('div'); d.className = 'hs' + (i === 0 ? ' hs--home' : '');
  d.innerHTML = `<span class="hs__dot"></span><span class="hs__txt"><b>${h.label}</b><span>${h.sub || ''}</span></span>`;
  hsLayer.appendChild(d); return d;
}) : [];

const fmtClock = h => { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };

let pS = filmProgress(), last = performance.now(), lastChapter = -1, lastFallback = -1;
const t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const r = film.getBoundingClientRect();
  const inView = r.bottom > 0 && r.top < innerHeight;
  const target = filmProgress();
  pS += (target - pS) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
  if (Math.abs(target - pS) < 1e-5) pS = target;
  const p = pS; window.__filmP = p;
  if (!inView) return;

  // hero pushes out as the film starts
  const push = clamp(p / .05);
  hero.style.opacity = String(1 - push);
  hero.style.filter = push > 0 ? `blur(${(push * 22).toFixed(1)}px)` : '';
  hero.style.transform = push > 0 ? `scale(${(1 - push * .05).toFixed(4)})` : '';
  stage.classList.toggle('is-rolling', p > .02);

  // captions
  caps.forEach(c => c.el.classList.toggle('is-on', p >= c.a && p <= c.b));
  ticks.forEach((t, i) => { const f = clamp((p - t.at) / (tickEnds[i] - t.at)); t.li.style.setProperty('--f', f.toFixed(3)); t.li.classList.toggle('is-done', p >= t.at); });
  if (dayItems.length) { const k = clamp((p - .64) / (.75 - .64)); const idx = Math.min(dayItems.length - 1, Math.floor(k * dayItems.length)); dayItems.forEach((li, i) => li.classList.toggle('is-now', i === idx)); }

  // chapter + HUD
  let ch = 0; railStops.forEach((s, i) => { if (p >= s) ch = i; });
  if (ch !== lastChapter) {
    lastChapter = ch;
    railItems.forEach((li, i) => { li.classList.toggle('is-on', i === ch); li.classList.toggle('is-past', i < ch); });
    hud.num.textContent = String(ch + 1).padStart(2, '0'); hud.name.textContent = chapterNames[ch];
  }
  hud.bar.style.setProperty('--p', p.toFixed(4));

  if (api) {
    hud.clock.textContent = fmtClock(api.hour(p));
    api.update(p, (now - t0) / 1000, reduced);
    // hotspots
    const pts = api.project(api.hotspots);
    const capOn = caps.find(c => c.el.classList.contains('is-on'));
    const cr = capOn ? capOn.el.getBoundingClientRect() : null;
    pts.forEach((h, i) => {
      const flip = h.x > innerWidth - (mobile ? 170 : 260);
      const w = mobile ? 150 : 230;
      const x0 = flip ? h.x - w : h.x, x1 = flip ? h.x : h.x + w;
      const underCap = cr && h.y > cr.top - 24 && h.y < cr.bottom + 24 && x1 > cr.left && x0 < cr.right;
      const on = p >= h.show[0] && p <= Math.min(h.show[1], .905) && !h.behind && !underCap && h.x > 16 && h.x < innerWidth - 16 && h.y > 70 && h.y < innerHeight - 60;
      const el = hsEls[i]; el.classList.toggle('is-on', on); el.classList.toggle('hs--flip', flip);
      if (on) el.style.transform = `translate(${(h.x - 6).toFixed(1)}px, ${(h.y - 8).toFixed(1)}px)`;
    });
  } else {
    const hours = [4.75, 6.2, 9.5, 12.4, 15.8, 17.9, 21.4]; hud.clock.textContent = fmtClock(hours[ch]);
    if (ch !== lastFallback) { lastFallback = ch; fallbackImgs.forEach(img => img.classList.toggle('is-on', +img.dataset.ch === ch)); }
  }
}
requestAnimationFrame(frame);

/* ---------- section reveals ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('[data-reveal]').forEach(el => io.observe(el));
// stagger siblings
$$('.own__grid, .sustain__list').forEach(g => [...g.children].forEach((c, i) => c.style.transitionDelay = (i * 90) + 'ms'));

/* counters */
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, to = +el.dataset.to, t0 = performance.now(), d = reduced ? 0 : 1600;
  const step = now => { const k = d ? clamp((now - t0) / d) : 1; el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: .6 });
$$('.count').forEach(el => cio.observe(el));

/* ownership meter + parallax (GSAP ScrollTrigger) */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const meter = $('.meter');
  if (meter) {
    ScrollTrigger.create({ trigger: meter, start: 'top 85%', end: 'bottom 35%', scrub: reduced ? false : 0.8,
      onUpdate: s => { const k = reduced ? 1 : s.progress; meter.style.setProperty('--inc', (8 + k * 84).toFixed(1) + '%'); } });
    if (reduced) meter.style.setProperty('--inc', '92%');
  }
  if (!reduced) {
    gsap.to('.sustain__bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.sustain', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.contact__bg img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
}

/* ---------- Craftsmen (shared component, untouched) ---------- */
if (window.LifeHubCraftsmen) LifeHubCraftsmen.mount($('#team'), { imgBase: 'assets/team/' });

/* ---------- ambient sound (off by default; synthesised, no files) ---------- */
const soundBtn = $('.nav__sound');
let audio = null;
function buildAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = .6; lp.connect(master);
  [110, 164.81, 220, 277.18, 329.63].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i - 2) * 4;
    const g = ctx.createGain(); g.gain.value = [.22, .12, .1, .06, .05][i];
    const lfo = ctx.createOscillator(); lfo.frequency.value = .05 + i * .021; const lg = ctx.createGain(); lg.gain.value = .05; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    o.connect(g); g.connect(lp); o.start();
  });
  // breath of wind
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .7;
  const ng = ctx.createGain(); ng.gain.value = .035; n.connect(bp); bp.connect(ng); ng.connect(master); n.start();
  const wl = ctx.createOscillator(); wl.frequency.value = .08; const wg = ctx.createGain(); wg.gain.value = 300; wl.connect(wg); wg.connect(bp.frequency); wl.start();
  return { ctx, master };
}
soundBtn && soundBtn.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  if (on && !audio) audio = buildAudio();
  if (audio) { audio.ctx.resume(); audio.master.gain.cancelScheduledValues(audio.ctx.currentTime); audio.master.gain.linearRampToValueAtTime(on ? .16 : 0, audio.ctx.currentTime + 1.2); }
  soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  soundBtn.querySelector('.nav__sound-label').textContent = on ? 'Sound on' : 'Sound off';
});
