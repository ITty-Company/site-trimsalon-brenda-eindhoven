// Фильм «Een trimbeurt»: 7 кадров комнаты k1–k7 + 6 макро-кадров m1–m6 (Z-Image) + 6 клипов LTX (скраб, H.264 all-intra -g 1). Механика — detos-cafetaria/film.js.
// Глава i: кадр комнаты (медленный наезд) → «кросс-зум» в стол → макро-кадр m_i (ken-burns + дрейф + живой слой: пена, пар, пушинки) → клип c_i,
// в начале которого макро растворяется в комнату с обратным зумом. Клипы готовит _notes/media.py (годные отрезки + растворения по QC).
// Хвост: наезд на стол; поверх уже въезжает секция 3D (CSS: .t3 margin-top -100vh, пушистый край) — пустого экрана нет. reduced-motion — без наездов.
const NK = 7, HOLD = 1.5, TAIL = 1.4, UNITS = NK * HOLD + (NK - 1) + TAIL;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const ANCH = [[.5, .62], [.52, .62], [.42, .62], [.42, .62], [.52, .62], [.5, .62], [.45, .62]];
const TABLE = [[.55, .6], [.55, .6], [.15, .66], [.45, .6], [.5, .6], [.5, .6], [.5, .66]];   // куда «ныряет» кросс-зум (k3 — ванна)
const MDRIFT = [[.45, .55, .55, .5], [.55, .5, .45, .55], [.5, .6, .5, .45], [.4, .5, .55, .5], [.55, .55, .45, .5], [.5, .5, .6, .52]];   // ken-burns: fx0,fy0 → fx1,fy1
const STEAM = [null, null, [.13, .62], null, null, null, null];
const FOHN = [null, null, null, [.41, .62], null, null, null];

