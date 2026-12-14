// Trimsalon Brenda — общий скрипт: Lenis + motion-kit, эффект «Trimmen» (лохматые буквы INFM 100 → лезвие → INFM 0 + волоски), шапка «Lijn», меню,
// шторка «Baan», курсор «Pluis», прелоадер «Vacht» (честный счёт), секции главной (фильм, 3D «De Tondeuse», kin, talen, rate, plan), страницы, футер BRENDA, ?demo=1.
import { MK } from '/assets/vendor/motion-kit.js';
const D = window.BRENDA || {}; window.BRENDA = D;
const g = window.gsap, ST = window.ScrollTrigger;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 900px)').matches;
const FINE = matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const QP = new URLSearchParams(location.search), DEMO = QP.get('demo') === '1';
[window.ScrambleTextPlugin, window.DrawSVGPlugin, window.MotionPathPlugin].forEach(p => p && g.registerPlugin(p));
if (RM) document.documentElement.classList.add('rm');

// ---------- волоски (один canvas на всё: Trimmen, курсор, футер) ----------
const HC = $('.hairs'), hx = HC && HC.getContext('2d'); const hairs = []; let hRun = false, hDpr = 1;
function hSize() { if (!HC) return; hDpr = Math.min(devicePixelRatio || 1, 2); HC.width = innerWidth * hDpr; HC.height = innerHeight * hDpr; }
addEventListener('resize', hSize); hSize();
const HCOL = ['#FF8A65', '#FFC9A8', '#F2A37E', '#E8774F'];
function shed(x, y, n = 3, spread = 1) {
  if (!hx || RM) return;
  for (let i = 0; i < n; i++) hairs.push({ x, y, vx: (Math.random() - .5) * 90 * spread, vy: -Math.random() * 60 * spread, r: Math.random() * 6.28, vr: (Math.random() - .5) * 8, l: 6 + Math.random() * 10, t: 0, life: .9 + Math.random() * .6, c: HCOL[i % 4], w: Math.random() * 6.28 });
  if (hairs.length > 260) hairs.splice(0, hairs.length - 260);
  if (!hRun) { hRun = true; let last = performance.now(); requestAnimationFrame(function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    hx.setTransform(hDpr, 0, 0, hDpr, 0, 0); hx.clearRect(0, 0, innerWidth, innerHeight); hx.lineCap = 'round';
    for (let i = hairs.length - 1; i >= 0; i--) { const h = hairs[i]; h.t += dt; if (h.t > h.life) { hairs.splice(i, 1); continue; }
      h.vy += 420 * dt; h.vx *= .98; h.x += (h.vx + Math.sin(h.t * 6 + h.w) * 30) * dt; h.y += h.vy * dt; h.r += h.vr * dt;
      hx.globalAlpha = 1 - ss((h.t - h.life * .6) / (h.life * .4)); hx.strokeStyle = h.c; hx.lineWidth = 1.6;
      hx.beginPath(); const cx = Math.cos(h.r) * h.l / 2, cy = Math.sin(h.r) * h.l / 2; hx.moveTo(h.x - cx, h.y - cy); hx.quadraticCurveTo(h.x + cy * .5, h.y - cx * .5, h.x + cx, h.y + cy); hx.stroke(); }
    hx.globalAlpha = 1;
    if (hairs.length) requestAnimationFrame(tick); else { hx.clearRect(0, 0, innerWidth, innerHeight); hRun = false; } }); }
}
D.shed = shed;

