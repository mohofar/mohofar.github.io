/* App shell: language, helpers, storage, passport, hip loader, shared WebGL renderer, room scaffolding, router. */
(function () {
  'use strict';
  const S = window.SITE, Geo = window.Geo;
  const Lab = window.Lab = { S, Geo, views: {}, rooms: {}, contactTopic: null };
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Object.assign(Lab, { $, $$, esc });

  /* ---------- language: Dutch first, English on request ---------- */
  function readLang() {
    let l = null;
    try { l = window.localStorage.getItem('mh-lang'); } catch (e) { /* storage blocked */ }
    if (!l) { const m = /mh-lang=(nl|en)/.exec(window.name || ''); if (m) l = m[1]; }
    return l === 'en' ? 'en' : 'nl';
  }
  function overlay(t, o) {
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (Array.isArray(v) && Array.isArray(t[k])) {
        v.forEach((item, i) => {
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            const tgt = item.id !== undefined ? t[k].find((x) => x && x.id === item.id) : t[k][i];
            if (tgt) overlay(tgt, item);
          } else if (typeof item === 'string') t[k][i] = item;
        });
      } else if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object') overlay(t[k], v);
      else t[k] = v;
    }
  }
  Lab.lang = readLang();
  if (Lab.lang === 'nl' && window.SITE_NL) overlay(S, window.SITE_NL);
  document.documentElement.lang = Lab.lang;
  Lab.L = (en, nl) => (Lab.lang === 'nl' && nl != null ? nl : en);
  const L = Lab.L;
  Lab.setLang = function (l) {
    try { window.localStorage.setItem('mh-lang', l); } catch (e) { /* fall back to window.name */ }
    window.name = (window.name || '').replace(/mh-lang=(nl|en);?/g, '') + 'mh-lang=' + l + ';';
    location.reload();
  };
  const WORDS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const WORDS_NL = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
  Lab.word = (n) => L(WORDS_EN[n] || String(n), WORDS_NL[n] || String(n));

  Lab.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  Lab.narrow = () => window.innerWidth < 760;
  Lab.AGES = [1, 8, 12, 16];
  Lab.N = S.routes.length;
  Lab.routeById = (id) => S.routes.find((r) => r.id === id);
  Lab.fmt = (v, d) => Number(v).toLocaleString(Lab.lang === 'nl' ? 'nl-NL' : 'en-GB', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  Lab.num = (v, d) => Lab.fmt(v, d);
  Lab.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  Lab.smooth = (a, b, x) => { const t = Lab.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- per-viewer storage (optional; the site works without it) ---------- */
  Lab.store = {
    get(k, d) { try { const v = window.localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: keep going */ } }
  };

  /* ---------- toast ---------- */
  let toastTimer = 0;
  Lab.toast = function (html, ms) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = html; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || 5600);
  };

  /* ---------- passport: which room challenges this visitor has solved ---------- */
  Lab.passport = {
    solved: new Set(Lab.store.get('mh-lab-passport', [])),
    has(id) { return this.solved.has(id); },
    mark(id) {
      if (this.solved.has(id)) return;
      this.solved.add(id);
      Lab.store.set('mh-lab-passport', Array.from(this.solved));
      this.render();
      const n = this.solved.size, r = Lab.routeById(id), N = Lab.N;
      if (n >= N) Lab.toast(L(`All ${Lab.word(N)} rooms solved. You have seen the whole lab. <a href="#contact">Get in touch →</a>`, `Alle ${Lab.word(N)} kamers opgelost. Je hebt het hele lab gezien. <a href="#contact">Neem contact op →</a>`), 9000);
      else Lab.toast(L(`Room ${r.n} solved · ${n} of ${N}. <a href="#network">Pick the next room →</a>`, `Kamer ${r.n} opgelost · ${n} van ${N}. <a href="#network">Kies de volgende kamer →</a>`));
      if (Lab.onPassport) Lab.onPassport();
    },
    render() {
      const box = $('#passport');
      if (!box) return;
      const n = this.solved.size, N = S.routes.length;
      box.innerHTML = `<span class="lbl">${L('rooms', 'kamers')}</span><span class="dots">` + S.routes.map((r) => {
        const d = this.solved.has(r.id);
        return `<a href="#${r.id}" class="${d ? 'done' : ''}" title="${r.n} ${esc(r.name)}${d ? L(' · solved', ' · opgelost') : ''}" aria-label="${L('Room', 'Kamer')} ${r.n} ${esc(r.name)}${d ? L(', solved', ', opgelost') : ''}"></a>`;
      }).join('') + `</span><a class="sum${n ? ' done' : ''}" href="#network" aria-label="${L(`${n} of ${N} rooms solved`, `${n} van ${N} kamers opgelost`)}"><i aria-hidden="true"></i>${n}/${N}</a>`;
    }
  };

  /* ---------- public CT hips (TCIA Pediatric-CT-SEG, CC BY 4.0) ---------- */
  const hips = {};
  function b64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  Lab.loadHip = function (age) {
    if (!hips[age]) {
      hips[age] = fetch(`mesh/hip_${age}y.json`).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((d) => {
        const parts = {};
        for (const p of d.parts) {
          const pos = new Float32Array(b64(p.pos));
          const raw = p.idx_type === 'uint16' ? new Uint16Array(b64(p.idx)) : new Uint32Array(b64(p.idx));
          const idx = new Uint32Array(raw.length);
          for (let t = 0; t < raw.length; t += 3) { idx[t] = raw[t]; idx[t + 1] = raw[t + 2]; idx[t + 2] = raw[t + 1]; } // outward winding
          parts[p.name] = { pos, idx, n: pos.length / 3 };
        }
        const all = new Float32Array(parts.femur.pos.length + parts.pelvis.pos.length);
        all.set(parts.femur.pos); all.set(parts.pelvis.pos, parts.femur.pos.length);
        return { age, parts, bb: Geo.bbox(all), tris: (parts.femur.idx.length + parts.pelvis.idx.length) / 3 };
      });
      hips[age].catch(() => { delete hips[age]; });
    }
    return hips[age];
  };
  Lab.heads = (hip) => hip._heads || (hip._heads = Geo.femoralHeads(hip.parts.femur, hip.parts.pelvis));

  /* ---------- one WebGL renderer, moved between views ---------- */
  const GL = Lab.gl = { ok: false, renderer: null, canvas: null, active: null, host: null, w: 1, h: 1, visible: true };
  try {
    if (typeof THREE === 'undefined') throw new Error('three.js missing');
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    r.localClippingEnabled = true;
    GL.renderer = r; GL.canvas = r.domElement; GL.ok = true;
    GL.canvas.setAttribute('role', 'img');
  } catch (e) { GL.ok = false; }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => GL.resize()) : null;
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((ents) => { GL.visible = ents[ents.length - 1].isIntersecting; }) : null;
  GL.mount = function (host, ctrl, label) {
    if (!GL.ok) return false;
    if (GL.active && GL.active !== ctrl && GL.active.detach) GL.active.detach();
    if (GL.host && ro) { ro.unobserve(GL.host); io.unobserve(GL.host); }
    GL.host = host; GL.active = ctrl; GL.visible = true;
    host.appendChild(GL.canvas);
    GL.canvas.setAttribute('aria-label', label || '3D');
    if (ro) { ro.observe(host); io.observe(host); }
    GL.resize();
    return true;
  };
  GL.release = function (ctrl) { if (GL.active === ctrl) GL.active = null; };
  GL.resize = function () {
    if (!GL.host || !GL.ok) return;
    const w = Math.max(1, GL.host.clientWidth), h = Math.max(1, GL.host.clientHeight);
    GL.w = w; GL.h = h;
    GL.renderer.setSize(w, h, false);
    if (GL.active && GL.active.resize) GL.active.resize(w, h);
  };
  window.addEventListener('resize', () => GL.resize());
  function tick(t) {
    requestAnimationFrame(tick);
    const c = GL.active;
    if (!c || !GL.visible || document.hidden) return;
    try { c.frame(t); } catch (e) { console.error(e); GL.active = null; }
  }
  if (GL.ok) requestAnimationFrame(tick);

  /* ---------- three.js helpers ---------- */
  Lab.makeScene = function () {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(32, 1, 1, 8000);
    cam.position.set(240, 150, 700);
    scene.add(new THREE.HemisphereLight(0xEEF1F7, 0x142B6F, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(0.5, 1, 0.6);
    cam.add(key);
    scene.add(cam);
    return { scene, cam };
  };
  Lab.geom = function (pos, idx, colors) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (idx) g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (colors) g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (idx) g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };
  Lab.frameCam = function (cam, controls, bb, dirVec, fill) {
    const c = new THREE.Vector3((bb.min[0] + bb.max[0]) / 2, (bb.min[1] + bb.max[1]) / 2, (bb.min[2] + bb.max[2]) / 2);
    const r = Math.hypot(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]) / 2;
    const vf = THREE.MathUtils.degToRad(cam.fov) / 2, hf = Math.atan(Math.tan(vf) * cam.aspect);
    const d = r / Math.sin(Math.min(vf, hf)) * (fill || 0.92);
    const dir = new THREE.Vector3().fromArray(dirVec || [0.32, 0.2, 1]).normalize();
    cam.position.copy(c).addScaledVector(dir, d);
    cam.near = Math.max(1, d - r * 3); cam.far = d + r * 6; cam.updateProjectionMatrix();
    if (controls) { controls.target.copy(c); controls.update(); }
    return c;
  };
  Lab.orbit = function (cam) {
    const c = new THREE.OrbitControls(cam, GL.canvas);
    c.enableDamping = !Lab.reduced; c.dampingFactor = 0.08; c.rotateSpeed = 0.8; c.zoomSpeed = 0.8; c.panSpeed = 0.6;
    c.minDistance = 90; c.maxDistance = 2600;
    return c;
  };
  Lab.onClick = function (el, cb) {
    let x0 = 0, y0 = 0, t0 = 0, down = false;
    const dn = (e) => { down = true; x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); };
    const up = (e) => { if (down && Math.hypot(e.clientX - x0, e.clientY - y0) < 6 && performance.now() - t0 < 700) cb(e); down = false; };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointerup', up); };
  };
  Lab.ndc = function (e, el) {
    const r = el.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  Lab.Labels = function (host) { this.host = host; this.items = []; this.v = new THREE.Vector3(); };
  Lab.Labels.prototype.add = function (pos, html, cls) {
    const el = document.createElement('div');
    el.className = 'lbl3' + (cls ? ' ' + cls : ''); el.innerHTML = html;
    this.host.appendChild(el);
    const it = { pos: pos.clone(), el };
    this.items.push(it);
    return it;
  };
  Lab.Labels.prototype.clear = function () { this.items.forEach((i) => i.el.remove()); this.items = []; };
  Lab.Labels.prototype.update = function (cam, w, h) {
    for (const it of this.items) {
      this.v.copy(it.pos).project(cam);
      const vis = this.v.z < 1 && this.v.z > -1;
      it.el.style.display = vis ? '' : 'none';
      it.el.style.left = ((this.v.x + 1) / 2 * w) + 'px';
      it.el.style.top = ((1 - this.v.y) / 2 * h) + 'px';
    }
  };
  Lab.animate = function (ms, step, done) {
    if (Lab.reduced) { step(1); if (done) done(); return; }
    const t0 = performance.now();
    const f = (t) => { const u = Math.min(1, (t - t0) / ms), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; step(e); if (u < 1) requestAnimationFrame(f); else if (done) done(); };
    requestAnimationFrame(f);
  };

  /* ---------- form controls ---------- */
  let uid = 0;
  Lab.ui = {
    slider(o) {
      const row = document.createElement('div'), id = o.id || 'sl' + (++uid);
      row.className = 'row';
      row.innerHTML = `<label for="${id}">${esc(o.label)}</label><input type="range" id="${id}" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.value}"><span class="v"></span>`;
      const inp = row.querySelector('input'), out = row.querySelector('.v');
      const paint = () => { const p = (inp.value - inp.min) / ((inp.max - inp.min) || 1) * 100; inp.style.setProperty('--fill', p + '%'); out.textContent = o.fmt ? o.fmt(+inp.value) : inp.value; };
      inp.addEventListener('input', () => { paint(); if (o.onInput) o.onInput(+inp.value); });
      paint();
      return { el: row, input: inp, set(v, fire) { inp.value = v; paint(); if (fire && o.onInput) o.onInput(+inp.value); }, get value() { return +inp.value; }, range(min, max) { inp.min = min; inp.max = max; paint(); } };
    },
    seg(o) {
      const wrap = document.createElement('div');
      wrap.className = 'seg-row';
      wrap.innerHTML = `<span>${esc(o.label)}</span><div class="seg" role="group" aria-label="${esc(o.label)}">${o.options.map(([v, l]) => `<button type="button" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
      const btns = Array.from(wrap.querySelectorAll('button'));
      let val = String(o.value);
      const paint = () => btns.forEach((b) => { const on = b.dataset.v === val; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      btns.forEach((b) => b.addEventListener('click', () => { val = b.dataset.v; paint(); if (o.onChange) o.onChange(val); }));
      paint();
      return { el: wrap, set(v, fire) { val = String(v); paint(); if (fire && o.onChange) o.onChange(val); }, get value() { return val; } };
    },
    toggle(o) {
      const l = document.createElement('label');
      l.className = 'tog';
      l.innerHTML = `<input type="checkbox" ${o.value ? 'checked' : ''}><span>${esc(o.label)}</span>`;
      const i = l.querySelector('input');
      i.addEventListener('change', () => { if (o.onChange) o.onChange(i.checked); });
      return { el: l, set(v) { i.checked = !!v; }, get value() { return i.checked; } };
    },
    h(text) { const d = document.createElement('p'); d.className = 'ctl-h'; d.textContent = text; return d; },
    btn(text, cls, onClick) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = text; b.addEventListener('click', onClick); return b; },
    div(cls, html) { const d = document.createElement('div'); if (cls) d.className = cls; if (html) d.innerHTML = html; return d; }
  };

  /* ---------- the small network used as a "you are here" map in each room ---------- */
  Lab.miniNet = function (activeId) {
    const n = Lab.N, xs = [10, 42, 78, 110];
    const lay = [[16, 33, 50], [10, 26, 42, 58], Array.from({ length: n }, (_, i) => 6 + i * (58 / (n - 1))), [34]];
    let s = '';
    for (let l = 0; l < 3; l++) for (const a of lay[l]) for (const b of lay[l + 1]) s += `<path d="M${xs[l]} ${a} L${xs[l + 1]} ${b}" stroke="#C7CFE0" stroke-width=".8"/>`;
    const ai = S.routes.findIndex((r) => r.id === activeId);
    if (ai >= 0) {
      const y = lay[2][ai];
      for (const b of lay[1]) s += `<path d="M${xs[1]} ${b} L${xs[2]} ${y}" stroke="#2E57D6" stroke-width="1.3"/>`;
      s += `<path d="M${xs[2]} ${y} L${xs[3]} 34" stroke="#2E57D6" stroke-width="1.8"/>`;
    }
    lay.forEach((ys, l) => ys.forEach((y, i) => {
      const on = l === 2 && i === ai, r = l === 3 ? 6 : l === 2 ? (on ? 5 : 3.2) : 3;
      s += `<circle cx="${xs[l]}" cy="${y}" r="${r}" fill="${on || l === 3 ? '#142B6F' : l === 2 ? '#2E57D6' : '#EEF1F7'}" stroke="#142B6F" stroke-width="1.2"/>`;
    }));
    return `<svg class="mini" viewBox="0 0 120 68" role="img" aria-label="${L('Map of the network; this is room', 'Kaart van het netwerk; dit is kamer')} ${esc((Lab.routeById(activeId) || {}).n || '')}">${s}</svg>`;
  };

  /* ---------- a room: instrument on the left, the story on the right ---------- */
  Lab.roomShell = function (r, flat) {
    const sec = document.getElementById('v-' + r.id);
    const n = Lab.N, i = S.routes.indexOf(r), prev = S.routes[(i + n - 1) % n], next = S.routes[(i + 1) % n];
    sec.innerHTML = `
      <div class="inst${flat ? ' flat' : ''}">
        <div class="hud hud-tl"><span class="hk">${r.n} · ${esc(r.field)}</span><span>${esc(r.inst)}</span></div>
        <div class="hud hud-bl">${esc(r.hint)}</div>
        <div class="hud hud-br" data-spec></div>
        <div class="inst-msg" data-msg>${L('Loading the public CT hip…', 'De publieke CT-heup wordt geladen…')}</div>
      </div>
      <aside class="notes" aria-label="${esc(r.name)}">
        <div class="notes-top">
          <div><div class="big"><span class="n">${r.n}</span><h1 class="t" tabindex="-1">${esc(r.name)}</h1></div><p class="fieldtag">${L('For', 'Voor')} ${esc(r.fieldShort)}</p></div>
          ${Lab.miniNet(r.id)}
        </div>
        <nav class="stepper" aria-label="${L('Steps in this room', 'Stappen in deze kamer')}">
          <button type="button" data-go="1" class="on">1 · ${L('Problem', 'Probleem')}</button><button type="button" data-go="2">2 · ${L('Try it', 'Probeer')}</button><button type="button" data-go="3">3 · ${L('Evidence', 'Bewijs')}</button><button type="button" data-go="4">4 · ${L('For your team', 'Voor je team')}</button>
        </nav>
        <section class="step" data-step="1">
          <h2 class="step-h"><span>1</span>${L('The problem', 'Het probleem')}</h2>
          <p class="hook">${esc(r.hook)}</p>
          <p>${esc(r.does)}</p>
          <div><button type="button" class="btn" data-go="2">${L('Try it →', 'Probeer het →')}</button></div>
        </section>
        <section class="step" data-step="2">
          <h2 class="step-h"><span>2</span>${L('Try it', 'Probeer het')}</h2>
          <div class="challenge" data-challenge>
            <div class="ch-top"><span class="ch-k">${L('Challenge', 'Uitdaging')}</span><span class="ch-state" data-state>${L('Open', 'Open')}</span></div>
            <h3>${esc(r.challenge.title)}</h3>
            <p>${esc(r.challenge.text)}</p>
            <p class="ch-live" data-live aria-live="polite"></p>
            <div class="ch-actions" data-actions></div>
            <p class="ch-win" data-win hidden>${esc(r.challenge.win)}</p>
          </div>
          <div class="ctl" data-ctl></div>
        </section>
        <section class="step" data-step="3">
          <h2 class="step-h"><span>3</span>${L('Evidence', 'Bewijs')}</h2>
          <ul class="ev">${r.evidence.map((e) => `<li><span class="kk">${esc(e.k)}</span><span class="tt">${esc(e.t)}<span class="ss">${esc(e.s)}</span></span></li>`).join('')}</ul>
        </section>
        <section class="step" data-step="4">
          <h2 class="step-h"><span>4</span>${L('What I would bring to your team', 'Wat ik je team zou brengen')}</h2>
          <ul class="bring">${r.bring.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          <div class="cta"><a class="btn" href="#contact" data-topic="${r.id}">${L('Talk to me about', 'Praat met me over')} ${esc(r.fieldShort)}</a><a class="btn ghost" href="#${next.id}">${L('Next', 'Volgende')}: ${next.n} ${esc(next.name)} →</a></div>
        </section>
        <div class="pager"><a href="#${prev.id}">← ${prev.n} ${esc(prev.name)}</a><a href="#network">${L('The network', 'Het netwerk')}</a><a href="#${next.id}">${next.n} ${esc(next.name)} →</a></div>
      </aside>`;
    const notes = $('.notes', sec), steps = $$('.step', sec), stepBtns = $$('.stepper button', sec);
    const goStep = (k) => {
      const s = steps[k - 1];
      if (!s) return;
      if (Lab.narrow()) s.scrollIntoView({ behavior: Lab.reduced ? 'auto' : 'smooth', block: 'start' });
      else notes.scrollTo({ top: s.offsetTop - 70, behavior: Lab.reduced ? 'auto' : 'smooth' });
    };
    $$('[data-go]', sec).forEach((b) => b.addEventListener('click', () => goStep(+b.dataset.go)));
    if (typeof IntersectionObserver !== 'undefined') {
      const spy = new IntersectionObserver((ents) => {
        ents.forEach((e) => { if (e.isIntersecting) stepBtns.forEach((b) => b.classList.toggle('on', b.dataset.go === e.target.dataset.step)); });
      }, { root: Lab.narrow() ? null : notes, rootMargin: '-15% 0px -70% 0px' });
      steps.forEach((s) => spy.observe(s));
    }
    const msgEl = $('[data-msg]', sec);
    return {
      sec, notes, inst: $('.inst', sec), panel: $('[data-ctl]', sec), spec: $('[data-spec]', sec), box: $('[data-challenge]', sec), actions: $('[data-actions]', sec),
      msg(t) { msgEl.textContent = t || ''; msgEl.hidden = !t; }
    };
  };

  Lab.challenge = function (r, box) {
    const live = $('[data-live]', box), state = $('[data-state]', box), win = $('[data-win]', box);
    const api = {
      done: false,
      live(t) { live.textContent = t; },
      win() {
        if (api.done) return;
        api.done = true;
        box.classList.add('won'); state.textContent = L('Solved', 'Opgelost'); win.hidden = false;
        Lab.passport.mark(r.id);
      }
    };
    if (Lab.passport.has(r.id)) { box.classList.add('won'); state.textContent = L('Solved before', 'Eerder opgelost'); win.hidden = false; }
    return api;
  };

  /* makeRoom: wires a room spec into a view. Rooms with spec.noGL draw their own 2D instrument. */
  Lab.makeRoom = function (id, spec) {
    const r = Lab.routeById(id);
    const ctx = { r, built: false, w: 1, h: 1, target: (typeof THREE !== 'undefined' ? new THREE.Vector3(0, -10, 0) : null), controls: null, framed: false };
    const ctl = {
      attach() { ctx.controls = Lab.orbit(ctx.cam); ctx.controls.target.copy(ctx.target); ctx.controls.update(); if (spec.attach) spec.attach(ctx); },
      detach() { if (ctx.controls) { ctx.target.copy(ctx.controls.target); ctx.controls.dispose(); ctx.controls = null; } if (spec.detach) spec.detach(ctx); },
      resize(w, h) { ctx.w = w; ctx.h = h; ctx.cam.aspect = w / h; ctx.cam.updateProjectionMatrix(); if (spec.resize) spec.resize(ctx, w, h); },
      frame(t) { if (ctx.controls) ctx.controls.update(); if (spec.frame) spec.frame(ctx, t); else GL.renderer.render(ctx.scene, ctx.cam); ctx.labels.update(ctx.cam, ctx.w, ctx.h); }
    };
    ctx.glc = ctl;
    Lab.views[id] = {
      el: document.getElementById('v-' + id),
      title: `${r.n} ${r.name}`,
      enter() {
        if (!ctx.built) {
          Object.assign(ctx, Lab.roomShell(r, spec.noGL));
          if (!spec.noGL && GL.ok) {
            const sc = Lab.makeScene();
            ctx.scene = sc.scene; ctx.cam = sc.cam;
            ctx.labels = new Lab.Labels(ctx.inst);
          }
          ctx.ch = Lab.challenge(r, ctx.box);
          if (spec.noGL || GL.ok) spec.setup(ctx);
          ctx.built = true;
        }
        if (spec.noGL) { ctx.msg(''); if (spec.enter) spec.enter(ctx); return; }
        if (!GL.ok) { ctx.msg(L('This instrument needs WebGL, which is turned off in this browser. Everything in the notes still works.', 'Dit instrument heeft WebGL nodig, en dat staat uit in deze browser. Alles in de notities werkt wel.')); return; }
        GL.mount(ctx.inst, ctl, r.inst);
        ctl.attach();
        if (spec.enter) spec.enter(ctx);
      },
      exit() {
        if (spec.noGL) { if (spec.exit) spec.exit(ctx); return; }
        ctl.detach();
        GL.release(ctl);
        if (spec.exit) spec.exit(ctx);
      }
    };
    Lab.rooms[id] = ctx;
    return ctx;
  };

  /* ---------- header and router ---------- */
  const NAV = () => [['network', L('network', 'netwerk')], ['path', L('path', 'pad')], ['questions', L('questions', 'vragen')], ['building', L('building', 'in aanbouw')],
    ['toolbox', 'toolbox'], ['papers', L('papers', 'publicaties')], ['podcast', 'podcast'], ['contact', 'contact']];
  Lab.buildHeader = function () {
    const hdr = $('#hdr');
    hdr.innerHTML = `<a class="brand" href="#home" aria-label="${esc(S.name)}, ${L('home', 'start')}"><span class="mk">${esc(S.short)}</span><span class="nm">${esc(S.name)}</span></a>
      <nav class="nav" aria-label="${L('Main', 'Hoofdmenu')}">${NAV().map(([id, l]) => `<a href="#${id}" data-nav="${id}">${l}</a>`).join('')}</nav>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">${L('menu', 'menu')}</button>
      <div class="lang" role="group" aria-label="${L('Language', 'Taal')}"><button type="button" data-l="nl" lang="nl">NL</button><button type="button" data-l="en" lang="en">EN</button></div>
      <div class="passport" id="passport"></div>`;
    $$('.lang button', hdr).forEach((b) => {
      const on = b.dataset.l === Lab.lang;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.addEventListener('click', () => { if (b.dataset.l !== Lab.lang) Lab.setLang(b.dataset.l); });
    });
    const menu = document.createElement('div');
    menu.className = 'menu'; menu.id = 'menu'; menu.hidden = true;
    menu.innerHTML = `<button class="close" type="button">${L('close', 'sluiten')}</button><a href="#home">${L('home', 'start')}</a>${NAV().map(([id, l]) => `<a href="#${id}">${l}</a>`).join('')}${S.routes.map((r) => `<a href="#${r.id}">${r.n} ${esc(r.name)}</a>`).join('')}`;
    document.body.appendChild(menu);
    const btn = $('.menu-btn', hdr);
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); $('a', menu).focus(); });
    $('.close', menu).addEventListener('click', close);
    menu.addEventListener('click', (e) => { if (e.target.tagName === 'A') close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) close(); });
  };
  const ROOM_IDS = S.routes.map((r) => r.id);
  const PAGE_IDS = ['path', 'questions', 'building', 'toolbox', 'papers', 'podcast', 'contact'];
  const ALIAS = { routes: 'network', roots: 'path', engineering: 'software' };
  Lab.current = 'home';
  let currentView = null;
  function headerState() { $('#hdr').classList.toggle('solid', Lab.current !== 'home' || window.scrollY > 40); }
  Lab.show = function () {
    let h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home';
    if (ALIAS[h]) h = ALIAS[h];
    let anchor = null;
    if (h === 'network') { anchor = 'network'; h = 'home'; }
    if (h !== 'home' && !ROOM_IDS.includes(h) && !PAGE_IDS.includes(h)) h = 'home';
    const view = Lab.views[h];
    const changed = view !== currentView;
    if (changed && currentView && currentView.exit) currentView.exit();
    $$('.view').forEach((v) => { v.hidden = v.id !== 'v-' + h; });
    Lab.current = h;
    $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === h || (anchor && a.dataset.nav === anchor)));
    document.title = h === 'home' ? `${S.name} · ${S.role}` : `${view.title} · ${S.name}`;
    if (changed) { currentView = view; if (view.enter) view.enter(); }
    if (anchor) {
      const el = document.getElementById(anchor);
      if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: Lab.reduced || changed ? 'auto' : 'smooth' }));
    } else if (changed) {
      window.scrollTo(0, 0);
      const f = $('h1[tabindex], h1', view.el);
      if (f && h !== 'home') { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    }
    headerState();
    if (Lab.guide && Lab.guide.context) Lab.guide.context(h);
  };
  Lab.boot = function () {
    Lab.buildHeader();
    Lab.passport.render();
    document.addEventListener('click', (e) => { const t = e.target.closest('[data-topic]'); if (t) Lab.contactTopic = t.dataset.topic; });
    window.addEventListener('hashchange', Lab.show);
    window.addEventListener('scroll', headerState, { passive: true });
    if (Lab.guide && Lab.guide.init) Lab.guide.init();
    Lab.show();
  };
})();