export function initFilm(sec, D) {
  const F = D.film || { k: [], c: [], m: [] };
  const mob = matchMedia('(max-width: 760px)').matches, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = sec.querySelector('.film-cv'), ctx = cv.getContext('2d', { alpha: false });
  const caps = [...sec.querySelectorAll('.cap')], chn = sec.querySelector('[data-chn]'), clock = sec.querySelector('[data-clock]'), hint = sec.querySelector('.film-hint');
  const teeth = [...sec.querySelectorAll('.hg')];
  const CLOCK = D.clock || [];
  let dirty = true;
  const mkImg = src => { const im = new Image(); im.decoding = 'async'; im.src = src; im._ok = false; im.onload = () => { im._ok = true; dirty = true; }; return im; };
  const imgs = F.k.map(k => mkImg(mob && k.s ? k.s : k.d));
  const mU = u => mob ? u.replace('.webp', '-m.webp') : u;
  const macros = (F.m || []).map(m => m ? (Array.isArray(m) ? m.map(u => mkImg(mU(u))) : [mkImg(mU(m))]) : null);
  const ready = new Promise(res => { const f = imgs[0]; if (!f) return res(); if (f.complete && f.naturalWidth) return res(); f.addEventListener('load', res); f.addEventListener('error', res); setTimeout(res, 5000); });
  const vids = F.c.map(c => c ? { src: c.mp4, el: null, ok: false } : null);
  function loadClip(i) {
    const v = vids[i]; if (!v || v.el) return;
    const el = v.el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
    el.addEventListener('loadeddata', () => { v.ok = true; dirty = true; });
    el.addEventListener('seeked', () => { dirty = true; });
    el.addEventListener('error', () => { v.ok = false; });
    el.src = v.src; el.load();
  }
  const MOTES = Array.from({ length: mob ? 18 : 34 }, (_, i) => ({ x: ((i * 0.6180339) % 1), y: ((i * 0.38197 + .2) % 1), r: 1.2 + (i % 5) * .7, s: .2 + (i % 7) * .05, ph: i * 1.7 }));
  const BUB = Array.from({ length: 40 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.382 + .1) % 1, r: 2 + (i % 6) * 2.2, ph: i * 2.3 }));
  let dpr = 1, ps = 0, vis = true, last = performance.now(), TS = 0, lastLife = 0, LAST = null;
  function size() { dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.3); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); dirty = true; }
  addEventListener('resize', size); size();
  let MX = 0, MY = 0, mxs = 0, mys = 0;
  if (!mob && !RM) addEventListener('pointermove', e => { MX = e.clientX / innerWidth - .5; MY = e.clientY / innerHeight - .5; }, { passive: true });
  function place(sw, sh, sc, fx, fy) {
    const cw = cv.width, ch = cv.height;
    if (mob) {   // портрет: кадр крупно сверху (под HUD), ниже — «пол» под подписи
      const r0 = Math.max(cw * 2.15 / sw, ch * .62 / sh), r = r0 * sc, dw = sw * r, dh = sh * r;
      return { x: cw / 2 - fx * dw, y: ch * .33 - fy * dh, dw, dh };
    }
    const r0 = Math.max(cw / sw, ch / sh), x0 = (cw - sw * r0) / 2, y0 = (ch - sh * r0) * .6;
    const ax = x0 + fx * sw * r0, ay = y0 + fy * sh * r0, r = r0 * sc;
    return { x: ax - fx * sw * r - mxs * cw * .012, y: ay - fy * sh * r - mys * ch * .01, dw: sw * r, dh: sh * r };
  }
  function shot(src, sw, sh, sc, fx, fy, alpha, keep = true) {
    if (!sw || !sh || alpha <= 0) return;
    const P = place(sw, sh, sc, fx, fy);
    ctx.globalAlpha = alpha; ctx.drawImage(src, P.x, P.y, P.dw, P.dh); ctx.globalAlpha = 1;
    if (keep && (alpha >= .5 || !LAST)) LAST = P;
  }
  function atmos(a) { ctx.globalAlpha = a; const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#f4f2ee'); g.addColorStop(.42, '#eceee9'); g.addColorStop(.43, '#1c58a8'); g.addColorStop(.86, '#164c95'); g.addColorStop(.87, '#d9dbd6'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  function still(i, sc, a, fx, fy) { const im = imgs[i]; if (im && im._ok) shot(im, im.naturalWidth, im.naturalHeight, sc, fx, fy, a); else atmos(a); }
  function macro(i, u, a) {   // u 0..1 — ken-burns по главе; два макро в главе — второе проявляется на середине
    const arr = macros[i]; if (!arr || a <= 0) return false;
    const d = MDRIFT[i] || [.5, .5, .5, .5], e = RM ? 0 : u;
    const one = (im, al, k) => { if (!im || !im._ok || al <= 0) return; shot(im, im.naturalWidth, im.naturalHeight, 1.12 - .08 * e + k * .03, lerp(d[0], d[2], e), lerp(d[1], d[3], e), al, false); };
    one(arr[0], a, 0);
    if (arr[1]) one(arr[1], a * ss((u - .38) / .14), 1);
    return true;
  }
  const PUSH = .06;
  function seg(p) {
    let u = clamp(p) * UNITS;
    for (let i = 0; i < NK; i++) {
      if (u <= HOLD) return { i, t: 0, hold: true, h: u / HOLD };
      u -= HOLD;
      if (i < NK - 1) { if (u <= 1) return { i, t: u, hold: false }; u -= 1; }
    }
    return { i: NK - 1, tail: clamp(u / TAIL), hold: true, h: 1 };
  }
  const W = (i, j, mix, arr) => lerp(arr[i] || 0, arr[j] || 0, mix);
  function plume(pt, amt, horiz, base) {
    if (!pt || amt <= .02) return;
    const { x, y, dw, dh } = base, sx = x + pt[0] * dw, sy = y + pt[1] * dh, sc = dw / 1500;
    ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,255,255,.7)'; ctx.shadowBlur = 14 * sc;
    for (let k = 0; k < 3; k++) {
      const ph = TS * .7 + k * 2.1; ctx.strokeStyle = horiz ? `rgba(255,220,190,${(amt * .2 * (.6 + .4 * Math.sin(ph))).toFixed(3)})` : `rgba(255,255,255,${(amt * .24 * (.6 + .4 * Math.sin(ph))).toFixed(3)})`; ctx.lineWidth = 10 * sc; ctx.beginPath();
      for (let q = 0; q <= 14; q++) { const u = q / 14, w = Math.sin(u * 5 + ph) * 14 * sc * u; const px = horiz ? sx + u * 170 * sc : sx + (k - 1) * 12 * sc + w, py = horiz ? sy + (k - 1) * 10 * sc + w : sy - u * 160 * sc; q ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  function life(i, j, mix, tsec, mAmt = 0, mi = -1) {
    if (!LAST || RM) return;
    const { x, y, dw, dh } = LAST;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const day = W(i, j, mix, [.7, 1, 1, 1, 1, 1.2, .35]) * (1 + mAmt * .6) * (1 + (1 - mAmt) * .8);
    // комната: косой луч из окна, в нём пылинки (дёшево — 1 полигон с градиентом)
    const rb = (1 - mAmt) * W(i, j, mix, [.8, 1, .9, 1, 1, .7, .25]);
    if (rb > .03) { const x0 = x + dw * .93, sway = Math.sin(tsec * .3) * dw * .01; const gr = ctx.createLinearGradient(x0, y, x0 - dw * .45, y + dh * .8);
      gr.addColorStop(0, `rgba(255,244,226,${(.16 * rb).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,244,226,0)'); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(x0, y + dh * .05); ctx.lineTo(x0 + dw * .05, y + dh * .2); ctx.lineTo(x0 - dw * .38 + sway, y + dh * .95); ctx.lineTo(x0 - dw * .55 + sway, y + dh * .9); ctx.closePath(); ctx.fill(); }
    for (const m of MOTES) {
      const px = x + dw * (mAmt > .5 ? .05 + .9 * ((m.x + tsec * .01 * m.s) % 1) : .5 + .45 * ((m.x + tsec * .006 * m.s) % 1)), py = y + dh * (.15 + .6 * ((m.y + Math.sin(tsec * m.s + m.ph) * .02 + tsec * .004 * m.s) % 1));
      const a = day * (.25 + .25 * Math.sin(tsec * 1.3 + m.ph)), r = m.r * dw / 1400 * (1 + mAmt * 1.5);
      const g = ctx.createRadialGradient(px, py, 0, px, py, r * 3); g.addColorStop(0, `rgba(255,236,220,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(255,236,220,0)');
      ctx.fillStyle = g; ctx.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
    }
    const gold = W(i, j, mix, [0, 0, 0, 0, .35, 1, 0]) * (1 - mAmt * .5);
    if (gold > .02) for (let k = 0; k < 5; k++) {
      const x0 = x + dw * (.97 - k * .045), a = .08 * gold * (1 - k * .14) * (.85 + .15 * Math.sin(tsec * .5 + k));
      const gr = ctx.createLinearGradient(x0, 0, x0 - dw * .6, 0); gr.addColorStop(0, `rgba(255,186,120,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,186,120,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, y + dh * .08); ctx.lineTo(x0 - dw * .62, y + dh * (.42 + k * .04)); ctx.lineTo(x0 - dw * .62, y + dh * (.47 + k * .04)); ctx.lineTo(x0, y + dh * .16); ctx.closePath(); ctx.fill();
    }
    const eve = W(i, j, mix, [0, 0, 0, 0, 0, 0, 1]);
    if (eve > .02) { const cx = x + dw * .88, cy = y + dh * .45, R = dw * .3; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, `rgba(90,140,230,${(.18 * eve * (.9 + .1 * Math.sin(tsec))).toFixed(3)})`); g.addColorStop(1, 'rgba(90,140,230,0)'); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); }
    const room = 1 - mAmt;
    const fa = k => (i === j ? (i === k ? 1 : 0) : mix < .5 ? (k === i ? 1 - ss(mix * 2) : 0) : (k === j ? ss(mix * 2 - 1) : 0));
    plume(STEAM[2], fa(2) * room, false, LAST); plume(FOHN[3], fa(3) * room, true, LAST);
    // макро: пена «дышит» пузырями (m3), тёплый поток (m4), пар
    if (mAmt > .02 && mi === 2) BUB.forEach(b => { const px = x + dw * (.15 + .7 * b.x), py = y + dh * (.3 + .55 * ((b.y - tsec * .02 * (1 + b.r / 10)) % 1 + 1) % 1), r = b.r * dw / 1400 * 2;
      ctx.strokeStyle = `rgba(255,255,255,${(mAmt * .35 * (.6 + .4 * Math.sin(tsec * 2 + b.ph))).toFixed(3)})`; ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.3); ctx.stroke(); });
    if (mAmt > .02 && (mi === 2 || mi === 3)) plume([mi === 3 ? .25 : .6, .5], mAmt, mi === 3, { x, y, dw, dh });
    ctx.restore();
  }
  function warm(i, h, amt) {   // световой сдвиг в комнате: тёплое пятно солнца ползёт по стене, по краям — мягкая тень
    if (!LAST || RM || amt <= .02) return; const { x, y, dw, dh } = LAST;
    const cx = x + dw * (.75 - .35 * h), cy = y + dh * (.3 + .1 * h), R = dw * .35;
    ctx.save(); ctx.globalCompositeOperation = 'soft-light';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, `rgba(255,190,130,${(.55 * amt).toFixed(3)})`); g.addColorStop(1, 'rgba(255,190,130,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.globalCompositeOperation = 'multiply'; const v = ctx.createLinearGradient(x, 0, x + dw, 0); v.addColorStop(0, `rgba(200,190,180,${(.35 * amt).toFixed(3)})`); v.addColorStop(.3, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = v; ctx.fillRect(x, y, dw, dh); ctx.restore();
  }
  function bgMob() { const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#f1f1ec'); g.addColorStop(.5, '#e4e5df'); g.addColorStop(1, '#eceee9'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
  function edgesMob() { if (!LAST) return; const { y, dh } = LAST, e = 90 * dpr;
    const g = ctx.createLinearGradient(0, y + dh - e, 0, y + dh); g.addColorStop(0, 'rgba(228,229,223,0)'); g.addColorStop(1, 'rgba(228,229,223,1)'); ctx.fillStyle = g; ctx.fillRect(0, y + dh - e, cv.width, e + 2); }
  function draw(p) { const s = draw0(p); if (mob) edgesMob(); return s; }
  function draw0(p) {
    const s = seg(p);
    if (mob) bgMob(); else { ctx.fillStyle = '#eceee9'; ctx.fillRect(0, 0, cv.width, cv.height); }
    if (s.hold) {
      const [fx, fy] = ANCH[s.i];
      if (s.tail != null) {
        const z = RM ? 0 : ss(s.tail);
        still(6, 1 + PUSH + z * 1.6, 1, lerp(fx, TABLE[6][0], ss(s.tail * 1.4)), lerp(fy, TABLE[6][1], ss(s.tail * 1.4)));
        life(6, 6, 0, TS); return s;
      }
      const h = s.h, hasM = macros[s.i] && macros[s.i][0]._ok;
      if (!hasM) { still(s.i, 1 + (RM ? 0 : PUSH * ss(h)), 1, fx, fy); warm(s.i, h, 1); life(s.i, s.i, 0, TS); return s; }
      // комната → кросс-зум в стол → макро
      const zt = ss((h - .1) / .18), T = TABLE[s.i];
      still(s.i, 1 + (RM ? 0 : PUSH * ss(h / .1) + zt * .9), 1, lerp(fx, T[0], zt), lerp(fy, T[1], zt));
      warm(s.i, h, 1 - zt);
      const ma = RM ? (h > .2 ? 1 : 0) : ss((h - .16) / .12);
      if (ma > 0) { macro(s.i, clamp((h - .16) / .84), ma); }
      life(s.i, s.i, 0, TS, ma, s.i); s.mAmt = ma; return s;
    }
    loadClip(s.i); loadClip(s.i + 1);
    const v = vids[s.i], t = s.t, i = s.i;
    const fx = lerp(ANCH[i][0], ANCH[i + 1][0], ss(t)), fy = lerp(ANCH[i][1], ANCH[i + 1][1], ss(t));
    const back = RM ? 0 : (1 - ss(t / .22)) * .35;   // обратный зум из макро в комнату
    const sc = 1 + back + (RM ? 0 : PUSH * (1 - Math.sin(Math.PI * t) * .4) + .07 * ss(t));
    const T = TABLE[i], bx = lerp(fx, T[0], back / .35 * .8) + (RM ? 0 : .035 * (ss(t) - .5)), by = lerp(fy, T[1], back / .35 * .8) - (RM ? 0 : .015 * ss(t));
    if (v && v.ok && v.el && v.el.duration) {
      const target = t * (v.el.duration - .05);
      if (!v.el.seeking && Math.abs(v.el.currentTime - target) > 1 / 60) { try { v.el.currentTime = target; } catch (e) {} }
      shot(v.el, v.el.videoWidth, v.el.videoHeight, sc, bx, by, 1);
      const a0 = 1 - ss(t / .12), a1 = ss((t - .88) / .12);
      if (a0 > 0) still(i, sc, a0, bx, by);
      if (a1 > 0) still(i + 1, sc, a1, bx, by);
    } else { still(i, sc, 1, bx, by); const a = ss((t - .2) / .6); if (a > 0) still(i + 1, sc, a, bx, by); }
    const mo = 1 - ss(t / .2);
    if (mo > 0) macro(i, 1, mo);
    life(i, i + 1, t, TS, mo, i);
    return s;
  }
  let cur = -1;
  function chapter(i) {
    if (i === cur) return;
    caps.forEach((c, k) => { if (k !== i && c.classList.contains('is-on')) { c.classList.remove('is-on'); D.untrim && D.untrim(c.querySelector('.cap-h')); } });
    const next = caps[i]; if (next) { next.classList.add('is-on'); if (cur >= 0) D.trim && D.trim(next.querySelector('.cap-h'), .15); }
    if (chn) chn.textContent = String(i + 1).padStart(2, '0');
    teeth.forEach((e, k) => e.classList.toggle('on', k <= i));
    if (clock && CLOCK[i]) { clock.textContent = CLOCK[i]; if (window.gsap && !RM) gsap.fromTo(clock, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: 'power3.out', overwrite: true }); }
    cur = i;
  }
  const chIdx = s => s.tail != null ? 6 : s.hold ? s.i : (s.t >= .5 ? s.i + 1 : s.i);
  function hud(p, s) {
    chapter(chIdx(s));
    if (hint) hint.style.opacity = p > .015 ? 0 : 1;
    sec.classList.toggle('is-macro', !!s.mAmt && s.mAmt > .5); sec.dataset.ch = chIdx(s) + 1;
  }
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) loadClip(0); }, { rootMargin: '100% 0px' }).observe(sec);
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  const QP = new URLSearchParams(location.search), FP = QP.get('fp'), REC = QP.has('rec');
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
    if (!vis || document.hidden) return;
    const p = FP != null ? +FP : progress();
    const k = RM || REC ? 1 : 1 - Math.exp(-9 * dt), np = ps + (p - ps) * k;
    TS = now / 1000; mxs += (MX - mxs) * .06; mys += (MY - mys) * .06;
    const moving = Math.abs(np - ps) > 1e-5 || dirty;
    if (moving || (!RM && now - lastLife > 33)) { lastLife = now; ps = Math.abs(p - np) < 1e-4 ? p : np; const s = draw(ps); hud(ps, s); dirty = false; }
  }
  requestAnimationFrame(loop);
  return { ready, get p() { return ps; } };
}