// ---------- «Trimmen»: лохматый заголовок, лезвие проезжает, буквы за ним «стригутся» ----------
function prep(el) {
  if (!el || el._chs) return el && el._chs;
  const chs = [];
  const walk = node => { [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return; if (/^\s+$/.test(part)) { frag.append(document.createTextNode(part)); return; }
        const wd = document.createElement('span'); wd.className = 'wd';
        [...part].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; wd.append(s); chs.push(s); }); frag.append(wd); });
      n.replaceWith(frag); }
    else if (n.nodeType === 1 && !n.classList.contains('trim-blade')) walk(n); }); };
  walk(el);
  chs.forEach((c, i) => { c._bn = (i * 7919 % 13) / 6.5 - 1; c._ty = ((i * 31 % 7) - 3) * .02; c._rt = ((i * 17 % 9) - 4) * 1.2; });
  const bl = document.createElement('i'); bl.className = 'trim-blade'; bl.setAttribute('aria-hidden', 'true'); el.append(bl); el._bl = bl;
  el._chs = chs; return chs;
}
function ruig(el) { const chs = prep(el); if (!chs || RM) return; el.classList.add('is-ruig'); chs.forEach(c => { c.style.setProperty('--in', 100); c.style.setProperty('--bn', (c._bn * 100).toFixed(0)); c.style.setProperty('--ty', c._ty + 'em'); c.style.setProperty('--rt', c._rt + 'deg'); }); }
function zacht(c) { c.style.setProperty('--in', 0); c.style.setProperty('--bn', 0); c.style.setProperty('--ty', '0em'); c.style.setProperty('--rt', '0deg'); }
function trim(el, d = 0) {
  if (!el) return; const chs = prep(el);
  if (RM) { el.classList.remove('is-ruig'); chs.forEach(zacht); return; }
  ruig(el); g.killTweensOf(el._bl); if (el._tw) el._tw.kill();
  const r = el.getBoundingClientRect(), xs = chs.map(c => { const b = c.getBoundingClientRect(); return b.left + b.width / 2 - r.left; });
  const done = new Set(), o = { x: -10 };
  g.set(el._bl, { opacity: 1, x: -10 });
  el._tw = g.to(o, { x: r.width + 10, duration: .9, delay: d, ease: 'power2.inOut', onUpdate: () => {
    el._bl.style.transform = `translateX(${o.x}px)`;
    xs.forEach((x, i) => { if (x < o.x && !done.has(i)) { done.add(i); zacht(chs[i]); if (i % 3 === 0) { const b = chs[i].getBoundingClientRect(); shed(b.left + b.width / 2, b.top + b.height * .4, 1, .6); } } });
  }, onComplete: () => { el.classList.remove('is-ruig'); g.to(el._bl, { opacity: 0, duration: .25 }); } });
}
function untrim(el) { if (!el || RM) return; if (el._tw) el._tw.kill(); if (el._bl) g.set(el._bl, { opacity: 0 }); ruig(el); }
D.trim = trim; D.untrim = untrim;
D.scramble = (el, text, chars = '0123456789') => { if (RM || !window.ScrambleTextPlugin) { el.textContent = text; return; } g.to(el, { duration: .9, scrambleText: { text, chars, speed: .5 } }); };

// ---------- шапка «Lijn» + меню ----------
function header() {
  const hd = $('[data-hd]'), lj = $('.hd-lijn'); let lastY = 0;
  const upd = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    hd.classList.toggle('is-solid', y > 40);
    hd.classList.toggle('is-hide', y > 300 && y > lastY + 2 && !document.body.classList.contains('menu-open'));
    if (y < lastY - 2) hd.classList.remove('is-hide');
    lastY = y; lj.style.setProperty('--p', (h > 0 ? y / h : 0).toFixed(4));
  };
  addEventListener('scroll', upd, { passive: true }); upd();
  const btn = $('.hd-menu'), mm = $('#mm'), links = $$('.mm-a, .mm-foot > *');
  const set = open => {
    btn.setAttribute('aria-expanded', open); mm.setAttribute('aria-hidden', !open); document.body.classList.toggle('menu-open', open);
    btn.querySelector('span').textContent = open ? D.close : D.menu;
    if (open) { mm.classList.add('is-open'); MK.lenis && MK.lenis.stop();
      g.fromTo(mm, { clipPath: 'circle(0% at calc(100% - 50px) 40px)' }, { clipPath: 'circle(150% at calc(100% - 50px) 40px)', duration: RM ? 0 : .7, ease: 'power3.inOut' });
      g.fromTo(links, { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: .05, delay: RM ? 0 : .3, duration: .45, ease: 'back.out(1.4)' }); }
    else { MK.lenis && MK.lenis.start(); g.to(mm, { clipPath: 'circle(0% at calc(100% - 50px) 40px)', duration: RM ? 0 : .5, ease: 'power3.in', onComplete: () => mm.classList.remove('is-open') }); }
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') set(false); });
}

// ---------- шторка «Baan»: шерсть зарастает экран, лезвие снимает её дорожками ----------
function baan() {
  const B = $('.baan'), bs = $$('.bn', B), blade = $('.baan-blade', B), name = $('[data-baan-name]');
  const reveal = () => {
    B.classList.add('on'); g.set(bs, { yPercent: 0, clipPath: 'inset(0% 0 0 0)' });
    g.timeline({ onComplete: () => { B.classList.remove('on'); document.documentElement.classList.remove('baan-in'); g.set(bs, { yPercent: -110, clipPath: 'inset(0% 0 0 0)' }); } })
      .fromTo(blade, { opacity: 1, top: '0%' }, { top: '100%', duration: RM ? .1 : .7, ease: 'power2.inOut' }, .05)
      .to(bs, { clipPath: 'inset(100% 0 0 0)', duration: RM ? .1 : .7, ease: 'power2.inOut', stagger: .08 }, .05)
      .to(blade, { opacity: 0, duration: .15 });
  };
  if (document.documentElement.classList.contains('baan-in')) { sessionStorage.removeItem('brenda-baan'); reveal(); }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const href = a.getAttribute('href'); if (!href || href.startsWith('#') || /^(tel|mailto|https?):/.test(href)) return;
    const u = new URL(href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname) return;
    e.preventDefault();
    let label = 'brenda';
    for (const [k, arr] of Object.entries(D.paths)) { const i = arr.indexOf(u.pathname); if (i >= 0) { label = D.names[k] || label; if (a.hasAttribute('hreflang')) label = D.langNames[['nl', 'pl', 'en'][i]]; } }
    name.textContent = label; sessionStorage.setItem('brenda-baan', '1'); B.classList.add('on');
    if (RM) { g.set(bs, { yPercent: 0 }); location.href = u.href; return; }
    g.timeline({ onComplete: () => { location.href = u.href; } })
      .fromTo(bs, { yPercent: -110 }, { yPercent: 0, duration: .38, ease: 'power3.in', stagger: .06 })
      .fromTo(name, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .25 }, .2);
  });
  addEventListener('pageshow', e => { if (e.persisted) { B.classList.remove('on'); g.set(bs, { yPercent: -110 }); g.set(name, { opacity: 0 }); } });
}

