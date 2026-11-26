/* Home: 1 · the scan (point-cloud hip, scroll-driven scan plane) · 2 · the network of what shapes me · more of the lab. */
(function () {
  'use strict';
  const Lab = window.Lab, S = Lab.S, Geo = Lab.Geo, esc = Lab.esc, $ = Lab.$, $$ = Lab.$$, L = Lab.L;
  const GL = Lab.gl;
  const NS = 'http://www.w3.org/2000/svg';

  const MORE = () => [
    ['path', L('Path', 'Pad'), L('The experiences that feed the network.', 'De ervaringen die het netwerk voeden.')],
    ['questions', L('Questions', 'Vragen'), L('The questions I work on, without spoilers.', 'De vragen waar ik aan werk, zonder spoilers.')],
    ['building', L('Building', 'In aanbouw'), L('The next version of my CV, being written now.', 'De volgende versie van mijn cv, nu in aanbouw.')],
    ['toolbox', 'Toolbox', L('Paste a job ad and see how my skills match it.', 'Plak een vacature en zie hoe mijn vaardigheden passen.')],
    ['papers', L('Papers', 'Publicaties'), L('Published work, preprints and talks.', 'Gepubliceerd werk, preprints en presentaties.')],
    ['podcast', 'Podcast', L('ZorgAI, conversations about AI in health care.', 'ZorgAI, gesprekken over AI in de zorg.')],
    ['contact', 'Contact', L('Start a conversation.', 'Begin een gesprek.')]
  ];

  function build(el) {
    const n = Lab.N;
    el.innerHTML = `
      <div class="scan" id="scan">
        <div class="scan-stage" id="scanStage">
          <div class="scan-gl" id="scanGl"></div>
          <h1 class="sr">${esc(S.name)}, ${esc(S.role)}</h1>
          <div class="word w1" id="w1" aria-hidden="true"><span class="ghost">MORTEZA</span><span class="solid">MORTEZA</span></div>
          <p class="tagline">${S.tagline}</p>
          <div class="scanline" id="scanline"></div>
          <span class="scanlab l" id="scanL">SCAN 000 / 240</span><span class="scanlab r" id="scanR">y = 0.0 mm</span>
          <div class="rail" aria-hidden="true"><i id="railDot"></i></div>
          <div class="word w2" id="w2" aria-hidden="true"><span class="ghost">HOMAYOUNFAR</span><span class="solid">HOMAYOUNFAR</span></div>
          <div class="scan-go" id="scanGo">${L('the network that shapes me ↓', 'het netwerk dat mij vormt ↓')}</div>
          <p class="corner l">${L('scroll ↓ to finish the scan and meet the network', 'scroll ↓ om de scan af te maken en het netwerk te zien')}</p>
          <p class="corner r"><span id="ptCount">120,000</span> ${L('points · public CT (TCIA)', 'punten · publieke CT (TCIA)')}</p>
          <p class="scan-fallback" id="scanFallback" hidden></p>
        </div>
      </div>
      <section class="network" id="network" aria-labelledby="netH">
        <svg class="net-svg" id="netSvg" role="group" aria-label="${L('A neural network of what shapes me', 'Een neuraal netwerk van wat mij vormt')}"></svg>
        <div class="net-head"><span class="k">${L('The network', 'Het netwerk')}</span><h2 id="netH">${L('What shapes me, layer by layer.', 'Wat mij vormt, laag voor laag.')}</h2>
          <p>${L(`Experiences on the left feed the skills in the middle. The skills feed ${Lab.word(n)} rooms, each with a live instrument, a challenge and the evidence. Hover a node to follow its connections; click a room to enter.`,
            `Ervaringen links voeden de vaardigheden in het midden. Die voeden ${Lab.word(n)} kamers, elk met een live instrument, een uitdaging en het bewijs. Beweeg over een knoop om de verbindingen te volgen; klik op een kamer om binnen te gaan.`)}</p></div>
        <p class="net-info" id="netInfo" aria-live="polite"></p>
        <div class="net-legend"><span><i class="dotk"></i>${L('in use', 'in gebruik')}</span><span><i class="dotk g"></i>${L('growing', 'groeiend')}</span><span><i class="dotk r"></i>${L('room', 'kamer')}</span><span><i class="skipk"></i>${L('skip connection', 'skip-verbinding')}</span></div>
        <nav class="rlist" aria-label="${L('Rooms', 'Kamers')}">${S.routes.map((r) => {
          const sk = S.skills.filter((s) => s.route === r.id).slice(0, 7);
          return `<a href="#${r.id}"><span class="n">${r.n}</span><span class="t">${esc(r.name)}</span><span class="d">${esc(r.short)}</span><span class="sk">${sk.map((s) => `<span class="${s.status === 'use' ? '' : 'g'}">${esc(s.name)}</span>`).join('')}</span></a>`;
        }).join('')}<p class="rlist-legend">${L('Solid: in use · dashed: building now or next', 'Doorgetrokken: in gebruik · gestippeld: nu in aanbouw of gepland')}</p></nav>
      </section>
      <section class="more" aria-labelledby="moreH">
        <div class="wrap">
          <div class="sec-h"><span class="k">${L('More of the lab', 'Meer van het lab')}</span><h2 id="moreH">${L('Beyond the rooms', 'Naast de kamers')}</h2><p>${esc(S.now)} ${esc(S.open)}</p></div>
          <div class="grid">${MORE().map(([id, t, d]) => `<a class="card-link" href="#${id}"><span class="ct">${t}</span><span class="cd">${esc(d)}</span><span class="ca">${L('open', 'openen')} →</span></a>`).join('')}</div>
        </div>
      </section>
      <footer class="foot"><div class="wrap">
        <span>${L('3D data', '3D-data')}: ${esc(S.data.citation)} <a href="${S.data.doi}" target="_blank" rel="noopener">${esc(S.data.doi.replace('https://', ''))}</a>. ${esc(S.data.note)}</span>
        <span>${L(`Built by ${esc(S.name)} with three.js. Every instrument runs in your browser.`, `Gebouwd door ${esc(S.name)} met three.js. Elk instrument draait in je browser.`)}</span>
      </div></footer>`;
  }

  /* ---------- 1 · the scan ---------- */
  const scan = {
    ready: false, yaw: 0, pitch: 0.24, ty: 0, tp: 0.24, mouseT: 0,
    init() {
      this.scene = new THREE.Scene();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
      this.cam.position.set(0, 0, 1000);
      this.obj = new THREE.Group();
      this.scene.add(this.obj);
      this.uni = {
        uScan: { value: 15 }, uSplit: { value: 0 }, uSize: { value: 1.7 * GL.renderer.getPixelRatio() }, uBand: { value: 1.6 },
        uZ0: { value: -1170 }, uZ1: { value: -830 },
        cBone: { value: new THREE.Color(0xEAD9B5) }, cDim: { value: new THREE.Color(0.55, 0.68, 0.98) }, cIce: { value: new THREE.Color(0x9FDBFF) }
      };
      const N = Lab.narrow() ? 60000 : 120000, groups = Lab.N;
      $('#ptCount').textContent = Lab.fmt(N);
      Lab.loadHip(16).then((hip) => {
        const F = hip.parts.femur, P = hip.parts.pelvis;
        const aF = Geo.sample(F.pos, F.idx, 0, Math.random).area, aP = Geo.sample(P.pos, P.idx, 0, Math.random).area;
        const nF = Math.round(N * aF / (aF + aP)), rand = Geo.rng(7);
        const pts = new Float32Array(N * 3);
        pts.set(Geo.sample(F.pos, F.idx, nF, rand).pts);
        pts.set(Geo.sample(P.pos, P.idx, N - nF, rand).pts, nF * 3);
        const bb = hip.bb, dir = new Float32Array(N * 3), rnd = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          const g = Lab.clamp(Math.floor((pts[i * 3] - bb.min[0]) / (bb.max[0] - bb.min[0]) * groups), 0, groups - 1);
          const th = Math.PI * (0.86 - 0.72 * g / (groups - 1)) + (rand() - 0.5) * 0.18;
          const dx = Math.cos(th), dy = Math.sin(th) * 0.9 + 0.15, dz = (rand() - 0.5) * 0.5, l = Math.hypot(dx, dy, dz);
          dir[i * 3] = dx / l; dir[i * 3 + 1] = dy / l; dir[i * 3 + 2] = dz / l; rnd[i] = rand();
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
        g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
        const m = new THREE.ShaderMaterial({
          uniforms: this.uni, transparent: true, depthWrite: false, depthTest: false,
          vertexShader: `uniform float uScan, uSplit, uSize, uBand; attribute vec3 aDir; attribute float aRand; varying float vS; varying float vDepth;
            void main(){ vec3 p = position + aDir * (uSplit * (0.55 + 0.9 * aRand) * 430.0); vec4 mv = modelViewMatrix * vec4(p, 1.0);
              gl_Position = projectionMatrix * mv; vS = position.y - uScan; vDepth = mv.z; gl_PointSize = uSize * (abs(vS) < uBand ? 2.0 : 1.0); }`,
          fragmentShader: `uniform vec3 cBone, cDim, cIce; uniform float uSplit, uBand, uZ0, uZ1; varying float vS; varying float vDepth;
            void main(){ vec2 c = gl_PointCoord - 0.5; if (dot(c, c) > 0.25) discard;
              float sh = mix(0.55, 1.0, clamp((vDepth - uZ0) / (uZ1 - uZ0), 0.0, 1.0)); vec3 col; float a;
              if (abs(vS) < uBand) { col = cIce; a = 1.0; } else if (vS < 0.0) { col = cBone * sh; a = 0.62 + 0.38 * sh; } else { col = cDim * (0.6 + 0.4 * sh); a = 0.3 + 0.3 * sh; }
              gl_FragColor = vec4(col, a * (1.0 - uSplit * 0.94)); }`
        });
        this.points = new THREE.Points(g, m);
        this.obj.add(this.points);
        this.bb = bb; this.ready = true;
        this.layout();
      }).catch(() => this.fail(L('The 3D hip could not be loaded. Check your connection and reload the page.', 'De 3D-heup kon niet worden geladen. Controleer je verbinding en laad de pagina opnieuw.')));
    },
    fail(t) { const f = $('#scanFallback'); f.textContent = t; f.hidden = false; },
    layout() {
      if (!this.bb) return;
      const w = this.w || 1, h = this.h || 1, aspect = w / h, bb = this.bb;
      const hipW = bb.max[0] - bb.min[0], hipH = bb.max[1] - bb.min[1];
      let Hv = hipH / 0.58;
      if (Hv * aspect < hipW / 0.86) Hv = hipW / 0.86 / aspect;
      const cy = (bb.min[1] + bb.max[1]) / 2 + Hv * 0.03;
      Object.assign(this.cam, { left: -Hv * aspect / 2, right: Hv * aspect / 2, top: Hv / 2, bottom: -Hv / 2 });
      this.cam.position.set(0, cy, 1000); this.cam.lookAt(0, cy, 0); this.cam.updateProjectionMatrix();
    },
    attach() {
      this.onMove = (e) => { this.ty = (e.clientX / window.innerWidth - 0.5) * 0.7; this.tp = 0.24 + (e.clientY / window.innerHeight - 0.5) * 0.18; this.mouseT = performance.now(); };
      window.addEventListener('pointermove', this.onMove, { passive: true });
    },
    detach() { if (this.onMove) window.removeEventListener('pointermove', this.onMove); },
    resize(w, h) { this.w = w; this.h = h; this.layout(); },
    progress() {
      const el = $('#scan');
      if (!el) return 0;
      const r = el.getBoundingClientRect(), range = el.offsetHeight - window.innerHeight;
      return Lab.clamp(-r.top / Math.max(1, range), 0, 1);
    },
    frame(t) {
      const p = this.progress(), H = this.h;
      if (!Lab.reduced && performance.now() - this.mouseT > 2500) this.ty = Math.sin(t * 0.00025) * 0.22;
      this.yaw += (this.ty - this.yaw) * (Lab.reduced ? 1 : 0.06);
      this.pitch += (this.tp - this.pitch) * (Lab.reduced ? 1 : 0.06);
      this.obj.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.obj.updateMatrixWorld(true);
      const lineY = Lab.clamp(H * (0.44 - 0.47 * Lab.smooth(0, 0.78, p)), -10, H);
      const split = Lab.smooth(0.8, 0.98, p);
      if (this.ready) {
        const v0 = new THREE.Vector3(0, 0, 0).applyMatrix4(this.obj.matrixWorld).project(this.cam);
        const v1 = new THREE.Vector3(0, 100, 0).applyMatrix4(this.obj.matrixWorld).project(this.cam);
        const s0 = (1 - v0.y) / 2 * H, s1 = (1 - v1.y) / 2 * H, Y = 100 * (lineY - s0) / ((s1 - s0) || 1);
        this.uni.uScan.value = Y; this.uni.uSplit.value = split;
        const bb = this.bb, idx = Lab.clamp(Math.round((Y - bb.min[1]) / (bb.max[1] - bb.min[1]) * 240), 0, 240);
        $('#scanL').textContent = `SCAN ${String(idx).padStart(3, '0')} / 240`;
        $('#scanR').textContent = `y = ${Y >= 0 ? '+' : '−'}${Math.abs(Y).toFixed(1)} mm`;
        GL.renderer.render(this.scene, this.cam);
      }
      const line = $('#scanline');
      line.style.top = lineY + 'px'; line.style.opacity = String(1 - split);
      $('#scanL').style.top = (lineY - 18) + 'px'; $('#scanR').style.top = (lineY - 18) + 'px';
      $('#scanL').style.opacity = $('#scanR').style.opacity = String(1 - split);
      $('#railDot').style.top = `calc(${(p * 100).toFixed(2)}% - 5px)`;
      $('#scanGo').classList.toggle('on', split > 0.25);
      const stageTop = $('#scanStage').getBoundingClientRect().top;
      for (const id of ['w1', 'w2']) {
        const w = $('#' + id), r = w.getBoundingClientRect(), top = Lab.clamp(lineY - (r.top - stageTop), 0, r.height);
        w.lastChild.style.clipPath = `inset(${top}px 0 0 0)`;
      }
    }
  };

  /* ---------- 2 · the network ---------- */
  const net = { nodes: [], byKey: {}, edges: [], pulses: [], hover: null, sticky: null, running: false };
  function model() {
    const N = S.network, R = S.routes;
    net.nodes = []; net.byKey = {}; net.edges = [];
    const add = (o) => { net.nodes.push(o); net.byKey[o.key] = o; };
    N.inputs.forEach((x, i) => add({ key: 'in:' + x.id, layer: 0, i, t: x.t, s: x.s, kind: 'in', idx: i }));
    N.hidden.forEach((x, i) => add({ key: 'hid:' + x.id, layer: 1, i, t: x.t, kind: 'hid', grow: !!x.grow }));
    R.forEach((r, i) => add({ key: 'room:' + r.id, layer: 2, i, t: r.name, n: r.n, kind: 'room', r }));
    add({ key: 'out', layer: 3, i: 0, t: S.name, kind: 'out' });
    N.inputs.forEach((x) => x.to.forEach((h) => net.edges.push(h === 'out' ? { a: 'in:' + x.id, b: 'out', skip: true } : { a: 'in:' + x.id, b: 'hid:' + h })));
    N.hidden.forEach((x) => x.to.forEach((r) => net.edges.push({ a: 'hid:' + x.id, b: 'room:' + r })));
    R.forEach((r) => net.edges.push({ a: 'room:' + r.id, b: 'out' }));
  }
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function layoutNet() {
    const sec = $('#network'), svg = $('#netSvg');
    if (!sec || Lab.narrow()) return;
    const W = sec.clientWidth, H = sec.clientHeight, head = $('.net-head', sec);
    const top = head.offsetTop + head.offsetHeight + 56, bottom = H - 96;
    const xs = [0.22, 0.45, 0.67, 0.9].map((f) => f * W);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';
    const counts = [0, 0, 0, 0];
    net.nodes.forEach((n) => { counts[n.layer]++; });
    net.nodes.forEach((n) => { n.x = xs[n.layer]; n.y = n.layer === 3 ? (top + bottom) / 2 : top + (n.i + 0.5) * (bottom - top) / counts[n.layer]; });
    const gE = el('g', {}, svg), gP = el('g', {}, svg), gN = el('g', {}, svg);
    const lays = [L('Inputs · experience', 'Invoer · ervaring'), L('Hidden · skills', 'Verborgen · vaardigheden'), L('Rooms', 'Kamers'), L('Output', 'Uitvoer')];
    xs.forEach((x, i) => { const t = el('text', { class: 'lay', x, y: top - 26, 'text-anchor': i === 0 ? 'end' : i === 3 ? 'middle' : 'start' }, gN); t.textContent = lays[i]; });
    net.edges.forEach((e) => {
      const a = net.byKey[e.a], b = net.byKey[e.b];
      let d;
      if (e.skip) d = `M${a.x} ${a.y} C${a.x + (b.x - a.x) * 0.3} ${H - 30}, ${b.x - (b.x - a.x) * 0.15} ${H - 40}, ${b.x} ${b.y + 30}`;
      else { const dx = (b.x - a.x) * 0.5; d = `M${a.x} ${a.y} C${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`; }
      e.el = el('path', { class: 'e' + (e.skip ? ' skip' : ''), d }, gE);
      e.len = e.el.getTotalLength();
    });
    net.gP = gP;
    net.nodes.forEach((n) => {
      const isLink = n.kind === 'room' || n.kind === 'out';
      const g = el(isLink ? 'a' : 'g', { class: `nd ${n.kind}${n.grow ? ' grow' : ''}`, 'data-key': n.key, tabindex: '0' }, gN);
      if (n.kind === 'room') { g.setAttribute('href', '#' + n.r.id); g.setAttribute('aria-label', `${L('Room', 'Kamer')} ${n.n}: ${n.t}. ${n.r.short}`); }
      else if (n.kind === 'out') { g.setAttribute('href', '#contact'); g.setAttribute('aria-label', L(`${S.name}, the output. Get in touch.`, `${S.name}, de uitvoer. Neem contact op.`)); }
      else { g.setAttribute('role', 'button'); g.setAttribute('aria-label', n.t + (n.s ? ', ' + n.s : '')); }
      if (n.kind === 'out') { el('circle', { class: 'ring', cx: n.x, cy: n.y, r: 30 }, g); el('circle', { class: 'core', cx: n.x, cy: n.y, r: 21 }, g); }
      else el('circle', { cx: n.x, cy: n.y, r: n.kind === 'room' ? 11 : n.kind === 'in' ? 8 : 7 }, g);
      if (n.kind === 'in') {
        const t1 = el('text', { class: 't1', x: n.x - 16, y: n.y - 1, 'text-anchor': 'end' }, g); t1.textContent = n.t;
        const t2 = el('text', { class: 't2', x: n.x - 16, y: n.y + 14, 'text-anchor': 'end' }, g); t2.textContent = n.s;
      } else if (n.kind === 'hid') {
        const t = el('text', { class: 'hl', x: n.x + 13, y: n.y + 4 }, g); t.textContent = n.t;
      } else if (n.kind === 'room') {
        const a = el('text', { class: 'rn', x: n.x + 19, y: n.y - 5 }, g); a.textContent = n.n + (Lab.passport.has(n.r.id) ? '  ✓' : '');
        const b = el('text', { class: 'rt', x: n.x + 19, y: n.y + 13 }, g); b.textContent = n.t;
      } else {
        const a = el('text', { class: 'me', x: n.x, y: n.y + 54, 'text-anchor': 'middle' }, g); a.textContent = 'Morteza';
        const b = el('text', { class: 't2', x: n.x, y: n.y + 71, 'text-anchor': 'middle' }, g); b.textContent = L('the output', 'de uitvoer');
      }
      n.g = g;
      g.addEventListener('mouseenter', () => focus(n.key));
      g.addEventListener('focus', () => focus(n.key));
      g.addEventListener('mouseleave', () => focus(net.sticky));
      g.addEventListener('blur', () => focus(net.sticky));
      g.addEventListener('click', (ev) => {
        if (n.kind === 'in') { Lab.pathOpen = n.idx; location.hash = 'path'; }
        else if (n.kind === 'hid') { ev.preventDefault(); net.sticky = net.sticky === n.key ? null : n.key; focus(net.sticky || n.key); }
      });
      g.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && n.kind !== 'room' && n.kind !== 'out') { ev.preventDefault(); g.dispatchEvent(new MouseEvent('click')); } });
    });
    focus(net.sticky);
  }
  function reach(key, dir) {
    const seen = new Set([key]), stack = [key];
    while (stack.length) {
      const k = stack.pop();
      for (const e of net.edges) {
        const from = dir > 0 ? e.a : e.b, to = dir > 0 ? e.b : e.a;
        if (from === k && !seen.has(to)) { seen.add(to); stack.push(to); }
      }
    }
    return seen;
  }
  function names(keys, kind) { return net.nodes.filter((n) => keys.has(n.key) && n.kind === kind).map((n) => n.t); }
  function list(a) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + L(' and ', ' en ') + a[a.length - 1]; }
  function focus(key) {
    net.hover = key;
    const svg = $('#netSvg'), info = $('#netInfo');
    if (!svg) return;
    if (!key) {
      svg.classList.remove('dim');
      net.edges.forEach((e) => e.el && e.el.classList.remove('on'));
      net.nodes.forEach((n) => n.g && n.g.classList.remove('on'));
      info.innerHTML = L('Every input reaches the output through the layers. <b>Hover a node</b> to see how.', 'Elke invoer bereikt de uitvoer via de lagen. <b>Beweeg over een knoop</b> om te zien hoe.');
      return;
    }
    const up = reach(key, -1), down = reach(key, 1), n = net.byKey[key];
    svg.classList.add('dim');
    net.edges.forEach((e) => e.el.classList.toggle('on', up.has(e.b) || down.has(e.a)));
    net.nodes.forEach((m) => m.g.classList.toggle('on', up.has(m.key) || down.has(m.key)));
    if (n.kind === 'room') info.innerHTML = L(`<b>${esc(n.t)}</b> is shaped by ${esc(list(names(up, 'hid')))}. Click to enter the room.`, `<b>${esc(n.t)}</b> wordt gevormd door ${esc(list(names(up, 'hid')))}. Klik om de kamer binnen te gaan.`);
    else if (n.kind === 'hid') info.innerHTML = L(`<b>${esc(n.t)}</b> grew from ${esc(list(names(up, 'in')))} and feeds ${esc(list(names(down, 'room')))}.${n.grow ? ' Still growing.' : ''}`, `<b>${esc(n.t)}</b> groeide uit ${esc(list(names(up, 'in')))} en voedt ${esc(list(names(down, 'room')))}.${n.grow ? ' Groeit nog.' : ''}`);
    else if (n.kind === 'in') info.innerHTML = key === 'in:teach'
      ? L('<b>Teaching and the podcast</b> skip the hidden layers: they shape how I explain things. Click to read the chapter.', '<b>Onderwijs en de podcast</b> slaan de verborgen lagen over: ze bepalen hoe ik dingen uitleg. Klik om het hoofdstuk te lezen.')
      : L(`<b>${esc(n.t)}</b> feeds ${esc(list(names(down, 'hid')))}. Click to read this chapter.`, `<b>${esc(n.t)}</b> voedt ${esc(list(names(down, 'hid')))}. Klik om dit hoofdstuk te lezen.`);
    else info.innerHTML = L('Everything flows into one person. Click to get in touch.', 'Alles stroomt samen in één persoon. Klik om contact op te nemen.');
  }
  function spawn() {
    if (!net.gP || net.pulses.length > 14) return;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    let key;
    if (net.hover) {
      const up = reach(net.hover, -1);
      const starts = net.nodes.filter((n) => n.kind === 'in' && up.has(n.key));
      key = starts.length ? pick(starts).key : net.hover;
    } else key = pick(net.nodes.filter((n) => n.kind === 'in')).key;
    const chain = [];
    let cur = key;
    const target = net.hover ? reach(net.hover, -1) : null, below = net.hover ? reach(net.hover, 1) : null;
    while (cur !== 'out' && chain.length < 4) {
      let opts = net.edges.filter((e) => e.a === cur);
      if (target) { const f = opts.filter((e) => target.has(e.b) || below.has(e.b)); if (f.length) opts = f; }
      if (!opts.length) break;
      const e = pick(opts); chain.push(e); cur = e.b;
    }
    if (!chain.length) return;
    const dot = el('circle', { class: 'pulse', r: 3.4 }, net.gP);
    net.pulses.push({ chain, k: 0, t: 0, dot });
  }
  let last = 0, spawnAt = 0;
  function loop(ts) {
    if (!net.running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(64, ts - (last || ts)); last = ts;
    if (ts > spawnAt) { spawn(); spawnAt = ts + (net.hover ? 260 : 620); }
    net.pulses = net.pulses.filter((p) => {
      p.t += dt / 650;
      while (p.t >= 1 && p.k < p.chain.length) { p.t -= 1; p.k++; }
      if (p.k >= p.chain.length) { p.dot.remove(); return false; }
      const e = p.chain[p.k], pt = e.el.getPointAtLength(p.t * e.len);
      p.dot.setAttribute('cx', pt.x); p.dot.setAttribute('cy', pt.y);
      return true;
    });
  }
  function startNet(on) {
    if (Lab.reduced || Lab.narrow()) on = false;
    if (on && !net.running) { net.running = true; last = 0; requestAnimationFrame(loop); }
    if (!on) { net.running = false; net.pulses.forEach((p) => p.dot.remove()); net.pulses = []; }
  }

  Lab.views.home = {
    el: null, built: false, title: 'Home',
    enter() {
      this.el = document.getElementById('v-home');
      if (!this.built) {
        build(this.el);
        this.built = true;
        model();
        if (GL.ok) scan.init();
        else scan.fail(L('This page draws a 3D hip with WebGL, which is turned off in this browser. Scroll on: the rest of the lab works without it.', 'Deze pagina tekent een 3D-heup met WebGL, en dat staat uit in deze browser. Scroll verder: de rest van het lab werkt zonder.'));
        let raf = 0;
        const relayout = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layoutNet); };
        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(relayout).observe($('#network')); else window.addEventListener('resize', relayout);
        if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver((ents) => startNet(ents[ents.length - 1].isIntersecting && Lab.current === 'home')).observe($('#network'));
        layoutNet();
        Lab.onPassport = layoutNet;
      }
      if (GL.ok) { GL.mount($('#scanGl'), scan, L('A child’s hip drawn as a point cloud, being scanned from bottom to top', 'De heup van een kind als puntenwolk, die van onder naar boven wordt gescand')); scan.attach(); }
    },
    exit() { if (GL.ok) { scan.detach(); GL.release(scan); } startNet(false); }
  };
})();
