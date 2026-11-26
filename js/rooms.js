/* The five 3D rooms on public CT hips: vision, meshes, generative, simulation, biomedical. */
(function () {
  'use strict';
  const Lab = window.Lab, Geo = Lab.Geo, $$ = Lab.$$, ui = Lab.ui, fmt = Lab.fmt, clamp = Lab.clamp, L = Lab.L;
  if (!Lab.gl.ok) {   // without WebGL the rooms still open, with their notes
    ['vision', 'meshes', 'generative', 'simulation', 'biomedical'].forEach((id) => Lab.makeRoom(id, { setup() {} }));
    return;
  }
  const R = () => Lab.gl.renderer;
  const PARTS = ['femur', 'pelvis'];
  const dec = (v, d) => fmt(v, d);
  const mm = (v) => (v >= 0 ? '+' : '−') + dec(Math.abs(v), 1) + ' mm';
  const ageSeg = (onChange) => ui.seg({ label: L('Child’s age', 'Leeftijd'), options: Lab.AGES.map((a) => [a, a + L(' y', ' jr')]), value: 16, onChange: (v) => onChange(+v) });
  const replaceGeom = (obj, g) => { if (obj.geometry) obj.geometry.dispose(); obj.geometry = g; };
  const lineGeom = (segs) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(segs, 3)); g.computeBoundingSphere(); return g; };
  const specText = (hip) => L(`Public CT · age ${hip.age} · femur + pelvis · ${fmt(hip.tris)} triangles`, `Publieke CT · ${hip.age} jaar · dijbeen + bekken · ${fmt(hip.tris)} driehoeken`);
  const loading = () => L('Loading the public CT hip…', 'De publieke CT-heup wordt geladen…');
  function hipMeshes(ctx, hip, mats) {
    for (const part of PARTS) {
      if (ctx.meshes[part]) { ctx.scene.remove(ctx.meshes[part]); ctx.meshes[part].geometry.dispose(); }
      const m = new THREE.Mesh(Lab.geom(hip.parts[part].pos, hip.parts[part].idx), mats[part]);
      m.userData.part = part; ctx.meshes[part] = m; ctx.scene.add(m);
    }
  }
  function frameOnce(ctx, bb, dir, fill) {
    if (ctx.framed) return;
    ctx.target.copy(Lab.frameCam(ctx.cam, ctx.controls, bb, dir, fill));
    ctx.framed = true;
  }
  const loadErr = (ctx) => () => ctx.msg(L('The 3D hip could not be loaded. Check your connection and reload the page.', 'De 3D-heup kon niet worden geladen. Controleer je verbinding en laad de pagina opnieuw.'));

  /* =========================================================== 01 · VISION: tri-planar slicer */
  const AX = { sagittal: 0, axial: 1, coronal: 2 };
  const PLANES = ['axial', 'coronal', 'sagittal'];
  const PNAME = () => ({ axial: L('Axial', 'Axiaal'), coronal: L('Coronal', 'Coronaal'), sagittal: L('Sagittal', 'Sagittaal') });
  Lab.makeRoom('vision', {
    setup(ctx) {
      ctx.mats = {
        femur: new THREE.MeshStandardMaterial({ color: 0x9FDBFF, roughness: 0.5, side: THREE.DoubleSide }),
        pelvis: new THREE.MeshStandardMaterial({ color: 0xEAD9B5, roughness: 0.62, side: THREE.DoubleSide })
      };
      ctx.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
      ctx.meshes = {}; ctx.vals = {}; ctx.sec = {}; ctx.paths = {}; ctx.po = {}; ctx.pending = new Set();
      for (const n of PLANES) {
        ctx.sec[n] = {}; ctx.paths[n] = {};
        const grp = new THREE.Group();
        grp.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x2E57D6, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })));
        grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: 0x5B84FF, transparent: true, opacity: 0.8 })));
        const lf = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xFFFFFF, depthTest: false, transparent: true }));
        const lp = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xFFE2A8, depthTest: false, transparent: true }));
        lf.renderOrder = lp.renderOrder = 5;
        ctx.scene.add(grp, lf, lp);
        ctx.po[n] = { grp, lf, lp };
      }
      const P = ctx.panel, PN = PNAME();
      P.appendChild(ui.h(L('Specimen', 'Specimen')));
      P.appendChild(ageSeg((a) => loadV(ctx, a)).el);
      P.appendChild(ui.h(L('Planes', 'Vlakken')));
      ctx.sl = {};
      for (const n of PLANES) {
        ctx.sl[n] = ui.slider({ label: PN[n], min: -100, max: 100, step: 0.5, value: 0, fmt: mm, onInput: (v) => { ctx.vals[n] = v; schedule(ctx, n); } });
        P.appendChild(ctx.sl[n].el);
      }
      ctx.cut = ui.toggle({ label: L('Cut the bone away above the axial plane', 'Snijd het bot boven het axiale vlak weg'), value: false, onChange: () => applyCut(ctx) });
      P.appendChild(ctx.cut.el);
      const fig = ui.div('slices', PLANES.map((n) => `<figure><canvas data-v="${n}" role="img" aria-label="${PN[n]}"></canvas><figcaption data-cap="${n}">${PN[n]}</figcaption></figure>`).join(''));
      P.appendChild(fig);
      ctx.cv = {}; ctx.caps = {};
      $$('canvas', fig).forEach((cv) => { ctx.cv[cv.dataset.v] = cv; cv.addEventListener('click', (e) => probe(ctx, cv.dataset.v, e)); });
      $$('figcaption', fig).forEach((f) => { ctx.caps[f.dataset.cap] = f; });
      P.appendChild(ui.div('legend2', `<span><i class="sw" style="background:#9FDBFF"></i>${L('Femur', 'Dijbeen')}</span><span><i class="sw" style="background:#EAD9B5"></i>${L('Pelvis', 'Bekken')}</span><span><i class="sw" style="background:#5B84FF"></i>${L('The other two planes', 'De andere twee vlakken')}</span>`));
      ctx.probe = ui.div('probe'); ctx.probe.setAttribute('aria-live', 'polite');
      ctx.probe.textContent = L('Click inside a slice to ask what you are pointing at.', 'Klik in een doorsnede om te vragen waar je naar wijst.');
      P.appendChild(ctx.probe);
      ctx.actions.appendChild(ui.btn(L('Show me', 'Laat zien'), 'ghost', () => showV(ctx)));
      loadV(ctx, 16);
    },
    enter(ctx) { if (ctx.hip) requestAnimationFrame(() => drawAll(ctx)); }
  });
  function loadV(ctx, age) {
    ctx.age = age; ctx.msg(loading());
    Lab.loadHip(age).then((hip) => {
      if (ctx.age !== age) return;
      ctx.hip = hip; ctx.msg(''); ctx.spec.textContent = specText(hip);
      hipMeshes(ctx, hip, ctx.mats);
      const bb = hip.bb, pad = 12;
      ctx.pbb = { min: bb.min.map((v) => v - pad), max: bb.max.map((v) => v + pad) };
      const heads = Lab.heads(hip), right = heads.find((h) => h.side > 0) || heads[0];
      const init = {
        axial: (bb.min[1] + bb.max[1]) / 2 + (bb.max[1] - bb.min[1]) * 0.24,
        coronal: heads.length ? heads.reduce((s, h) => s + h.c[2], 0) / heads.length : (bb.min[2] + bb.max[2]) / 2,
        sagittal: right ? right.c[0] : (bb.min[0] + bb.max[0]) / 2
      };
      for (const n of PLANES) {
        const k = AX[n];
        ctx.sl[n].range(Math.ceil(bb.min[k] + 1), Math.floor(bb.max[k] - 1));
        const v = Math.round(init[n] * 2) / 2;
        ctx.sl[n].set(v); ctx.vals[n] = v;
        updatePlane(ctx, n);
      }
      applyCut(ctx); drawAll(ctx);
      frameOnce(ctx, bb, [0.6, 0.45, 1], 0.95);
    }).catch(loadErr(ctx));
  }
  function schedule(ctx, n) {
    ctx.pending.add(n);
    if (ctx.raf) return;
    ctx.raf = requestAnimationFrame(() => {
      ctx.raf = 0;
      if (!ctx.hip) return;
      ctx.pending.forEach((p) => updatePlane(ctx, p));
      ctx.pending.clear();
      applyCut(ctx); drawAll(ctx);
    });
  }
  function updatePlane(ctx, n) {
    const hip = ctx.hip, v = ctx.vals[n], k = AX[n];
    for (const part of PARTS) ctx.sec[n][part] = Geo.section(hip.parts[part].pos, hip.parts[part].idx, k, v);
    replaceGeom(ctx.po[n].lf, lineGeom(ctx.sec[n].femur.segs));
    replaceGeom(ctx.po[n].lp, lineGeom(ctx.sec[n].pelvis.segs));
    const b = ctx.pbb, c = [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2), r = [0, 1, 2].map((i) => b.max[i] - b.min[i]), g = ctx.po[n].grp;
    g.rotation.set(0, 0, 0);
    if (n === 'axial') { g.scale.set(r[0], r[2], 1); g.rotation.x = -Math.PI / 2; g.position.set(c[0], v, c[2]); }
    if (n === 'coronal') { g.scale.set(r[0], r[1], 1); g.position.set(c[0], c[1], v); }
    if (n === 'sagittal') { g.scale.set(r[2], r[1], 1); g.rotation.y = Math.PI / 2; g.position.set(v, c[1], c[2]); }
    if (n === 'axial') checkV(ctx);
  }
  function applyCut(ctx) {
    const on = ctx.cut && ctx.cut.value;
    ctx.clip.constant = ctx.vals.axial || 0;
    for (const part of PARTS) { ctx.mats[part].clippingPlanes = on ? [ctx.clip] : []; ctx.mats[part].needsUpdate = true; }
  }
  function viewMap(ctx, n, W, H) {
    const b = ctx.hip.bb;
    const spec = {
      axial: { u: (x, y, z) => x, v: (x, y, z) => -z, uR: [b.min[0], b.max[0]], vR: [-b.max[2], -b.min[2]] },
      coronal: { u: (x, y, z) => x, v: (x, y, z) => -y, uR: [b.min[0], b.max[0]], vR: [-b.max[1], -b.min[1]] },
      sagittal: { u: (x, y, z) => -z, v: (x, y, z) => -y, uR: [-b.max[2], -b.min[2]], vR: [-b.max[1], -b.min[1]] }
    }[n];
    const s = Math.min(W / ((spec.uR[1] - spec.uR[0]) * 1.12), H / ((spec.vR[1] - spec.vR[0]) * 1.12));
    const ox = W / 2 - (spec.uR[0] + spec.uR[1]) / 2 * s, oy = H / 2 - (spec.vR[0] + spec.vR[1]) / 2 * s;
    return { s, U: (u) => ox + u * s, V: (v) => oy + v * s, P: (x, y, z) => [ox + spec.u(x, y, z) * s, oy + spec.v(x, y, z) * s] };
  }
  function drawAll(ctx) { if (ctx.hip) PLANES.forEach((n) => drawView(ctx, n)); }
  function drawView(ctx, n) {
    const cv = ctx.cv[n], W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#070D24'; g.fillRect(0, 0, W, H);
    const m = viewMap(ctx, n, W, H);
    g.strokeStyle = 'rgba(159,219,255,.08)'; g.lineWidth = 1;
    for (let t = -300; t <= 300; t += 20) {
      g.beginPath(); g.moveTo(m.U(t), 0); g.lineTo(m.U(t), H); g.stroke();
      g.beginPath(); g.moveTo(0, m.V(t)); g.lineTo(W, m.V(t)); g.stroke();
    }
    for (const part of ['pelvis', 'femur']) {
      const s = ctx.sec[n][part], path = new Path2D();
      if (s) for (const lp of s.loops) {
        lp.ids.forEach((id, i) => { const p = m.P(s.pts[id * 3], s.pts[id * 3 + 1], s.pts[id * 3 + 2]); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); });
        if (lp.closed) path.closePath();
      }
      g.fillStyle = part === 'femur' ? 'rgba(159,219,255,.88)' : 'rgba(234,217,181,.88)';
      g.strokeStyle = part === 'femur' ? '#D8F1FF' : '#FFF1D2';
      g.fill(path, 'evenodd'); g.stroke(path);
      ctx.paths[n][part] = path;
    }
    g.strokeStyle = 'rgba(91,132,255,.9)'; g.lineWidth = 1; g.setLineDash([4, 3]);
    const vline = (u) => { g.beginPath(); g.moveTo(m.U(u), 0); g.lineTo(m.U(u), H); g.stroke(); };
    const hline = (v) => { g.beginPath(); g.moveTo(0, m.V(v)); g.lineTo(W, m.V(v)); g.stroke(); };
    if (n === 'axial') { vline(ctx.vals.sagittal); hline(-ctx.vals.coronal); }
    if (n === 'coronal') { vline(ctx.vals.sagittal); hline(-ctx.vals.axial); }
    if (n === 'sagittal') { vline(-ctx.vals.coronal); hline(-ctx.vals.axial); }
    g.setLineDash([]);
    const bar = 50 * m.s;
    g.strokeStyle = '#9FDBFF'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(W - 8 - bar, H - 8); g.lineTo(W - 8, H - 8); g.stroke();
    g.fillStyle = '#9FDBFF'; g.font = '10px "DM Mono", monospace'; g.textAlign = 'right'; g.fillText('50 mm', W - 8, H - 12);
    ctx.caps[n].textContent = `${PNAME()[n]} · ${'xyz'[AX[n]]} ${mm(ctx.vals[n])}`;
  }
  function probe(ctx, n, e) {
    if (!ctx.hip) return;
    const cv = ctx.cv[n], r = cv.getBoundingClientRect(), dpr = cv.width / r.width, g = cv.getContext('2d');
    const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
    const inF = ctx.paths[n].femur && g.isPointInPath(ctx.paths[n].femur, x, y, 'evenodd');
    const inP = ctx.paths[n].pelvis && g.isPointInPath(ctx.paths[n].pelvis, x, y, 'evenodd');
    const where = PNAME()[n] + ': ';
    if (inF) ctx.probe.textContent = where + L('femur, the thigh bone. Near the top it ends in the ball of the hip joint.', 'dijbeen. Bovenaan eindigt het in de kop van het heupgewricht.');
    else if (inP) ctx.probe.textContent = where + L('pelvis. The cup around the femoral head is the acetabulum.', 'bekken. De kom rond de heupkop heet het acetabulum.');
    else ctx.probe.textContent = where + L('background. Soft tissue and air are not part of these bone labels.', 'achtergrond. Weke delen en lucht horen niet bij deze botlabels.');
  }
  function checkV(ctx) {
    const heads = Lab.heads(ctx.hip), y = ctx.vals.axial;
    if (heads.length < 2) { ctx.ch.live(L('Move the axial plane through the hip joint.', 'Verschuif het axiale vlak door het heupgewricht.')); return; }
    const inside = heads.filter((h) => Math.abs(y - h.c[1]) < 0.5 * h.r + 2).length;
    if (inside === 2) { ctx.ch.live(L('Both femoral heads are in the slice.', 'Beide heupkoppen liggen in de doorsnede.')); ctx.ch.win(); }
    else if (inside === 1) ctx.ch.live(L('One femoral head is in the slice. Find the level where both appear.', 'Eén heupkop ligt in de doorsnede. Zoek de hoogte waar ze allebei te zien zijn.'));
    else ctx.ch.live(y > heads[0].c[1] ? L('No femoral head in this slice. Move the axial plane down.', 'Geen heupkop in deze doorsnede. Schuif het axiale vlak omlaag.') : L('No femoral head in this slice. Move the axial plane up.', 'Geen heupkop in deze doorsnede. Schuif het axiale vlak omhoog.'));
  }
  function showV(ctx) {
    if (!ctx.hip) return;
    const heads = Lab.heads(ctx.hip);
    if (!heads.length) return;
    const to = Math.round(heads.reduce((s, h) => s + h.c[1], 0) / heads.length * 2) / 2, from = ctx.vals.axial;
    Lab.animate(700, (e) => { const v = Math.round((from + (to - from) * e) * 2) / 2; ctx.vals.axial = v; ctx.sl.axial.set(v); schedule(ctx, 'axial'); });
  }

  /* =========================================================== 02 · MESHES: simplify, smooth, inspect */
  Lab.makeRoom('meshes', {
    setup(ctx) {
      ctx.mode = 'shaded'; ctx.smoothN = 0; ctx.cell = 0; ctx.showOpen = true; ctx.meshes = {}; ctx.objs = [];
      ctx.M = {
        shaded: new THREE.MeshStandardMaterial({ color: 0xEAD9B5, roughness: 0.6, side: THREE.DoubleSide }),
        wire: new THREE.MeshBasicMaterial({ color: 0x9FDBFF, wireframe: true, transparent: true, opacity: 0.7 }),
        curv: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
        normals: new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }),
        points: new THREE.PointsMaterial({ color: 0x9FDBFF, size: 1.8, sizeAttenuation: true }),
        open: new THREE.LineBasicMaterial({ color: 0xFF6B57, depthTest: false, transparent: true })
      };
      const P = ctx.panel;
      P.appendChild(ui.h(L('Specimen', 'Specimen')));
      P.appendChild(ageSeg((a) => loadM(ctx, a)).el);
      P.appendChild(ui.h(L('View', 'Weergave')));
      ctx.modeSeg = ui.seg({ label: L('Show as', 'Toon als'), options: [['shaded', L('Shaded', 'Gevuld')], ['wire', L('Wireframe', 'Draadmodel')], ['points', L('Points', 'Punten')], ['curv', L('Curvature', 'Kromming')], ['normals', L('Normals', 'Normalen')]], value: 'shaded', onChange: (v) => { ctx.mode = v; rebuild(ctx); } });
      P.appendChild(ctx.modeSeg.el);
      P.appendChild(ui.toggle({ label: L('Show open edges (where the scan ended)', 'Toon open randen (waar de scan eindigde)'), value: true, onChange: (v) => { ctx.showOpen = v; rebuild(ctx); } }).el);
      P.appendChild(ui.h(L('Process', 'Bewerken')));
      ctx.smSl = ui.slider({ label: L('Smoothing', 'Smoothing'), min: 0, max: 20, step: 1, value: 0, fmt: (v) => v ? v + L(' passes', ' rondes') : L('off', 'uit'), onInput: (v) => { ctx.smoothN = v; queue(ctx); } });
      ctx.clSl = ui.slider({ label: L('Simplify', 'Vereenvoudig'), min: 0, max: 14, step: 0.5, value: 0, fmt: (v) => v ? dec(v, 1) + L(' mm grid', ' mm-raster') : L('off', 'uit'), onInput: (v) => { ctx.cell = v; queue(ctx); } });
      P.appendChild(ctx.smSl.el); P.appendChild(ctx.clSl.el);
      ctx.statsEl = ui.div('stats'); P.appendChild(ctx.statsEl);
      P.appendChild(ui.div('legend2', `<span>${L('Curvature colours', 'Krommingskleuren')}: <i class="sw" style="background:#2E57D6"></i>${L('hollow', 'hol')} <i class="sw" style="background:#EAD9B5"></i>${L('flat', 'vlak')} <i class="sw" style="background:#E8F7FF"></i>${L('bulging', 'bol')}</span>`));
      ctx.actions.appendChild(ui.btn(L('Show me', 'Laat zien'), 'ghost', () => showM(ctx)));
      ctx.actions.appendChild(ui.btn(L('Reset', 'Herstel'), 'ghost', () => { ctx.smSl.set(0); ctx.clSl.set(0); ctx.smoothN = 0; ctx.cell = 0; queue(ctx); }));
      loadM(ctx, 16);
    }
  });
  function loadM(ctx, age) {
    ctx.age = age; ctx.msg(loading());
    Lab.loadHip(age).then((hip) => {
      if (ctx.age !== age) return;
      ctx.hip = hip; ctx.msg(''); ctx.spec.textContent = specText(hip);
      processM(ctx);
      frameOnce(ctx, hip.bb, [0.45, 0.3, 1], 0.9);
    }).catch(loadErr(ctx));
  }
  function queue(ctx) { clearTimeout(ctx.qt); ctx.qt = setTimeout(() => processM(ctx), 70); }
  function runPipeline(hip, smoothN, cell, withErr) {
    let tris = 0, verts = 0, eSum = 0, eN = 0, eMax = 0;
    const out = {};
    for (const part of PARTS) {
      const b = hip.parts[part];
      if (!b.adj) b.adj = Geo.adjacency(b.n, b.idx);
      const pos = smoothN > 0 ? Geo.taubin(b.pos, b.adj, smoothN) : b.pos;
      const c = Geo.cluster(pos, b.idx, cell), n = c.pos.length / 3;
      const e = withErr && (smoothN > 0 || cell > 0) ? Geo.surfaceError(b.pos, c.pos, c.idx) : { mean: 0, max: 0 };
      tris += c.idx.length / 3; verts += n; eSum += e.mean * b.n; eN += b.n; eMax = Math.max(eMax, e.max);
      out[part] = c;
    }
    return { out, tris, verts, mean: eSum / eN, max: eMax, open: 0, comps: 0 };
  }
  function processM(ctx) {
    if (!ctx.hip) return;
    const res = runPipeline(ctx.hip, ctx.smoothN, ctx.cell, true);
    for (const part of PARTS) {
      const c = res.out[part], n = c.pos.length / 3;
      c.es = Geo.edgeStats(n, c.idx, c.pos);
      res.open += c.es.open; res.comps += Geo.components(n, c.idx);
    }
    ctx.res = res;
    rebuild(ctx);
    const t = res.tris, o = ctx.hip.tris, pct = Math.round(t / o * 100);
    ctx.statsEl.innerHTML = [[L('Vertices', 'Punten'), fmt(res.verts)], [L('Triangles', 'Driehoeken'), `${fmt(t)} · ${pct}%`], [L('Open edges', 'Open randen'), fmt(res.open)],
      [L('Separate pieces', 'Losse delen'), fmt(res.comps)], [L('Average error', 'Gem. fout'), dec(res.mean, 2) + ' mm'], [L('Largest error', 'Grootste fout'), dec(res.max, 2) + ' mm']].map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('');
    ctx.ch.live(L(`${fmt(t)} triangles (${pct}% of ${fmt(o)}) · average error ${dec(res.mean, 2)} mm. Target: 25% or less, under 0.70 mm.`,
      `${fmt(t)} driehoeken (${pct}% van ${fmt(o)}) · gemiddelde fout ${dec(res.mean, 2)} mm. Doel: 25% of minder, onder 0,70 mm.`));
    if (t <= 0.25 * o && res.mean < 0.7 && ctx.cell > 0) ctx.ch.win();
  }
  function rebuild(ctx) {
    if (!ctx.res) return;
    ctx.objs.forEach((o) => { ctx.scene.remove(o); o.geometry.dispose(); });
    ctx.objs = [];
    for (const part of PARTS) {
      const c = ctx.res.out[part];
      let obj;
      if (ctx.mode === 'points') obj = new THREE.Points(Lab.geom(c.pos), ctx.M.points);
      else if (ctx.mode === 'curv') {
        const n = c.pos.length / 3, nrm = Geo.vertexNormals(c.pos, c.idx), cv = Geo.curvature(c.pos, nrm, Geo.adjacency(n, c.idx));
        const sorted = Array.from(cv).sort((a, b) => a - b), lo = sorted[Math.floor(n * 0.05)] || -1, hi = sorted[Math.floor(n * 0.95)] || 1;
        const col = new Float32Array(n * 3), flat = [0.918, 0.851, 0.71], hol = [0.18, 0.34, 0.84], bul = [0.91, 0.97, 1];
        for (let i = 0; i < n; i++) {
          const v = cv[i], t = v < 0 ? clamp(v / (lo || -1), 0, 1) : clamp(v / (hi || 1), 0, 1), tgt = v < 0 ? hol : bul;
          for (let k = 0; k < 3; k++) col[i * 3 + k] = flat[k] + (tgt[k] - flat[k]) * t;
        }
        obj = new THREE.Mesh(Lab.geom(c.pos, c.idx, col), ctx.M.curv);
      } else obj = new THREE.Mesh(Lab.geom(c.pos, c.idx), ctx.M[ctx.mode]);
      ctx.objs.push(obj);
      if (ctx.showOpen && c.es && c.es.open) { const l = new THREE.LineSegments(lineGeom(c.es.openSegs), ctx.M.open); l.renderOrder = 4; ctx.objs.push(l); }
    }
    ctx.objs.forEach((o) => ctx.scene.add(o));
  }
  function showM(ctx) {
    if (!ctx.hip) return;
    ctx.ch.live(L('Searching for the coarsest grid that keeps the error under 0.70 mm…', 'Zoeken naar het grofste raster dat de fout onder 0,70 mm houdt…'));
    setTimeout(() => {
      let best = 8;
      for (let c = 4; c <= 16; c += 0.5) {
        const r = runPipeline(ctx.hip, 0, c, true);
        if (r.tris <= 0.25 * ctx.hip.tris) { best = r.mean < 0.7 ? c : best; break; }
      }
      ctx.smSl.set(0); ctx.clSl.set(best); ctx.smoothN = 0; ctx.cell = best;
      processM(ctx);
    }, 30);
  }

  /* =========================================================== 03 · GENERATIVE: guess the age, morph between children */
  const NPTS = 2500;
  Lab.makeRoom('generative', {
    setup(ctx) {
      const M = NPTS * 4;
      ctx.pos = new Float32Array(M * 3); ctx.col = new Float32Array(M * 3);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(ctx.pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(ctx.col, 3));
      ctx.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: true, vertexColors: true }));
      ctx.pts.visible = false;
      ctx.scene.add(ctx.pts);
      ctx.shapeOnly = true; ctx.showChange = false; ctx.mode = 'guess'; ctx.pairs = [];
      const P = ctx.panel;
      ctx.modeSeg = ui.seg({ label: L('Mode', 'Modus'), options: [['guess', L('Guess the age', 'Raad de leeftijd')], ['morph', L('Morph', 'Overgang')]], value: 'guess', onChange: (v) => setMode(ctx, v) });
      P.appendChild(ctx.modeSeg.el);
      ctx.guessBox = ui.div('ctl'); ctx.morphBox = ui.div('ctl'); ctx.morphBox.hidden = true;
      P.appendChild(ctx.guessBox); P.appendChild(ctx.morphBox);
      ctx.gStatus = ui.div('probe'); ctx.gStatus.setAttribute('aria-live', 'polite');
      ctx.gSl = ui.slider({ label: L('Your guess', 'Jouw schatting'), min: 0, max: 18, step: 1, value: 9, fmt: (v) => v + L(' years', ' jaar') });
      ctx.gBtns = ui.div('cta');
      ctx.guessBox.append(ctx.gStatus, ctx.gSl.el, ctx.gBtns);
      ctx.aSl = ui.slider({ label: L('Age', 'Leeftijd'), min: 1, max: 16, step: 0.1, value: 1, fmt: (v) => dec(v, 1) + L(' y', ' jr'), onInput: (v) => setAge(ctx, v) });
      ctx.shapeTog = ui.toggle({ label: L('Remove size (shape only)', 'Verwijder grootte (alleen vorm)'), value: false, onChange: (v) => { ctx.shapeOnly = v; setAge(ctx, ctx.aSl.value); } });
      ctx.chgTog = ui.toggle({ label: L('Colour where the shape changes most', 'Kleur waar de vorm het meest verandert'), value: false, onChange: (v) => { ctx.showChange = v; setAge(ctx, ctx.aSl.value); } });
      ctx.playBtn = ui.btn(L('Play 1 → 16 years', 'Speel 1 → 16 jaar af'), 'ghost', () => play(ctx));
      ctx.morphNote = ui.div('probe');
      ctx.morphNote.textContent = L('Four different children from a public CT collection. Points are matched to the nearest point on the next hip, a simple stand-in for the dense correspondence used in research.',
        'Vier verschillende kinderen uit een publieke CT-collectie. Elk punt wordt gekoppeld aan het dichtstbijzijnde punt op de volgende heup, een eenvoudige vervanger voor de dense correspondence uit het onderzoek.');
      const row = ui.div('cta'); row.appendChild(ctx.playBtn);
      ctx.morphBox.append(ctx.aSl.el, ctx.shapeTog.el, ctx.chgTog.el, row, ctx.morphNote);
      ctx.spec.textContent = L(`${fmt(NPTS * 4)} points · four children, public CT · matched by nearest point`, `${fmt(NPTS * 4)} punten · vier kinderen, publieke CT · gekoppeld op dichtstbijzijnd punt`);
      ctx.msg(L('Sampling four public CT hips…', 'Vier publieke CT-heupen worden bemonsterd…'));
      prep(ctx).then(() => {
        ctx.msg(''); ctx.pts.visible = true;
        frameOnce(ctx, { min: [-1.45, -1.15, -0.8].map((v) => v * ctx.ages[3].s), max: [1.45, 1.15, 0.8].map((v) => v * ctx.ages[3].s) }, [0.3, 0.25, 1], 0.8);
        newGame(ctx);
      }).catch(loadErr(ctx));
    },
    attach(ctx) { if (ctx.controls) { ctx.controls.autoRotate = ctx.mode === 'guess' && !Lab.reduced; ctx.controls.autoRotateSpeed = 1.4; } }
  });
  function prep(ctx) {
    return Promise.all(Lab.AGES.map((a) => Lab.loadHip(a))).then((hips) => {
      const rand = Geo.rng(11);
      ctx.ages = hips.map((h) => {
        const f = Geo.sample(h.parts.femur.pos, h.parts.femur.idx, NPTS, rand).pts, p = Geo.sample(h.parts.pelvis.pos, h.parts.pelvis.idx, NPTS, rand).pts;
        const c = [0, 0, 0];
        for (const arr of [f, p]) for (let i = 0; i < arr.length; i += 3) { c[0] += arr[i]; c[1] += arr[i + 1]; c[2] += arr[i + 2]; }
        c[0] /= 2 * NPTS; c[1] /= 2 * NPTS; c[2] /= 2 * NPTS;
        let ss = 0;
        for (const arr of [f, p]) for (let i = 0; i < arr.length; i += 3) ss += (arr[i] - c[0]) ** 2 + (arr[i + 1] - c[1]) ** 2 + (arr[i + 2] - c[2]) ** 2;
        const s = Math.sqrt(ss / (2 * NPTS));
        const norm = (arr) => { const o = new Float32Array(arr.length); for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) o[i + k] = (arr[i + k] - c[k]) / s; return o; };
        return { age: h.age, f: norm(f), p: norm(p), s };
      });
    });
  }
  function pair(ctx, k) {
    if (ctx.pairs[k]) return ctx.pairs[k];
    const A = ctx.ages[k], B = ctx.ages[k + 1], N = NPTS, M = 4 * N;
    const start = new Float32Array(M * 3), end = new Float32Array(M * 3), disp = new Float32Array(M);
    let off = 0;
    for (const part of ['f', 'p']) {
      const a = A[part], b = B[part], ab = Geo.nnGrid(a, b, 0.08), ba = Geo.nnGrid(b, a, 0.08);
      for (let i = 0; i < N; i++) { start.set(a.subarray(i * 3, i * 3 + 3), (off + i) * 3); end.set(b.subarray(ab[i] * 3, ab[i] * 3 + 3), (off + i) * 3); }
      for (let i = 0; i < N; i++) { start.set(a.subarray(ba[i] * 3, ba[i] * 3 + 3), (off + N + i) * 3); end.set(b.subarray(i * 3, i * 3 + 3), (off + N + i) * 3); }
      off += 2 * N;
    }
    for (let i = 0; i < M; i++) disp[i] = Math.hypot(end[i * 3] - start[i * 3], end[i * 3 + 1] - start[i * 3 + 1], end[i * 3 + 2] - start[i * 3 + 2]);
    const sorted = Array.from(disp).sort((x, y) => x - y);
    ctx.pairs[k] = { start, end, disp, p95: sorted[Math.floor(M * 0.95)] || 1, A, B };
    return ctx.pairs[k];
  }
  function setAge(ctx, age) {
    if (!ctx.ages) return;
    const ages = Lab.AGES, k = age <= 8 ? 0 : age <= 12 ? 1 : 2, a0 = ages[k], a1 = ages[k + 1], u = clamp((age - a0) / (a1 - a0), 0, 1);
    const P = pair(ctx, k), sc = ctx.shapeOnly ? ctx.ages[3].s : P.A.s + (P.B.s - P.A.s) * u, M = NPTS * 4;
    const ice = [0.62, 0.86, 1], bone = [0.918, 0.851, 0.71], dim = [0.22, 0.3, 0.6], white = [1, 1, 1];
    for (let i = 0; i < M; i++) {
      for (let k2 = 0; k2 < 3; k2++) ctx.pos[i * 3 + k2] = (P.start[i * 3 + k2] + (P.end[i * 3 + k2] - P.start[i * 3 + k2]) * u) * sc;
      let c;
      if (ctx.showChange) {
        const t = clamp(P.disp[i] / P.p95, 0, 1);
        c = t < 0.7 ? dim.map((d, j) => d + (ice[j] - d) * (t / 0.7)) : ice.map((d, j) => d + (white[j] - d) * ((t - 0.7) / 0.3));
      } else c = i < 2 * NPTS ? ice : bone;
      ctx.col[i * 3] = c[0]; ctx.col[i * 3 + 1] = c[1]; ctx.col[i * 3 + 2] = c[2];
    }
    const g = ctx.pts.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeBoundingSphere();
    if (ctx.mode === 'morph') {
      const lo = Lab.AGES[k], hi = Lab.AGES[k + 1];
      ctx.morphNote.textContent = L(`Age ${dec(age, 1)} years: between the ${lo}-year-old and the ${hi}-year-old (two different children).${ctx.shapeOnly ? ' Size removed.' : ''}`,
        `Leeftijd ${dec(age, 1)} jaar: tussen het kind van ${lo} en het kind van ${hi} jaar (twee verschillende kinderen).${ctx.shapeOnly ? ' Grootte verwijderd.' : ''}`);
    }
  }
  function play(ctx) {
    if (ctx.playing) return;
    ctx.playing = true;
    const t0 = performance.now(), dur = Lab.reduced ? 0 : 6500;
    const step = (t) => {
      const u = dur ? Math.min(1, (t - t0) / dur) : 1, a = 1 + 15 * u;
      ctx.aSl.set(Math.round(a * 10) / 10); setAge(ctx, a);
      if (u < 1 && ctx.mode === 'morph') requestAnimationFrame(step); else ctx.playing = false;
    };
    requestAnimationFrame(step);
  }
  function setMode(ctx, m) {
    ctx.mode = m;
    ctx.guessBox.hidden = m !== 'guess'; ctx.morphBox.hidden = m !== 'morph';
    if (ctx.controls) ctx.controls.autoRotate = m === 'guess' && !Lab.reduced;
    if (m === 'morph') { ctx.shapeOnly = ctx.shapeTog.value; ctx.showChange = ctx.chgTog.value; setAge(ctx, ctx.aSl.value); }
    else showRound(ctx);
  }
  function newGame(ctx) {
    ctx.game = { order: Lab.AGES.slice().sort(() => Math.random() - 0.5).slice(0, 3), round: 0, results: [], revealed: false };
    showRound(ctx);
  }
  function showRound(ctx) {
    const G = ctx.game;
    if (!G || !ctx.ages) return;
    ctx.gBtns.innerHTML = '';
    if (G.round >= 3) { summary(ctx); return; }
    const age = G.order[G.round];
    ctx.shapeOnly = true; ctx.showChange = false; setAge(ctx, age);
    if (G.results.length > G.round) { reveal(ctx, G.results[G.round]); return; }
    G.revealed = false;
    ctx.gStatus.textContent = L(`Round ${G.round + 1} of 3. All hips are scaled to the same size. How old is this child?`, `Ronde ${G.round + 1} van 3. Alle heupen zijn even groot gemaakt. Hoe oud is dit kind?`);
    ctx.gSl.set(9);
    ctx.gBtns.appendChild(ui.btn(L('Lock in my guess', 'Leg mijn schatting vast'), '', () => {
      if (G.revealed) return;
      const guess = ctx.gSl.value, res = { age, guess, err: Math.abs(guess - age) };
      G.results.push(res);
      reveal(ctx, res);
      const within = G.results.filter((r) => r.err <= 3).length;
      ctx.ch.live(L(`${within} of ${G.results.length} guesses within three years so far.`, `Tot nu toe ${within} van ${G.results.length} schattingen binnen drie jaar.`));
    }));
  }
  function reveal(ctx, r) {
    const G = ctx.game;
    G.revealed = true;
    ctx.gSl.set(r.guess);
    const off = r.err === 0 ? L('exactly right.', 'precies goed.') : L(`off by ${r.err} year${r.err === 1 ? '' : 's'}.`, `${r.err} jaar ernaast.`);
    ctx.gStatus.textContent = L(`This child is ${r.age}. You said ${r.guess}: ${off}`, `Dit kind is ${r.age}. Jij zei ${r.guess}: ${off}`);
    ctx.gBtns.innerHTML = '';
    ctx.gBtns.appendChild(ui.btn(G.round < 2 ? L('Next hip →', 'Volgende heup →') : L('See my score', 'Bekijk mijn score'), '', () => { G.round++; showRound(ctx); }));
  }
  function summary(ctx) {
    const G = ctx.game, within = G.results.filter((r) => r.err <= 3).length;
    ctx.gStatus.textContent = L(`${within} of 3 within three years. `, `${within} van 3 binnen drie jaar. `) + G.results.map((r) => L(`${r.age} y → you said ${r.guess}`, `${r.age} jr → jij zei ${r.guess}`)).join(' · ') + '.';
    if (within >= 2) ctx.ch.win();
    else ctx.ch.live(L('Not this time. The youngest pelvis is still in separate pieces; look for that, and for how wide the sockets sit.', 'Deze keer niet. Het jongste bekken bestaat nog uit losse delen; let daarop, en op hoe ver de heupkommen uit elkaar staan.'));
    ctx.gBtns.appendChild(ui.btn(L('Play again', 'Speel opnieuw'), 'ghost', () => newGame(ctx)));
    ctx.gBtns.appendChild(ui.btn(L('Open the morph', 'Open de overgang'), '', () => ctx.modeSeg.set('morph', true)));
  }

  /* =========================================================== 04 · SIMULATION: live radiograph from the 3D bone */
  function thickMat(ch, floatOK) {
    return new THREE.ShaderMaterial({
      uniforms: { uRef: { value: 0 }, uCh: { value: new THREE.Vector2(ch[0], ch[1]) } },
      vertexShader: 'varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: floatOK
        ? 'uniform float uRef; uniform vec2 uCh; varying float vZ; void main(){ float d = (vZ - uRef) * (gl_FrontFacing ? -1.0 : 1.0); gl_FragColor = vec4(uCh.x * d, uCh.y * d, 0.0, 1.0); }'
        : 'uniform float uRef; uniform vec2 uCh; varying float vZ; void main(){ gl_FragColor = vec4(uCh.x * 0.06, uCh.y * 0.06, 0.0, 1.0); }',
      side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor
    });
  }
  const VIEWS = { ap: [0, 0, 1], lat: [1, 0, 0], tilt: [0, Math.sin(0.26), Math.cos(0.26)], rot: [0.455, 0.242, 0.856] };
  Lab.makeRoom('simulation', {
    setup(ctx) {
      const gl = R().getContext();
      ctx.floatOK = !!(R().capabilities.isWebGL2 && gl.getExtension('EXT_color_buffer_float'));
      ctx.mu = 0.035; ctx.rf = 1; ctx.rp = 1; ctx.pipOn = true; ctx.meshes = {}; ctx.tMeshes = {};
      ctx.mats = { femur: new THREE.MeshStandardMaterial({ color: 0x9FDBFF, roughness: 0.5 }), pelvis: new THREE.MeshStandardMaterial({ color: 0xEAD9B5, roughness: 0.62 }) };
      ctx.tScene = new THREE.Scene();
      ctx.tMat = { femur: thickMat([1, 0], ctx.floatOK), pelvis: thickMat([0, 1], ctx.floatOK) };
      ctx.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
      ctx.dScene = new THREE.Scene(); ctx.dCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      ctx.dMat = new THREE.ShaderMaterial({
        uniforms: { tT: { value: null }, uMu: { value: 0.035 }, uRf: { value: 1 }, uRp: { value: 1 }, uLayer: { value: ctx.floatOK ? 0 : 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform sampler2D tT; uniform float uMu, uRf, uRp, uLayer; varying vec2 vUv;
          void main(){ vec4 t = texture2D(tT, vUv);
            float Lp = uLayer > 0.5 ? (t.r / 0.06 * 7.0) * uRf + (t.g / 0.06 * 7.0) * uRp : abs(t.r) * uRf + abs(t.g) * uRp;
            float I = pow(1.0 - exp(-uMu * Lp), 0.8);
            gl_FragColor = vec4(mix(vec3(0.016, 0.039, 0.122), vec3(0.93, 0.96, 1.0), I), 1.0); }`,
        depthTest: false, depthWrite: false
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ctx.dMat);
      quad.frustumCulled = false;
      ctx.dScene.add(quad);
      ctx.pipCam = new THREE.PerspectiveCamera(32, 1, 1, 8000);
      ctx.ray = new THREE.Raycaster();
      ctx.readout = ui.div('readout'); ctx.readout.hidden = true; ctx.inst.appendChild(ctx.readout);
      ctx.pipFrame = ui.div('pip', `<span>${L('3D view', '3D-weergave')}</span>`); ctx.inst.appendChild(ctx.pipFrame);
      const P = ctx.panel;
      P.appendChild(ui.h(L('Specimen', 'Specimen')));
      P.appendChild(ageSeg((a) => loadS(ctx, a)).el);
      P.appendChild(ui.h(L('Beam and bone', 'Bundel en bot')));
      P.appendChild(ui.slider({ label: L('Beam energy', 'Bundelenergie'), min: 40, max: 140, step: 5, value: 70, fmt: (v) => v + ' kV', onInput: (v) => { ctx.mu = 0.035 * Math.pow(70 / v, 1.3); } }).el);
      P.appendChild(ui.slider({ label: L('Femur density', 'Dichtheid dijbeen'), min: 0.4, max: 1.6, step: 0.05, value: 1, fmt: (v) => '×' + dec(v, 2), onInput: (v) => { ctx.rf = v; } }).el);
      P.appendChild(ui.slider({ label: L('Pelvis density', 'Dichtheid bekken'), min: 0.4, max: 1.6, step: 0.05, value: 1, fmt: (v) => '×' + dec(v, 2), onInput: (v) => { ctx.rp = v; } }).el);
      P.appendChild(ui.h(L('Patient position', 'Positie van de patiënt')));
      ctx.viewSeg = ui.seg({ label: L('View', 'Aanzicht'), options: [['ap', L('Front', 'Voor')], ['lat', L('Side', 'Zij')], ['tilt', L('Tilted 15°', '15° gekanteld')], ['rot', L('Rotated', 'Gedraaid')]], value: 'rot', onChange: (v) => setView(ctx, VIEWS[v]) });
      P.appendChild(ctx.viewSeg.el);
      P.appendChild(ui.toggle({ label: L('Show the 3D bone in a corner', 'Toon het 3D-bot in een hoek'), value: true, onChange: (v) => { ctx.pipOn = v; placePip(ctx); } }).el);
      P.appendChild(ui.div('probe', ctx.floatOK
        ? L('Each pixel adds up how far its X-ray travels through bone, then dims the beam with one attenuation value (Beer–Lambert). Real radiographs add scatter and soft tissue; this shows the geometry.', 'Elke pixel telt op hoe ver zijn röntgenstraal door bot gaat en verzwakt de bundel met één verzwakkingswaarde (Beer–Lambert). Echte röntgenfoto’s hebben ook strooistraling en weke delen; dit toont de geometrie.')
        : L('This device cannot render floating-point textures, so the image counts bone surfaces along each ray instead of measuring path length.', 'Dit apparaat kan geen floating-point-texturen renderen, dus het beeld telt botoppervlakken langs elke straal in plaats van de weglengte te meten.')));
      ctx.actions.appendChild(ui.btn(L('Show me', 'Laat zien'), 'ghost', () => { ctx.viewSeg.set('ap'); setView(ctx, VIEWS.ap); }));
      ctx.spec.textContent = ctx.floatOK ? L('Parallel-beam projection · path length through bone · Beer–Lambert', 'Parallelle bundel · weglengte door bot · Beer–Lambert') : L('Simplified projection on this device', 'Vereenvoudigde projectie op dit apparaat');
      loadS(ctx, 16);
    },
    attach(ctx) {
      const cv = Lab.gl.canvas;
      ctx.onMove = (e) => readout(ctx, e);
      ctx.onLeave = () => { ctx.readout.hidden = true; };
      cv.addEventListener('pointermove', ctx.onMove); cv.addEventListener('pointerleave', ctx.onLeave);
    },
    detach(ctx) {
      const cv = Lab.gl.canvas;
      if (ctx.onMove) { cv.removeEventListener('pointermove', ctx.onMove); cv.removeEventListener('pointerleave', ctx.onLeave); }
      ctx.readout.hidden = true;
    },
    resize(ctx, w, h) {
      const pr = Math.min(R().getPixelRatio(), 1.5), W = Math.max(1, Math.round(w * pr)), H = Math.max(1, Math.round(h * pr));
      if (!ctx.rt) ctx.rt = new THREE.WebGLRenderTarget(W, H, { type: ctx.floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });
      else ctx.rt.setSize(W, H);
      ctx.dMat.uniforms.tT.value = ctx.rt.texture;
      placePip(ctx);
    },
    frame(ctx) {
      const r = R();
      if (!ctx.hip || !ctx.rt) { r.clear(); return; }
      const cam = ctx.cam, tgt = ctx.controls ? ctx.controls.target : ctx.target;
      const d = cam.position.distanceTo(tgt), halfH = d * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), halfW = halfH * cam.aspect, o = ctx.ortho;
      o.left = -halfW; o.right = halfW; o.top = halfH; o.bottom = -halfH; o.near = 1; o.far = d * 2 + 900;
      o.position.copy(cam.position); o.quaternion.copy(cam.quaternion); o.updateProjectionMatrix(); o.updateMatrixWorld();
      ctx.tMat.femur.uniforms.uRef.value = d; ctx.tMat.pelvis.uniforms.uRef.value = d;
      r.setRenderTarget(ctx.rt); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(ctx.tScene, o); r.setRenderTarget(null);
      const u = ctx.dMat.uniforms; u.uMu.value = ctx.mu; u.uRf.value = ctx.rf; u.uRp.value = ctx.rp;
      r.render(ctx.dScene, ctx.dCam);
      if (ctx.pip) {
        const p = ctx.pip;
        r.setScissorTest(true); r.setScissor(p.x, p.y, p.w, p.h); r.setViewport(p.x, p.y, p.w, p.h);
        r.setClearColor(0x091538, 1); r.clear(true, true, false);
        ctx.pipCam.copy(cam); ctx.pipCam.aspect = p.w / p.h; ctx.pipCam.updateProjectionMatrix();
        r.render(ctx.scene, ctx.pipCam);
        r.setScissorTest(false); r.setViewport(0, 0, ctx.w, ctx.h); r.setClearColor(0x000000, 0);
      }
      const dir = new THREE.Vector3().subVectors(cam.position, tgt).normalize();
      const off = THREE.MathUtils.radToDeg(Math.acos(clamp(dir.z, -1, 1)));
      if (ctx.lastOff === undefined || Math.abs(ctx.lastOff - off) > 0.05) {
        ctx.lastOff = off;
        if (off < 3) { ctx.ch.live(L(`True front view: ${dec(off, 1)}° from the beam axis. Hover over the image to read a ray.`, `Echt vooraanzicht: ${dec(off, 1)}° van de bundelas. Beweeg over het beeld om een straal te lezen.`)); ctx.ch.win(); }
        else ctx.ch.live(L(`The pelvis is turned ${dec(off, 1)}° away from a true front view. Target: under 3°.`, `Het bekken staat ${dec(off, 1)}° gedraaid ten opzichte van een echt vooraanzicht. Doel: onder 3°.`));
      }
    }
  });
  function placePip(ctx) {
    const show = ctx.pipOn && ctx.w > 460;
    ctx.pipFrame.hidden = !show;
    if (!show) { ctx.pip = null; return; }
    const w = Math.round(Math.min(ctx.w * 0.26, 250)), h = Math.round(w * 0.78), x = ctx.w - w - 18, y = 56;
    ctx.pip = { x, y, w, h };
    Object.assign(ctx.pipFrame.style, { width: w + 'px', height: h + 'px', right: '18px', bottom: y + 'px' });
  }
  function loadS(ctx, age) {
    ctx.age = age; ctx.msg(loading());
    Lab.loadHip(age).then((hip) => {
      if (ctx.age !== age) return;
      ctx.hip = hip; ctx.msg('');
      hipMeshes(ctx, hip, ctx.mats);
      for (const part of PARTS) {
        if (ctx.tMeshes[part]) { ctx.tScene.remove(ctx.tMeshes[part]); ctx.tMeshes[part].geometry.dispose(); }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(hip.parts[part].pos, 3));
        g.setIndex(new THREE.BufferAttribute(hip.parts[part].idx, 1));
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, ctx.tMat[part]);
        m.userData.part = part; m.frustumCulled = false;
        ctx.tMeshes[part] = m; ctx.tScene.add(m);
      }
      frameOnce(ctx, hip.bb, VIEWS.rot, 0.86);
    }).catch(loadErr(ctx));
  }
  function setView(ctx, dirArr) {
    if (!ctx.controls) return;
    const tgt = ctx.controls.target.clone(), d = ctx.cam.position.distanceTo(tgt);
    const from = ctx.cam.position.clone().sub(tgt).normalize(), to = new THREE.Vector3().fromArray(dirArr).normalize();
    Lab.animate(650, (e) => {
      if (!ctx.controls) return;
      const v = from.clone().lerp(to, e).normalize();
      ctx.cam.position.copy(tgt).addScaledVector(v, d); ctx.cam.lookAt(tgt); ctx.controls.update();
    });
  }
  function readout(ctx, e) {
    if (!ctx.hip || !ctx.tMeshes.femur) return;
    ctx.ray.setFromCamera(Lab.ndc(e, Lab.gl.canvas), ctx.ortho);
    const hits = ctx.ray.intersectObjects([ctx.tMeshes.femur, ctx.tMeshes.pelvis], false), dir = ctx.ray.ray.direction, P = { femur: 0, pelvis: 0 };
    for (const h of hits) { if (!h.face) continue; P[h.object.userData.part] += (h.face.normal.dot(dir) > 0 ? 1 : -1) * h.distance; }
    const lf = Math.abs(P.femur), lp = Math.abs(P.pelvis), tot = lf + lp;
    if (tot < 0.05) { ctx.readout.hidden = true; return; }
    const T = Math.exp(-ctx.mu * (ctx.rf * lf + ctx.rp * lp));
    ctx.readout.innerHTML = L(`ray under the cursor<br>bone path · ${dec(tot, 1)} mm${lf > 0.05 && lp > 0.05 ? ` (femur ${dec(lf, 1)}, pelvis ${dec(lp, 1)})` : ''}<br>beam left · ${Math.round(T * 100)} %`,
      `straal onder de cursor<br>weg door bot · ${dec(tot, 1)} mm${lf > 0.05 && lp > 0.05 ? ` (dijbeen ${dec(lf, 1)}, bekken ${dec(lp, 1)})` : ''}<br>resterende bundel · ${Math.round(T * 100)} %`);
    const r = Lab.gl.canvas.getBoundingClientRect();
    let x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
    if (x > r.width - 260) x = e.clientX - r.left - 270;
    if (y > r.height - 80) y = e.clientY - r.top - 84;
    ctx.readout.style.left = x + 'px'; ctx.readout.style.top = y + 'px';
    ctx.readout.hidden = false;
  }

  /* =========================================================== 05 · BIOMEDICAL: calipers, angles, sphere fit */
  Lab.makeRoom('biomedical', {
    setup(ctx) {
      ctx.mats = { femur: new THREE.MeshStandardMaterial({ color: 0xEAD9B5, roughness: 0.58 }), pelvis: new THREE.MeshStandardMaterial({ color: 0xC9B48D, roughness: 0.66 }) };
      ctx.meshes = {}; ctx.tool = 'cal'; ctx.pend = []; ctx.meas = [];
      ctx.mark = new THREE.Group(); ctx.spheres = new THREE.Group(); ctx.scene.add(ctx.mark, ctx.spheres);
      ctx.ray = new THREE.Raycaster();
      ctx.dotMat = new THREE.MeshBasicMaterial({ color: 0x9FDBFF, depthTest: false });
      ctx.lineMat = new THREE.LineBasicMaterial({ color: 0x9FDBFF, depthTest: false, transparent: true });
      const P = ctx.panel;
      P.appendChild(ui.h(L('Specimen', 'Specimen')));
      P.appendChild(ageSeg((a) => loadB(ctx, a)).el);
      P.appendChild(ui.h(L('Tool', 'Gereedschap')));
      ctx.toolSeg = ui.seg({ label: L('Measure', 'Meet'), options: [['cal', L('Calipers · 2 points', 'Schuifmaat · 2 punten')], ['ang', L('Angle · 3 points', 'Hoek · 3 punten')]], value: 'cal', onChange: (v) => { ctx.tool = v; clearPending(ctx); } });
      P.appendChild(ctx.toolSeg.el);
      const row = ui.div('cta');
      row.appendChild(ui.btn(L('Show the sphere fit', 'Toon de bolfit'), 'ghost', () => showSpheres(ctx)));
      row.appendChild(ui.btn(L('Clear', 'Wissen'), 'ghost', () => clearAll(ctx)));
      P.appendChild(row);
      ctx.list = ui.div('probe'); ctx.list.setAttribute('aria-live', 'polite');
      P.appendChild(ctx.list);
      P.appendChild(ui.div('probe', L('The sphere fit finds where the femur meets the socket, fits a sphere there by least squares, and refines it on the points that sit on that sphere.', 'De bolfit zoekt waar het dijbeen de kom raakt, past daar met kleinste kwadraten een bol in en verfijnt die op de punten die op de bol liggen.')));
      ctx.actions.appendChild(ui.btn(L('Show me', 'Laat zien'), 'ghost', () => { showSpheres(ctx); autoCal(ctx); }));
      loadB(ctx, 16);
    },
    attach(ctx) { ctx.off = Lab.onClick(Lab.gl.canvas, (e) => pick(ctx, e)); },
    detach(ctx) { if (ctx.off) { ctx.off(); ctx.off = null; } }
  });
  const emptyList = () => L('No measurements yet. Click the bone to place the first point.', 'Nog geen metingen. Klik op het bot om het eerste punt te zetten.');
  function loadB(ctx, age) {
    ctx.age = age; ctx.msg(loading());
    Lab.loadHip(age).then((hip) => {
      if (ctx.age !== age) return;
      ctx.hip = hip; ctx.msg(''); ctx.spec.textContent = specText(hip);
      hipMeshes(ctx, hip, ctx.mats);
      clearAll(ctx);
      frameOnce(ctx, hip.bb, [0.25, 0.15, 1], 0.9);
      ctx.ch.live(age === 1 ? L('At age 1 the femoral head is mostly cartilage, which CT barely shows. The bony part is a small round nucleus.', 'Op 1-jarige leeftijd is de heupkop vooral kraakbeen, dat CT nauwelijks laat zien. Het benige deel is een kleine ronde kern.')
        : L('Place two points across a femoral head, the ball at the top of the thigh bone.', 'Zet twee punten over een heupkop, de bol bovenaan het dijbeen.'));
    }).catch(loadErr(ctx));
  }
  function clearPending(ctx) { ctx.pend = []; ctx.mark.children.filter((c) => c.userData.pending).forEach((c) => { ctx.mark.remove(c); c.geometry.dispose(); }); }
  function clearAll(ctx) {
    ctx.pend = []; ctx.meas = [];
    while (ctx.mark.children.length) { const c = ctx.mark.children.pop(); c.geometry.dispose(); }
    while (ctx.spheres.children.length) { const c = ctx.spheres.children.pop(); c.geometry.dispose(); }
    ctx.labels.clear();
    ctx.list.textContent = emptyList();
  }
  function dot(ctx, p, pending) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), ctx.dotMat); m.position.copy(p); m.renderOrder = 6; m.userData.pending = pending; ctx.mark.add(m); return m; }
  function line(ctx, pts) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ctx.lineMat); l.renderOrder = 6; ctx.mark.add(l); }
  function pick(ctx, e) {
    if (!ctx.hip) return;
    ctx.ray.setFromCamera(Lab.ndc(e, Lab.gl.canvas), ctx.cam);
    const hit = ctx.ray.intersectObjects([ctx.meshes.femur, ctx.meshes.pelvis], false)[0];
    if (!hit) return;
    ctx.pend.push(hit.point.clone());
    dot(ctx, hit.point, true);
    const need = ctx.tool === 'cal' ? 2 : 3;
    if (ctx.pend.length < need) { ctx.list.textContent = L(`Point ${ctx.pend.length} placed. ${need - ctx.pend.length} to go.`, `Punt ${ctx.pend.length} gezet. Nog ${need - ctx.pend.length} te gaan.`); return; }
    const pts = ctx.pend.slice(); ctx.pend = [];
    ctx.mark.children.forEach((c) => { c.userData.pending = false; });
    if (ctx.tool === 'cal') addCal(ctx, pts[0], pts[1], true);
    else {
      line(ctx, [pts[0], pts[1], pts[2]]);
      const a = pts[0].clone().sub(pts[1]), b = pts[2].clone().sub(pts[1]), ang = THREE.MathUtils.radToDeg(a.angleTo(b));
      ctx.labels.add(pts[1], dec(ang, 1) + '°', 'alt');
      ctx.meas.push(L(`angle ${dec(ang, 1)}°`, `hoek ${dec(ang, 1)}°`)); renderList(ctx);
    }
  }
  function addCal(ctx, a, b, user) {
    line(ctx, [a, b]);
    if (!user) { dot(ctx, a, false); dot(ctx, b, false); }
    const len = a.distanceTo(b);
    ctx.labels.add(a.clone().add(b).multiplyScalar(0.5), dec(len, 1) + ' mm');
    ctx.meas.push(L(`calipers ${dec(len, 1)} mm${user ? '' : ' (automatic)'}`, `schuifmaat ${dec(len, 1)} mm${user ? '' : ' (automatisch)'}`)); renderList(ctx);
    if (!user) return;
    const head = Lab.heads(ctx.hip).find((h) => { const c = new THREE.Vector3().fromArray(h.c); return a.distanceTo(c) < 1.35 * h.r && b.distanceTo(c) < 1.35 * h.r; });
    if (!head) { ctx.ch.live(L(`${dec(len, 1)} mm measured. For the challenge, put both points on a femoral head.`, `${dec(len, 1)} mm gemeten. Zet voor de uitdaging beide punten op een heupkop.`)); return; }
    const d = 2 * head.r, diff = Math.abs(len - d), pct = Math.round(diff / d * 100);
    if (diff <= 0.15 * d) {
      ctx.ch.live(L(`You: ${dec(len, 1)} mm · sphere fit: ${dec(d, 1)} mm · difference ${dec(diff, 1)} mm (${pct}%).`, `Jij: ${dec(len, 1)} mm · bolfit: ${dec(d, 1)} mm · verschil ${dec(diff, 1)} mm (${pct}%).`));
      showSpheres(ctx, head);
      ctx.ch.win();
    } else ctx.ch.live(len < d ? L(`On the femoral head, but ${dec(len, 1)} mm is short of its widest part. Try straight across the ball.`, `Op de heupkop, maar ${dec(len, 1)} mm is korter dan het breedste deel. Probeer recht over de bol.`)
      : L(`On the femoral head, but ${dec(len, 1)} mm is more than its widest part. Try straight across the ball.`, `Op de heupkop, maar ${dec(len, 1)} mm is meer dan het breedste deel. Probeer recht over de bol.`));
  }
  function renderList(ctx) { ctx.list.textContent = ctx.meas.map((m, i) => `${i + 1} · ${m}`).join('   '); }
  function showSpheres(ctx, only) {
    if (!ctx.hip) return;
    for (const h of Lab.heads(ctx.hip)) {
      if (only && h !== only) continue;
      if (ctx.spheres.children.some((s) => s.userData.h === h)) continue;
      const s = new THREE.Mesh(new THREE.SphereGeometry(h.r, 28, 18), new THREE.MeshBasicMaterial({ color: 0x9FDBFF, wireframe: true, transparent: true, opacity: 0.45 }));
      s.position.fromArray(h.c); s.userData.h = h;
      ctx.spheres.add(s);
      ctx.labels.add(new THREE.Vector3(h.c[0], h.c[1] + h.r + 4, h.c[2]), L(`sphere fit Ø ${dec(2 * h.r, 1)} mm`, `bolfit Ø ${dec(2 * h.r, 1)} mm`));
    }
  }
  function autoCal(ctx) {
    const h = Lab.heads(ctx.hip)[0];
    if (!h) return;
    const c = new THREE.Vector3().fromArray(h.c), u = new THREE.Vector3(1, 0, 0);
    addCal(ctx, c.clone().addScaledVector(u, -h.r), c.clone().addScaledVector(u, h.r), false);
  }
})();