// ---------- курсор «Pluis» ----------
function cursor() {
  const c = $('.pluis'); if (!c || !FINE || RM) return;
  document.body.classList.add('has-pluis');
  const tag = $('.pl-tag b', c);
  const x = g.quickTo(c, 'x', { duration: .16, ease: 'power3' }), y = g.quickTo(c, 'y', { duration: .16, ease: 'power3' });
  let lx = 0, ly = 0, acc = 0;
  addEventListener('pointermove', e => { x(e.clientX); y(e.clientY); c.classList.add('on');
    const v = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; acc += v; if (acc > 260 && !c.classList.contains('tag')) { acc = 0; shed(e.clientX, e.clientY, 1, .4); } }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  const word = el => { const k = el.dataset.cursor; if (k) return D.cur[k] || k; if (el.matches('a[href^="tel"]')) return D.cur.call; if (el.matches('a[href*="wa.me"]')) return D.cur.app; return D.cur.link; };
  let over3d = false;
  D.cursorLabel = t => { if (t) { c.classList.add('tag'); tag.textContent = t; } else if (!over3d) c.classList.remove('tag'); else { tag.textContent = D.onOff.split(' · ')[0]; } };
  document.addEventListener('pointerover', e => {
    const a = e.target.closest('a,button,label.opt,[data-cursor]'); const t3 = e.target.closest('[data-cursor-3d]');
    over3d = !!t3 && !a;
    if (a) { c.classList.add('tag'); tag.textContent = word(a); }
    else if (t3) { c.classList.add('tag'); tag.textContent = D.onOff.split(' · ')[0]; }
    else c.classList.remove('tag');
  });
}

// ---------- заливка из точки входа курсора ----------
function fills() {
  $$('[data-fill]').forEach(el => {
    const at = e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); };
    const o = { r: 0 }; const set = () => { el.style.setProperty('--rr', o.r.toFixed(1) + '%'); el.classList.toggle('fill', o.r > 60); };
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; at(e); g.to(o, { r: 160, duration: RM ? 0 : .7, ease: 'power3.out', onUpdate: set }); });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; at(e); g.to(o, { r: 0, duration: RM ? 0 : .5, ease: 'power3.in', onUpdate: set }); });
  });
}

// ---------- прелоадер «Vacht» (главная, первый визит за сессию) ----------
function preloader(tasks) {
  const pre = $('[data-pre]'); if (!pre) return {};
  const seen = (sessionStorage.getItem('brenda-pre') && !DEMO) || QP.has('p') || QP.has('fp') || QP.has('nopre');
  if (seen || RM) { pre.remove(); return {}; }
  sessionStorage.setItem('brenda-pre', '1');
  document.documentElement.style.overflow = 'hidden';
  const pn = $('[data-pn]', pre), fill = $('.pre-fill', pre), blade = $('.pre-blade', pre), bar = $('.pre-bar', pre);
  let shown = 0, target = 0, done = false, skip = false; const t0 = performance.now();
  const prog = {}; const setP = (k, v) => { prog[k] = v; target = Object.entries(tasks).reduce((a, [kk, w]) => a + w * (prog[kk] || 0), 0); };
  const sk = () => { if (performance.now() - t0 > 1000) skip = true; };
  const evs = ['wheel', 'touchstart', 'keydown']; evs.forEach(ev => addEventListener(ev, sk, { passive: true }));
  return { setP, run: () => new Promise(res => {
    let last = performance.now();
    (function tick(now) {
      const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      shown = Math.min(target * 100, shown + dt * 110);
      pn.textContent = Math.round(shown); fill.style.transform = `scaleX(${(shown / 100).toFixed(3)})`;
      if ((shown >= 99.5 || skip || now - t0 > 9000) && !done) {
        done = true; pn.textContent = 100; fill.style.transform = 'scaleX(1)'; evs.forEach(ev => removeEventListener(ev, sk)); document.documentElement.style.overflow = '';
        const w = bar.offsetWidth;
        g.timeline({ onComplete: () => { pre.remove(); res(); } })
          .set(blade, { opacity: 1 })
          .to(blade, { x: w, duration: .6, ease: 'power2.inOut', onUpdate() { const f = this.progress(); fill.style.filter = f > .02 ? 'none' : ''; const b = bar.getBoundingClientRect(); if (Math.random() < .5) shed(b.left + f * w, b.top + 20, 1, .5); } })
          .to(pre, { yPercent: -100, duration: .75, ease: 'expo.inOut' }, '+=.1');
        return;
      }
      requestAnimationFrame(tick);
    })(last);
  }) };
}

// ---------- главная ----------
async function home() {
  const P = preloader({ fonts: .1, film: .3, three: .6 });
  document.fonts.ready.then(() => P.setP && P.setP('fonts', 1));
  const { initFilm } = await import('/assets/js/film.js');
  const film = initFilm($('#film'), D);
  film.ready.then(() => P.setP && P.setP('film', 1));
  ST.create({ trigger: '#film', start: 'top top', end: 'bottom bottom', onToggle: st => document.body.classList.toggle('over-film', st.isActive) });
  // 3D «De Tondeuse»
  const sec = $('#tondeuse'), cv = $('.t3-cv', sec), tb = $('[data-tb]', sec), sps = $$('[data-sp]', sec), labels = $$('.tlabel', sec), mobL = $('.t3-mob', sec), mobLi = $$('[data-ml]', sec);
  let cur = 'intro', C3 = { T0: .48, TD: .0733, EXPL_A: .34, TOUR: [5, 6, 2] };
  const onFrame = p => {
    if (tb) tb.style.transform = `scaleX(${p.toFixed(4)})`;
    const { T0, TD, EXPL_A } = C3;
    const id = p < .07 ? 'intro' : p < .1 ? 'none' : p < .27 ? 'baan' : p < EXPL_A + .03 ? 'none' : p < T0 ? 'parts' : p < T0 + TD * 3 ? 't' + Math.min(2, Math.floor((p - T0) / TD)) : p > .87 ? 'end' : 'none';
    if (id !== cur) { sps.forEach(e => { const on = e.dataset.sp === id; if (!on && e.classList.contains('is-on')) untrim($('.sp-h', e)); e.classList.toggle('is-on', on); }); const on = sps.find(e => e.dataset.sp === id); if (on) trim($('.sp-h', on), .1); cur = id; }
    if (mobL) { const sh = p > EXPL_A + .04 && p < .7; mobL.classList.toggle('on', sh); const k = p < T0 ? 7 : p < T0 + TD * 3 ? -1 : 7; const tp = p >= T0 && p < T0 + TD * 3 ? C3.TOUR[Math.min(2, Math.floor((p - T0) / TD))] : -1; mobLi.forEach((l, i) => l.classList.toggle('on', tp < 0 ? i < k : i === tp)); }
  };
  ST.create({ trigger: sec, start: 'top 60%', once: true, onEnter: () => trim($('[data-sp="intro"] .sp-h', sec)) });
  import('/assets/js/tondeuse3d.js').then(m => { C3 = m.TD3; return m.initTondeuse({ canvas: cv, mode: 'full', section: sec, labels, partNames: D.parts, onFrame,
    onHover: n => D.cursorLabel && D.cursorLabel(n ? n.toLowerCase() : null), onProgress: f => P.setP && P.setP('three', f) }); })
    .catch(err => { console.info('3D niet beschikbaar:', err.message); sec.classList.add('no3d'); P.setP && P.setP('three', 1);
      ST.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: st => onFrame(st.progress) }); });
  if (P.run) await P.run();
  trim($('.cap.is-on .cap-h'), .1);
  kin(); talen(); rate(); plan();
  const jump = (el, f) => { const y = el.offsetTop + (el.offsetHeight - innerHeight) * clamp(+f); setTimeout(() => MK.lenis ? MK.lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y), 400); };
  if (QP.has('p')) jump(sec, QP.get('p')); else if (QP.has('fp')) jump($('#film'), QP.get('fp'));
  if (DEMO) demo();
}
// KIN (pin): строки «hond / kat» едут навстречу скрабом; по ходу скролла буквы «расчёсываются» — INFM 100 → 0 (ruig → zacht),
// поверх — скорость скролла снова ерошит буквы; из строки сыплются волоски.
function kin() {
  const s = $('[data-kin]'); if (!s) return; const ls = $$('.kl-in', s), mid = $('.kin-mid', s);
  if (RM) { s.style.setProperty('--ru', 0); return; }
  const teeth = n => { const a = []; for (let i = 0; i <= n; i++) a.push(`${(i / n * 100).toFixed(2)}% ${i % 2 ? 'calc(var(--k) + 4vh)' : 'var(--k)'}`); return a; };
  const o = { k: 100 }; const apply = () => { s.style.setProperty('--k', o.k + '%'); s.style.clipPath = o.k <= -5 ? 'none' : `polygon(0% 100%, ${teeth(24).join(',')}, 100% 100%)`; }; apply();
  g.to(o, { k: -6, ease: 'none', onUpdate: apply, scrollTrigger: { trigger: s, start: 'top bottom', end: 'top top', scrub: true } });
  let groom = 1, vru = 0, last = 0;
  const tl = g.timeline({ scrollTrigger: { trigger: s, start: 'top top', end: '+=160%', pin: true, scrub: true, onUpdate: st => { groom = 1 - st.progress; const v = Math.min(1, Math.abs(st.getVelocity()) / 2600); vru = Math.max(vru, v * 60);
      if (st.progress - last > .04) { last = st.progress; const r = ls[0].getBoundingClientRect(); shed(innerWidth * (.2 + Math.random() * .6), r.bottom - 20, 3, 1); } } } });
  tl.fromTo(ls[0], { xPercent: 0 }, { xPercent: -34, ease: 'none' }, 0).fromTo(ls[1], { xPercent: -34 }, { xPercent: 0, ease: 'none' }, 0)
    .fromTo(mid, { opacity: .25, y: 30 }, { opacity: 1, y: 0, ease: 'none', duration: .4 }, .1);
  let lastRu = -1; g.ticker.add(() => { vru *= .92; const ru = Math.round(Math.min(100, groom * 100 + vru) / 10) * 10; if (ru !== lastRu) { lastRu = ru; s.style.setProperty('--ru', ru); s.style.setProperty('--bo', 0); } });
}
// TALEN (pin): жетоны по очереди падают на шнурках скрабом, приветствие печатается ScrambleText при «приземлении»; потом — маятник от скорости и курсора
function talen() {
  const pens = $$('[data-pen]'); if (!pens.length) return; const greets = pens.map(p => $('.pen-greet', p)); const texts = greets.map(e => e.textContent);
  if (RM) return;
  greets.forEach(e => e.textContent = '');
  const done = pens.map(() => false);
  const tl = g.timeline({ scrollTrigger: { trigger: '.talen', start: 'top top', end: '+=150%', pin: true, scrub: true, onUpdate: st => {
    pens.forEach((p, i) => { const land = .12 + i * .25; if (st.progress > land + .12 && !done[i]) { done[i] = true; D.scramble(greets[i], texts[i], 'abcdefghijklmnopqrstuvwxyzłęż!?'); const r = $('.pen-coin', p).getBoundingClientRect(); shed(r.left + r.width / 2, r.top, 5, 1); }
      if (st.progress < land && done[i]) { done[i] = false; greets[i].textContent = ''; } }); } } });
  pens.forEach((p, i) => tl.fromTo(p, { yPercent: -140, rotate: i % 2 ? 18 : -18 }, { yPercent: 0, rotate: 0, ease: 'back.out(1.6)', duration: .2 }, .1 + i * .25));
  const st = pens.map(() => ({ a: 0, v: 0 })); let vel = 0;
  ST.create({ trigger: '.talen', start: 'top bottom', end: 'bottom top', onUpdate: s => { vel = s.getVelocity(); } });
  let mx = -1, my = -1; $('.talen').addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }); $('.talen').addEventListener('pointerleave', () => { mx = -1; });
  const coins = pens.map(p => $('.pen-coin', p));
  g.ticker.add((t, dms) => {
    const dt = Math.min(.05, dms / 1000); vel *= .9;
    coins.forEach((c, i) => { const s = st[i]; let f = -s.a * 26 - s.v * 2.2 + clamp(vel * .00018, -.5, .5) * (i % 2 ? -1 : 1);
      if (mx >= 0) { const r = c.getBoundingClientRect(); const dx = mx - (r.left + r.width / 2); if (Math.abs(dx) < r.width && my > r.top - 60 && my < r.bottom + 20) f += -dx * .002; }
      s.v += f * dt * 6; s.a += s.v * dt; s.a = clamp(s.a, -.3, .3); c.parentElement.style.setProperty('--sw', (s.a * 40).toFixed(2) + 'deg'); });
  });
}
// RATE (pin): «дорожки» открывают главу, цифра 0,0 → 4,9 скрабом (Literata Italic), звёзды рисуются и заливаются; ниже встречные ленты цитат
function rate() {
  const s = $('[data-rate]'); if (!s) return; const lanes = $$('.rate-lanes i', s), num = $('[data-rnum]', s), stars = $$('.rate-stars path', s), top = $('.rate-top', s);
  const sep = D.lang === 'en' ? '.' : ',';
  const mb = $('[data-mq-rev]', s); if (mb) mb.innerHTML += mb.innerHTML;
  if (RM) { lanes.forEach(l => l.style.display = 'none'); stars.forEach(p => p.style.setProperty('--sf', 1)); return; }
  if (mb) g.fromTo(mb, { xPercent: -50 }, { xPercent: 0, repeat: -1, duration: 52, ease: 'none' });
  g.to(lanes, { scaleY: 0, ease: 'power2.inOut', stagger: .08, scrollTrigger: { trigger: s, start: 'top 90%', end: 'top top', scrub: true } });
  const o = { v: 0 };
  const tl = g.timeline({ scrollTrigger: { trigger: s, start: 'top top', end: '+=120%', pin: true, scrub: true } });
  tl.fromTo(o, { v: 0 }, { v: 4.9, ease: 'none', duration: .6, onUpdate: () => num.textContent = o.v.toFixed(1).replace('.', sep) }, 0)
    .fromTo(num, { scale: 1.35, transformOrigin: '0% 100%' }, { scale: 1, ease: 'none', duration: .6 }, 0);
  if (window.DrawSVGPlugin) tl.fromTo(stars, { drawSVG: '0%' }, { drawSVG: '100%', stagger: .08, duration: .3, ease: 'none' }, .1);
  stars.forEach((p, i) => tl.fromTo(p, { '--sf': 0 }, { '--sf': 1, duration: .1, ease: 'none' }, .4 + i * .06));
}
function countTo(el, v, sep) { if (!el) return; const o = { v: 0 }; const fmt = x => x.toFixed(1).replace('.', sep); el.textContent = fmt(0);
  g.to(o, { v, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 85%' }, onUpdate: () => el.textContent = fmt(o.v) }); }
// PLAN: окно-маска растёт, тумблер едет в «aan» скрабом
function plan() {
  const s = $('[data-plan]'); if (!s) return; const sw = $('[data-sw]', s);
  if (RM) { sw.style.setProperty('--s', 1); s.style.setProperty('--s', 1); return; }
  g.fromTo(s, { '--ins': '12%', '--insr': '60px' }, { '--ins': '0%', '--insr': '0px', ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 30%', scrub: true } });
  ST.create({ trigger: s, start: 'top 70%', end: 'center 50%', scrub: true, onUpdate: st => { const v = ss(st.progress); sw.style.setProperty('--s', v.toFixed(3)); s.style.setProperty('--s', v.toFixed(3)); } });
}
// ---------- демо для видео: ?demo=1 ----------
function demo() {
  const L = MK.lenis; const DM = window.__demo = { t: 0, done: false };
  const film = $('#film'), t3 = $('#tondeuse');
  const yF = film.offsetTop + film.offsetHeight - innerHeight, yT = t3.offsetTop + t3.offsetHeight - innerHeight, yEnd = document.documentElement.scrollHeight - innerHeight;
  const k = QP.get('len') ? +QP.get('len') / 86 : 1;
  const steps = [[yF, 34 * k], [yT, 34 * k], [yEnd, 18 * k]]; let i = 0; const t0 = performance.now();
  (function next() { if (i >= steps.length) { DM.done = true; return; } const [y, d] = steps[i++];
    if (L) L.scrollTo(y, { duration: d, easing: x => x, onComplete: next, lock: true, force: true }); else { window.scrollTo(0, y); setTimeout(next, d * 1000); } })();
  (function tk() { DM.t = (performance.now() - t0) / 1000; if (!DM.done) requestAnimationFrame(tk); })();
}

// ---------- общие ----------
function common() {
  const firstSec = $('main > section');
  $$('[data-trim]').forEach(el => { if (el.closest('.cap, .sp')) { prep(el); if (!el.closest('.cap--hero')) ruig(el); else ruig(el); return; }
    prep(el); if (RM) return; ruig(el);
    if (firstSec && firstSec.contains(el)) { setTimeout(() => trim(el), document.documentElement.classList.contains('baan-in') ? 700 : 250); return; }
    ST.create({ trigger: el, start: 'top 86%', once: true, onEnter: () => trim(el) }); });
  try { const wd = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date()); const i = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(wd); $$(`.hr[data-day="${i}"]`).forEach(e => e.classList.add('is-today')); } catch (e) {}
  // слова загораются скроллом
  $$('[data-words]').forEach(p => { const w = $$('.w', p); if (RM) { w.forEach(x => x.style.opacity = 1); return; } g.to(w, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 78%', end: 'bottom 50%', scrub: true } }); });
  // футер: гигантский вордмарк — лезвие проезжает скроллом, буквы «стригутся», волоски падают
  const fw = $('[data-fw]'), word = $('.ft-word');
  if (fw) { const cs = $$('.fwc', fw); const done = new Set();
    const set = f => { const bx = ss(f) * 1.04 - .02; word.style.setProperty('--bx', bx.toFixed(4)); word.style.setProperty('--bo', f > .01 && f < .99 ? 1 : 0);
      const wr = word.getBoundingClientRect();
      cs.forEach((c, i) => { const r = c.getBoundingClientRect(), cx = (r.left + r.width / 2 - wr.left) / wr.width; const cut = cx < bx;
        c.style.setProperty('--in', cut ? 0 : 100); c.style.setProperty('--bn', cut ? 0 : (i % 2 ? 80 : -80)); c.style.setProperty('--c', cut ? '#FAFBF7' : '#FFC9A8');
        if (cut && !done.has(i)) { done.add(i); shed(r.left + r.width / 2, r.top + r.height * .3, 4, 1); } if (!cut) done.delete(i); }); };
    if (RM) set(1); else { set(0); ST.create({ trigger: word, start: 'top 95%', end: 'bottom 85%', scrub: true, onUpdate: st => set(st.progress) });
      g.ticker.add(t => { cs.forEach((c, i) => { if (c.style.getPropertyValue('--in') === '100') c.style.setProperty('--ty', (Math.sin(t * 6 + i) * .02).toFixed(3) + 'em'); else c.style.setProperty('--ty', '0em'); }); }); } }
  fills();
}

// ---------- diensten ----------
function diensten() {
  const line = $('.ds-line [data-draw]'), ds = $('.ds');
  if (line && window.DrawSVGPlugin && !RM && !MOB) g.from(line, { drawSVG: '0%', ease: 'none', scrollTrigger: { trigger: ds, start: 'top top', end: () => '+=' + Math.max(600, $('.ds .track').scrollWidth - innerWidth), scrub: true } });
  fluff($('.fluff'));
}
function fluff(cv) {   // пушинки над кропом кадра
  if (!cv || RM) return; const x = cv.getContext('2d'); const N = 26; const P = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 4, s: .2 + Math.random() * .5, ph: i }));
  const sz = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }; sz(); addEventListener('resize', sz);
  let vis = true; new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(cv);
  g.ticker.add(t => { if (!vis) return; x.clearRect(0, 0, cv.width, cv.height);
    P.forEach(p => { const px = ((p.x + Math.sin(t * p.s + p.ph) * .03) % 1) * cv.width, py = ((p.y - t * .015 * p.s) % 1 + 1) % 1 * cv.height;
      const gr = x.createRadialGradient(px, py, 0, px, py, p.r * 2.5); gr.addColorStop(0, 'rgba(255,240,228,.9)'); gr.addColorStop(1, 'rgba(255,201,168,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px, py, p.r * 2.5, 0, 7); x.fill(); }); });
}

// ---------- afspraak: конфигуратор «Jouw beurt» ----------
function afspraak() {
  const f = $('[data-cfg]'), list = $('[data-tok-l]'), wa = $('[data-wa]'), cp = $('[data-copy]'), err = $('[data-tok-err]'), coin = $('.tok-coin');
  if (!f) return;
  const label = (name) => { const r = f.querySelector(`input[name=${name}]:checked`); return r ? r.nextElementSibling.textContent : ''; };
  const L = D.waL;
  const msg = () => { const lines = [L.intro]; ['dier', 'vacht', 'formaat', 'wens'].forEach(k => { const v = label(k); if (v) lines.push(`${L[k]}: ${v}`); });
    const n = f.elements.naam.value.trim(), o = f.elements.opm.value.trim(); if (n) lines.push(`${L.naam}: ${n}`); if (o) lines.push(`${L.opm}: ${o}`); lines.push(L.end); return lines.join('\n'); };
  const ok = () => !!label('dier') && !!label('vacht');
  const render = (bump) => {
    const rows = []; ['dier', 'vacht', 'formaat', 'wens'].forEach(k => { const v = label(k); if (v) rows.push(`<li><span>${L[k]}</span><b>${v.replace(/[<>&]/g, '')}</b></li>`); });
    const n = f.elements.naam.value.trim(); if (n) rows.push(`<li><span>${L.naam}</span><b>${n.replace(/[<>&"]/g, '')}</b></li>`);
    list.innerHTML = rows.length ? rows.join('') : `<li class="tok-empty">${D.pick}</li>`;
    wa.href = D.wa + '?text=' + encodeURIComponent(msg());
    if (ok()) { err.textContent = ''; $$('.q', f).forEach(q => q.classList.remove('is-err')); }
    if (bump && !RM) { g.fromTo(coin, { rotateY: -14, scale: .97 }, { rotateY: 0, scale: 1, duration: .7, ease: 'back.out(2)' }); const b = coin.getBoundingClientRect(); shed(b.left + b.width / 2, b.top + 30, 4, .8); }
  };
  f.addEventListener('change', () => render(true)); f.addEventListener('input', e => { if (e.target.matches('input:not([type=radio])')) render(false); });
  const guard = e => { if (ok()) return true; e && e.preventDefault(); err.textContent = D.need; ['dier', 'vacht'].forEach(k => { if (!label(k)) f.querySelector(`[data-q=${k}]`).classList.add('is-err'); });
    if (!RM) g.fromTo(coin, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); return false; };
  wa.addEventListener('click', e => { if (guard(e)) wa.href = D.wa + '?text=' + encodeURIComponent(msg()); });
  cp.addEventListener('click', async () => { if (!guard()) return; try { await navigator.clipboard.writeText(msg()); } catch (e) {} cp.querySelector('span').textContent = D.copied; setTimeout(() => cp.querySelector('span').textContent = D.copy, 2200); });
  render(false);
}

// ---------- over ----------
function over() {
  const host = $('.oh-3d'), cv = $('canvas', host);
  import('/assets/js/schaar3d.js').then(m => m.initSchaar({ canvas: cv, onSnip: (x, y) => shed(x, y, 8, 1.2) })).catch(e => { console.info('3D niet beschikbaar:', e.message); host.classList.add('no3d'); });
  const route = $('.sm-route'); if (route && window.DrawSVGPlugin && !RM) g.from(route, { drawSVG: '0%', ease: 'none', scrollTrigger: { trigger: '.smap', start: 'top 80%', end: 'center 45%', scrub: true } });
  const pin = $('.sm-pin'); if (pin && !RM) g.from(pin, { scale: 0, transformOrigin: '50% 50%', duration: .7, ease: 'back.out(2.5)', scrollTrigger: { trigger: '.smap', start: 'center 55%' } });
}
// ---------- reviews: колода ----------
function reviews() {
  countTo($('.rh [data-rnum]'), 4.9, D.lang === 'en' ? '.' : ',');
  const stars = $$('.rh-stars [data-draw]'); if (stars.length && window.DrawSVGPlugin && !RM) g.from(stars, { drawSVG: '0%', duration: 1, stagger: .15, ease: 'power2.inOut', delay: .5 });
  const deck = $('[data-deck]'); if (!deck) return; let cards = $$('.rc', deck); const n = $('[data-deck-n]'), N = cards.length; let idx = 0;
  const lay = (anim = true) => cards.forEach((c, k) => { const d = (k - idx + N) % N; g.to(c, { y: d * 14, x: d * 10, rotate: d === 0 ? 0 : (d % 2 ? 2.5 : -2.5) * Math.min(d, 2), scale: 1 - d * .04, zIndex: N - d, opacity: d > 3 ? 0 : 1, duration: anim && !RM ? .6 : 0, ease: 'back.out(1.4)' }); });
  lay(false);
  const go = dir => { const top = cards[idx]; if (dir > 0 && !RM) { g.to(top, { x: 260, y: -40, rotate: 14, opacity: 0, duration: .35, ease: 'power2.in', onComplete: () => { idx = (idx + 1) % N; lay(); } }); } else { idx = (idx + (dir > 0 ? 1 : N - 1)) % N; lay(); }
    setTimeout(() => n.textContent = String((idx + (dir > 0 && !RM ? 1 : 0)) % N + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0'), dir > 0 && !RM ? 360 : 0); };
  $('[data-deck-next]').addEventListener('click', () => go(1)); $('[data-deck-prev]').addEventListener('click', () => go(-1));
  deck.addEventListener('click', () => go(1));
}
// ---------- contact ----------
function contact() {
  const a = $('.ch-tel [data-scr]'); if (a) setTimeout(() => D.scramble(a, a.textContent), 500);
  const now = $('[data-now]'); if (now) { try { const p = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Amsterdam' }).formatToParts(new Date());
    const wd = p.find(x => x.type === 'weekday').value, h = +p.find(x => x.type === 'hour').value, m = +p.find(x => x.type === 'minute').value; const open = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(wd) && h * 60 + m >= 600 && h * 60 + m < 1080;
    now.textContent = open ? now.dataset.open : now.dataset.closed; now.style.setProperty('--dot', open ? '#4C6B1F' : '#FF8A65'); } catch (e) {} }
  const bars = $$('.hr-bar i'); if (bars.length && !RM) g.from(bars, { scaleX: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: '.hours', start: 'top 80%' } });
}

// ---------- старт ----------
(async function start() {
  if (MOB) $$('[data-horizontal]').forEach(e => e.removeAttribute('data-horizontal'));
  baan(); header(); cursor();
  MK.init({ three: false });
  common();
  if (page === 'home') await home();
  if (page === 'diensten') diensten();
  if (page === 'afspraak') afspraak();
  if (page === 'over') over();
  if (page === 'reviews') reviews();
  if (page === 'contact') contact();
  if (location.hash) { const t = $(location.hash); if (t) setTimeout(() => MK.lenis ? MK.lenis.scrollTo(t, { offset: -70, immediate: true }) : t.scrollIntoView(), 300); }
  addEventListener('load', () => ST.refresh());
})();
