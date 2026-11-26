/* 06 · Software: an ML engineering bench drawn in 2D. Train a small network, compress it, serve it, run the test suite.
   Everything is computed in the browser: a from-scratch MLP with Adam, weight quantisation and pruning, a queue simulation. */
(function () {
  'use strict';
  const Lab = window.Lab, Geo = Lab.Geo, ui = Lab.ui, L = Lab.L, $$ = Lab.$$, esc = Lab.esc, clamp = Lab.clamp;
  const dec = (v, d) => Lab.fmt(v, d);
  const pct = (v, d) => dec(v * 100, d || 0) + '%';
  const ML = Lab.ml = {};

  /* ---------- data ---------- */
  function randn(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  const CLASSES = { spiral: 3, circles: 2, xor: 2, moons: 2 };
  ML.data = function (kind, noise, seed) {
    const r = Geo.rng(seed), N = 360, K = CLASSES[kind], X = new Float64Array(N * 2), y = new Int32Array(N);
    for (let i = 0; i < N; i++) {
      let a = 0, b = 0, c = 0;
      if (kind === 'spiral') { c = i % 3; const t = Math.floor(i / 3) / (N / 3), ang = c * 2 * Math.PI / 3 + t * 7.5 + randn(r) * noise * 0.9, rad = 0.08 + t * 0.92; a = rad * Math.cos(ang); b = rad * Math.sin(ang); }
      else if (kind === 'circles') { c = i % 2; const rad = (c ? 0.8 : 0.3) + randn(r) * noise * 0.35, ang = r() * 2 * Math.PI; a = rad * Math.cos(ang); b = rad * Math.sin(ang); }
      else if (kind === 'xor') { a = r() * 2 - 1; b = r() * 2 - 1; c = a * b > 0 ? 0 : 1; a += randn(r) * noise * 0.3; b += randn(r) * noise * 0.3; }
      else { c = i % 2; const t = r() * Math.PI, u = c ? 1 - Math.cos(t) : Math.cos(t), v = c ? 0.5 - Math.sin(t) : Math.sin(t); a = (u - 0.5) * 0.85 + randn(r) * noise * 0.3; b = (v - 0.25) * 0.85 + randn(r) * noise * 0.3; }
      X[i * 2] = a; X[i * 2 + 1] = b; y[i] = c;
    }
    const idx = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    const take = (ids) => { const XX = new Float64Array(ids.length * 2), yy = new Int32Array(ids.length); ids.forEach((k, j) => { XX[j * 2] = X[k * 2]; XX[j * 2 + 1] = X[k * 2 + 1]; yy[j] = y[k]; }); return { X: XX, y: yy, n: ids.length }; };
    const nTr = Math.round(N * 0.7);
    return { K, train: take(idx.slice(0, nTr)), test: take(idx.slice(nTr)) };
  };

  /* ---------- a small multilayer perceptron, trained with Adam ---------- */
  function MLP(sizes, seed) {
    const r = Geo.rng(seed);
    this.sizes = sizes; this.L = sizes.length - 1; this.t = 0;
    this.W = []; this.b = []; this.mW = []; this.vW = []; this.mb = []; this.vb = [];
    for (let l = 0; l < this.L; l++) {
      const nin = sizes[l], nout = sizes[l + 1], W = new Float64Array(nin * nout), s = Math.sqrt(2 / (nin + nout));
      for (let i = 0; i < W.length; i++) W[i] = randn(r) * s;
      this.W.push(W); this.b.push(new Float64Array(nout));
      this.mW.push(new Float64Array(W.length)); this.vW.push(new Float64Array(W.length)); this.mb.push(new Float64Array(nout)); this.vb.push(new Float64Array(nout));
    }
  }
  MLP.prototype.params = function () { let n = 0; for (let l = 0; l < this.L; l++) n += this.W[l].length + this.b[l].length; return n; };
  MLP.forward = function (sizes, W, b, X, n) {
    let A = X;
    for (let l = 0; l < sizes.length - 1; l++) {
      const nin = sizes[l], nout = sizes[l + 1], Z = new Float64Array(n * nout), Wl = W[l], bl = b[l], last = l === sizes.length - 2;
      for (let k = 0; k < n; k++) {
        const ki = k * nin, ko = k * nout;
        for (let j = 0; j < nout; j++) { let s = bl[j]; for (let i = 0; i < nin; i++) s += A[ki + i] * Wl[i * nout + j]; Z[ko + j] = last ? s : Math.tanh(s); }
      }
      A = Z;
    }
    return A;
  };
  MLP.prototype.grad = function (X, y, n) {
    const S = this.sizes, Lc = this.L, A = [X];
    for (let l = 0; l < Lc; l++) {
      const nin = S[l], nout = S[l + 1], prev = A[l], cur = new Float64Array(n * nout), W = this.W[l], b = this.b[l];
      for (let k = 0; k < n; k++) for (let j = 0; j < nout; j++) { let s = b[j]; for (let i = 0; i < nin; i++) s += prev[k * nin + i] * W[i * nout + j]; cur[k * nout + j] = l < Lc - 1 ? Math.tanh(s) : s; }
      A.push(cur);
    }
    const K = S[Lc], out = A[Lc], d = new Float64Array(n * K);
    let loss = 0, correct = 0;
    for (let k = 0; k < n; k++) {
      let mx = -Infinity;
      for (let j = 0; j < K; j++) mx = Math.max(mx, out[k * K + j]);
      let sum = 0;
      for (let j = 0; j < K; j++) { const e = Math.exp(out[k * K + j] - mx); d[k * K + j] = e; sum += e; }
      let best = 0;
      for (let j = 0; j < K; j++) { d[k * K + j] /= sum; if (d[k * K + j] > d[k * K + best]) best = j; }
      loss -= Math.log(Math.max(d[k * K + y[k]], 1e-12));
      if (best === y[k]) correct++;
      d[k * K + y[k]] -= 1;
    }
    for (let i = 0; i < d.length; i++) d[i] /= n;
    const gW = new Array(Lc), gb = new Array(Lc);
    let delta = d;
    for (let l = Lc - 1; l >= 0; l--) {
      const nin = S[l], nout = S[l + 1], prev = A[l], W = this.W[l], GW = new Float64Array(nin * nout), GB = new Float64Array(nout);
      for (let k = 0; k < n; k++) for (let j = 0; j < nout; j++) { const dj = delta[k * nout + j]; if (dj === 0) continue; GB[j] += dj; for (let i = 0; i < nin; i++) GW[i * nout + j] += prev[k * nin + i] * dj; }
      if (l > 0) {
        const nd = new Float64Array(n * nin);
        for (let k = 0; k < n; k++) for (let i = 0; i < nin; i++) { let s = 0; for (let j = 0; j < nout; j++) s += W[i * nout + j] * delta[k * nout + j]; const a = prev[k * nin + i]; nd[k * nin + i] = s * (1 - a * a); }
        delta = nd;
      }
      gW[l] = GW; gb[l] = GB;
    }
    return { loss: loss / n, acc: correct / n, gW, gb };
  };
  MLP.prototype.step = function (X, y, n, lr) {
    const g = this.grad(X, y, n);
    this.t++;
    const b1 = 0.9, b2 = 0.999, eps = 1e-8, c1 = 1 - Math.pow(b1, this.t), c2 = 1 - Math.pow(b2, this.t);
    for (let l = 0; l < this.L; l++) {
      for (const [P, G, M, V] of [[this.W[l], g.gW[l], this.mW[l], this.vW[l]], [this.b[l], g.gb[l], this.mb[l], this.vb[l]]]) {
        for (let i = 0; i < P.length; i++) { M[i] = b1 * M[i] + (1 - b1) * G[i]; V[i] = b2 * V[i] + (1 - b2) * G[i] * G[i]; P[i] -= lr * (M[i] / c1) / (Math.sqrt(V[i] / c2) + eps); }
      }
    }
    return g;
  };
  ML.MLP = MLP;
  ML.accuracy = function (sizes, W, b, D) {
    const out = MLP.forward(sizes, W, b, D.X, D.n), K = sizes[sizes.length - 1];
    let c = 0;
    for (let k = 0; k < D.n; k++) { let best = 0; for (let j = 1; j < K; j++) if (out[k * K + j] > out[k * K + best]) best = j; if (best === D.y[k]) c++; }
    return c / D.n;
  };
  /* global magnitude pruning of weights, then symmetric per-layer quantisation; biases stay float */
  ML.compress = function (net, bits, prune) {
    const all = [];
    net.W.forEach((W) => W.forEach((v) => all.push(Math.abs(v))));
    all.sort((a, b) => a - b);
    const thr = prune > 0 ? all[Math.min(all.length - 1, Math.floor(all.length * prune))] : -1;
    let nz = 0;
    const W = net.W.map((Wl) => {
      let mx = 0;
      for (const v of Wl) mx = Math.max(mx, Math.abs(v));
      const q = bits >= 32 ? 0 : Math.pow(2, bits - 1) - 1, s = q ? mx / q : 0, out = new Float64Array(Wl.length);
      for (let i = 0; i < Wl.length; i++) { let v = Wl[i]; if (prune > 0 && Math.abs(v) <= thr) v = 0; else if (q) v = Math.round(v / s) * s; out[i] = v; if (v !== 0) nz++; }
      return out;
    });
    const nb = net.b.reduce((s, x) => s + x.length, 0), nw = net.W.reduce((s, x) => s + x.length, 0);
    return { W, b: net.b.map((x) => Float64Array.from(x)), nz, nw, f32: (nw + nb) * 4, bytes: Math.ceil(nz * Math.min(bits, 32) / 8) + (prune > 0 ? nz : 0) + nb * 4 };
  };

  /* ---------- a discrete-event simulation of an inference service ---------- */
  ML.simulate = function (o) {
    const r = Geo.rng(o.seed || 9), T = (o.seconds || 30) * 1000, arr = [];
    let t = 0;
    for (;;) { t += -Math.log(1 - r()) / (o.rate / 1000); if (t > T) break; arr.push(t); }
    const free = new Array(o.workers).fill(0), q = [], lat = [], trace = [];
    let ai = 0, busy = 0, dropped = 0, nextTrace = 0, now = 0, maxQ = 0;
    while (ai < arr.length || q.length) {
      let wi = 0;
      for (let i = 1; i < free.length; i++) if (free[i] < free[wi]) wi = i;
      const tArr = ai < arr.length ? arr[ai] : Infinity, tWork = q.length ? Math.max(free[wi], q[0]) : Infinity;
      if (tArr <= tWork) { now = tArr; if (q.length >= 2000) dropped++; else q.push(tArr); ai++; }
      else {
        now = tWork;
        const items = q.splice(0, Math.min(o.batch, q.length)), svc = o.base + o.perItem * items.length, done = now + svc;
        free[wi] = done; busy += svc;
        for (const a of items) lat.push(done - a);
      }
      maxQ = Math.max(maxQ, q.length);
      while (nextTrace <= now && nextTrace <= T) { trace.push(q.length); nextTrace += 100; }
    }
    lat.sort((a, b) => a - b);
    const P = (p) => (lat.length ? lat[Math.min(lat.length - 1, Math.floor(p * lat.length))] : 0);
    return { arrivals: arr.length, served: lat.length, dropped, p50: P(0.5), p95: P(0.95), p99: P(0.99), maxQ, util: busy / (o.workers * Math.max(T, now)), lat, trace, T, tput: lat.length / (Math.max(T, now) / 1000) };
  };

  /* ---------- the room ---------- */
  const STAGES = () => [
    { t: L('Train', 'Train'), d: L('PyTorch and MONAI, multi-GPU training with DDP on SLURM clusters.', 'PyTorch en MONAI, training op meerdere GPU’s met DDP op SLURM-clusters.'), s: 'done' },
    { t: L('Distill', 'Distilleer'), d: L('A large teacher trains a small student. Published at a CVPR workshop in 2025.', 'Een groot teacher-model traint een klein student-model. Gepubliceerd op een CVPR-workshop in 2025.'), s: 'done' },
    { t: L('Prune', 'Prune'), d: L('Remove what the network does not need: low-rank pruning with Beta-Rank (arXiv 2023).', 'Verwijder wat het netwerk niet nodig heeft: low-rank-pruning met Beta-Rank (arXiv 2023).'), s: 'done' },
    { t: L('Export', 'Exporteer'), d: L('ONNX export so the model runs outside Python.', 'ONNX-export zodat het model buiten Python draait.'), s: 'done' },
    { t: L('Optimise', 'Optimaliseer'), d: L('TensorRT engines on GPU; int8 quantisation for CPU services is being built now.', 'TensorRT-engines op GPU; int8-kwantisatie voor CPU-services is nu in aanbouw.'), s: 'done' },
    { t: L('Serve', 'Serveer'), d: L('A FastAPI service with a job queue, packaged in Docker and deployed on Kubernetes. Building now.', 'Een FastAPI-service met een taakwachtrij, verpakt in Docker en uitgerold op Kubernetes. Nu in aanbouw.'), s: 'build' },
    { t: L('Monitor', 'Monitor'), d: L('Model registry in MLflow, Prometheus and Grafana dashboards, alerts when incoming scans drift. Building now.', 'Modelregister in MLflow, dashboards in Prometheus en Grafana, meldingen als binnenkomende scans afdrijven. Nu in aanbouw.'), s: 'build' }
  ];
  const LRS = [0.003, 0.01, 0.03, 0.1];
  const BITS = [32, 16, 8, 6, 4, 3, 2];
  const COLORS = [[159, 219, 255], [234, 217, 181], [91, 132, 255]];

  Lab.makeRoom('software', {
    noGL: true,
    setup(ctx) {
      ctx.tab = 'train'; ctx.kind = 'spiral'; ctx.width = 16; ctx.lrI = 2; ctx.noise = 0.2; ctx.bits = 32; ctx.prune = 0;
      ctx.rate = 250; ctx.workers = 1; ctx.batch = 1; ctx.useComp = true; ctx.loss = []; ctx.done = { train: false, compress: false, serve: false };
      ctx.canvas = document.createElement('canvas'); ctx.canvas.className = 'sw-canvas';
      ctx.canvas.setAttribute('role', 'img'); ctx.canvas.setAttribute('aria-label', L('Live plots of the model, its decision regions and the service', 'Live grafieken van het model, de beslisgebieden en de service'));
      Object.assign(ctx.canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      ctx.inst.appendChild(ctx.canvas);
      ctx.off = document.createElement('canvas'); ctx.off.width = ctx.off.height = 72;
      ctx.pipe = ui.div('sw-pipe'); ctx.pipe.hidden = true;
      ctx.pipe.innerHTML = `<div class="pipe-flow">${STAGES().map((s, i) => `<div class="pf ${s.s === 'done' ? 'res' : 'bld'}" data-i="${i}"><i class="dot"></i><span>${esc(s.t)}</span></div>`).join('')}</div>`;
      ctx.term = ui.div('term'); ctx.term.hidden = true;
      ctx.term.innerHTML = `<span class="dim">$ npm test   ${L('# press “Run the test suite” in the notes', '# klik op “Draai de testsuite” in de notities')}</span>`;
      ctx.inst.append(ctx.pipe, ctx.term);
      ctx.spec.textContent = L('From-scratch MLP · Adam · quantisation · queue simulation', 'MLP vanaf nul · Adam · kwantisatie · wachtrijsimulatie');
      const P = ctx.panel;
      ctx.tabSeg = ui.seg({ label: L('Bench', 'Bank'), options: [['train', L('Train', 'Train')], ['compress', L('Compress', 'Comprimeer')], ['serve', L('Serve', 'Serveer')], ['ship', L('Ship', 'Lever op')]], value: 'train', onChange: (v) => setTab(ctx, v) });
      P.appendChild(ctx.tabSeg.el);
      ctx.box = { train: ui.div('ctl'), compress: ui.div('ctl'), serve: ui.div('ctl'), ship: ui.div('ctl') };
      Object.values(ctx.box).forEach((b) => P.appendChild(b));
      buildTrain(ctx); buildCompress(ctx); buildServe(ctx); buildShip(ctx);
      setTab(ctx, 'train');
      reset(ctx, true);
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { ctx.dirty = true; }).observe(ctx.inst);
      ctx.actions.appendChild(ui.btn(L('Show me', 'Laat zien'), 'ghost', () => showMe(ctx)));
    },
    enter(ctx) { ctx.active = true; ctx.dirty = true; if (!ctx.loopOn) { ctx.loopOn = true; requestAnimationFrame((t) => loop(ctx, t)); } },
    exit(ctx) { ctx.active = false; }
  });

  function buildTrain(ctx) {
    const B = ctx.box.train;
    B.appendChild(ui.seg({ label: L('Dataset', 'Dataset'), options: [['spiral', L('Spiral', 'Spiraal')], ['circles', L('Circles', 'Cirkels')], ['xor', 'XOR'], ['moons', L('Moons', 'Manen')]], value: 'spiral', onChange: (v) => { ctx.kind = v; reset(ctx, true); } }).el);
    B.appendChild(ui.slider({ label: L('Hidden width', 'Breedte'), min: 4, max: 32, step: 2, value: 16, fmt: (v) => v + L(' units', ' eenheden'), onInput: (v) => { ctx.width = v; reset(ctx, true); } }).el);
    B.appendChild(ui.slider({ label: L('Learning rate', 'Leersnelheid'), min: 0, max: 3, step: 1, value: 2, fmt: (v) => String(LRS[v]).replace('.', Lab.lang === 'nl' ? ',' : '.'), onInput: (v) => { ctx.lrI = v; } }).el);
    B.appendChild(ui.slider({ label: L('Noise', 'Ruis'), min: 0, max: 0.4, step: 0.05, value: 0.2, fmt: (v) => dec(v, 2), onInput: (v) => { ctx.noise = v; reset(ctx, true); } }).el);
    const row = ui.div('cta');
    ctx.runBtn = ui.btn(L('Pause', 'Pauze'), '', () => { ctx.training = !ctx.training; ctx.runBtn.textContent = ctx.training ? L('Pause', 'Pauze') : L('Train', 'Train'); });
    row.append(ctx.runBtn, ui.btn(L('Reset weights', 'Nieuwe gewichten'), 'ghost', () => reset(ctx, true)));
    B.appendChild(row);
    ctx.tStats = ui.div('stats'); B.appendChild(ctx.tStats);
    B.appendChild(ui.div('probe', L('Two hidden layers with tanh, softmax output, full-batch Adam on 70% of the points; the other 30% (hollow dots) are the test set the model never trains on.', 'Twee verborgen lagen met tanh, softmax-uitvoer, Adam op 70% van de punten; de andere 30% (holle stippen) is de testset waarop het model nooit traint.')));
  }
  function buildCompress(ctx) {
    const B = ctx.box.compress;
    ctx.bitSeg = ui.seg({ label: L('Weight bits', 'Bits per gewicht'), options: BITS.map((b) => [b, b === 32 ? 'float32' : String(b)]), value: 32, onChange: (v) => { ctx.bits = +v; ctx.dirty = true; checkCompress(ctx); } });
    B.appendChild(ctx.bitSeg.el);
    ctx.pruneSl = ui.slider({ label: L('Prune', 'Prune'), min: 0, max: 90, step: 5, value: 0, fmt: (v) => v + '%', onInput: (v) => { ctx.prune = v / 100; ctx.dirty = true; checkCompress(ctx); } });
    B.appendChild(ctx.pruneSl.el);
    ctx.cStats = ui.div('stats'); B.appendChild(ctx.cStats);
    B.appendChild(ui.div('probe', L('Pruning removes the smallest weights across the network; quantisation stores each layer’s weights as integers with one scale. Size counts one extra byte per kept weight for the sparse index when pruning. If 4 bits hurts too much, try another hidden width and retrain.', 'Pruning verwijdert de kleinste gewichten in het hele netwerk; kwantisatie slaat de gewichten per laag op als gehele getallen met één schaal. Bij pruning telt de grootte één extra byte per behouden gewicht voor de index. Kost 4 bits te veel? Probeer een andere breedte en train opnieuw.')));
  }
  function buildServe(ctx) {
    const B = ctx.box.serve;
    const re = () => { clearTimeout(ctx.st); ctx.st = setTimeout(() => simulate(ctx), 60); };
    B.appendChild(ui.slider({ label: L('Requests', 'Verzoeken'), min: 50, max: 500, step: 10, value: 250, fmt: (v) => v + ' /s', onInput: (v) => { ctx.rate = v; re(); } }).el);
    B.appendChild(ui.slider({ label: L('Workers', 'Workers'), min: 1, max: 6, step: 1, value: 1, fmt: (v) => String(v), onInput: (v) => { ctx.workers = v; re(); } }).el);
    B.appendChild(ui.slider({ label: L('Max batch', 'Max. batch'), min: 1, max: 32, step: 1, value: 1, fmt: (v) => String(v), onInput: (v) => { ctx.batch = v; re(); } }).el);
    B.appendChild(ui.toggle({ label: L('Serve the compressed model', 'Serveer het gecomprimeerde model'), value: true, onChange: (v) => { ctx.useComp = v; re(); } }).el);
    ctx.sStats = ui.div('stats'); B.appendChild(ctx.sStats);
    ctx.sNote = ui.div('probe'); B.appendChild(ctx.sNote);
  }
  function buildShip(ctx) {
    const B = ctx.box.ship;
    B.appendChild(ui.div('probe', L('The road from a trained model to a running service. Click a stage.', 'De weg van een getraind model naar een draaiende service. Klik op een stap.')));
    const list = ui.div('pipe', STAGES().map((s, i) => `<button type="button" data-i="${i}"><span class="pn">${i + 1}</span><span class="pt">${esc(s.t)}</span><span class="ps ${s.s === 'done' ? '' : 'b'}">${s.s === 'done' ? L('done in research', 'gedaan in onderzoek') : L('building now', 'nu in aanbouw')}</span></button><p class="pd" data-d="${i}" hidden>${esc(s.d)}</p>`).join(''));
    B.appendChild(list);
    $$('button', list).forEach((b) => b.addEventListener('click', () => {
      const i = b.dataset.i;
      $$('button', list).forEach((x) => x.classList.toggle('on', x === b));
      $$('[data-d]', list).forEach((p) => { p.hidden = p.dataset.d !== i; });
      $$('.pf', ctx.pipe).forEach((p) => p.classList.toggle('on', p.dataset.i === i));
    }));
    B.appendChild(ui.h(L('Tests', 'Tests')));
    const row = ui.div('cta'); row.appendChild(ui.btn(L('Run the test suite', 'Draai de testsuite'), '', () => runTests(ctx))); B.appendChild(row);
    ctx.testList = document.createElement('ul'); ctx.testList.className = 'tests'; B.appendChild(ctx.testList);
    ctx.siteNums = ui.div('probe'); B.appendChild(ctx.siteNums);
  }
  function setTab(ctx, t) {
    ctx.tab = t;
    Object.entries(ctx.box).forEach(([k, b]) => { b.hidden = k !== t; });
    ctx.pipe.hidden = ctx.term.hidden = t !== 'ship';
    if (t === 'serve') simulate(ctx);
    if (t === 'compress') checkCompress(ctx);
    if (t === 'ship') siteNumbers(ctx);
    ctx.dirty = true;
  }
  function reset(ctx, keepRunning) {
    ctx.D = ML.data(ctx.kind, ctx.noise, 3);
    ctx.net = new MLP([2, ctx.width, ctx.width, ctx.D.K], 17 + ctx.width);
    ctx.loss = []; ctx.trainAcc = 0; ctx.testAcc = 0; ctx.msStep = 0; ctx.bestTest = 0;
    ctx.training = keepRunning !== false;
    if (ctx.runBtn) ctx.runBtn.textContent = ctx.training ? L('Pause', 'Pauze') : L('Train', 'Train');
    ctx.dirty = true;
  }
  function loop(ctx, t) {
    if (!ctx.active) { ctx.loopOn = false; return; }
    requestAnimationFrame((tt) => loop(ctx, tt));
    if (ctx.training && ctx.tab !== 'serve' && ctx.tab !== 'ship') {
      const t0 = performance.now(), D = ctx.D.train;
      let g;
      for (let i = 0; i < 3; i++) g = ctx.net.step(D.X, D.y, D.n, LRS[ctx.lrI]);
      ctx.msStep = (performance.now() - t0) / 3;
      ctx.loss.push(g.loss); if (ctx.loss.length > 600) ctx.loss.shift();
      ctx.trainAcc = g.acc;
      ctx.frameN = (ctx.frameN || 0) + 1;
      if (ctx.frameN % 4 === 0) { ctx.testAcc = ML.accuracy(ctx.net.sizes, ctx.net.W, ctx.net.b, ctx.D.test); ctx.dirty = true; checkTrain(ctx); }
      if (ctx.net.t >= 3000) { ctx.training = false; ctx.runBtn.textContent = L('Train', 'Train'); }
    }
    if (ctx.dirty) { ctx.dirty = false; draw(ctx); stats(ctx); }
  }
  function compressed(ctx) {
    if (!ctx.cache || ctx.cache.t !== ctx.net.t || ctx.cache.bits !== ctx.bits || ctx.cache.prune !== ctx.prune || ctx.cache.net !== ctx.net) {
      const c = ML.compress(ctx.net, ctx.bits, ctx.prune);
      c.acc = ML.accuracy(ctx.net.sizes, c.W, c.b, ctx.D.test);
      ctx.cache = { t: ctx.net.t, bits: ctx.bits, prune: ctx.prune, net: ctx.net, c };
    }
    return ctx.cache.c;
  }
  function stats(ctx) {
    if (ctx.tab === 'train') {
      ctx.tStats.innerHTML = [[L('Step', 'Stap'), dec(ctx.net.t)], [L('Loss', 'Verlies'), ctx.loss.length ? dec(ctx.loss[ctx.loss.length - 1], 3) : '–'], [L('Train acc.', 'Train-nauwk.'), pct(ctx.trainAcc)],
        [L('Test acc.', 'Test-nauwk.'), pct(ctx.testAcc)], [L('Parameters', 'Parameters'), dec(ctx.net.params())], [L('Time / step', 'Tijd / stap'), dec(ctx.msStep, 2) + ' ms']].map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('');
    }
    if (ctx.tab === 'compress') {
      const c = compressed(ctx);
      ctx.cStats.innerHTML = [[L('Float32 size', 'Grootte float32'), dec(c.f32 / 1024, 2) + ' KB'], [L('Stored now', 'Nu opgeslagen'), dec(c.bytes / 1024, 2) + ' KB'], [L('Kept weights', 'Behouden gewichten'), dec(c.nz) + ' / ' + dec(c.nw)],
        [L('Test acc. float', 'Test-nauwk. float'), pct(ctx.testAcc)], [L('Test acc. now', 'Test-nauwk. nu'), pct(c.acc)], [L('Drop', 'Verlies'), dec((ctx.testAcc - c.acc) * 100, 1) + L(' pts', ' ptn')]].map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('');
    }
  }
  /* ---------- drawing ---------- */
  function draw(ctx) {
    const cv = ctx.canvas, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (ctx.tab === 'train' || ctx.tab === 'compress') drawModel(ctx, g, W, H);
    else if (ctx.tab === 'serve') drawServe(ctx, g, W, H);
  }
  function drawModel(ctx, g, W, H) {
    const useC = ctx.tab === 'compress', c = useC ? compressed(ctx) : null, Wt = useC ? c.W : ctx.net.W, Bt = useC ? c.b : ctx.net.b, sizes = ctx.net.sizes, K = ctx.D.K;
    const side = Math.max(120, Math.min(H - 250, W - 80, 600)), x0 = (W - side) / 2, y0 = 104, G = 72, R = 1.2;
    const grid = new Float64Array(G * G * 2);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { grid[(j * G + i) * 2] = -R + (i + 0.5) / G * 2 * R; grid[(j * G + i) * 2 + 1] = R - (j + 0.5) / G * 2 * R; }
    const out = MLP.forward(sizes, Wt, Bt, grid, G * G), og = ctx.off.getContext('2d'), img = og.createImageData(G, G);
    for (let k = 0; k < G * G; k++) {
      let best = 0, mx = -Infinity, sum = 0;
      for (let j = 0; j < K; j++) if (out[k * K + j] > mx) { mx = out[k * K + j]; best = j; }
      for (let j = 0; j < K; j++) sum += Math.exp(out[k * K + j] - mx);
      const conf = 1 / sum, a = 0.16 + 0.42 * clamp((conf - 1 / K) / (1 - 1 / K), 0, 1), col = COLORS[best];
      img.data[k * 4] = 9 + (col[0] - 9) * a; img.data[k * 4 + 1] = 21 + (col[1] - 21) * a; img.data[k * 4 + 2] = 56 + (col[2] - 56) * a; img.data[k * 4 + 3] = 255;
    }
    og.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(ctx.off, x0, y0, side, side);
    g.strokeStyle = 'rgba(159,219,255,.35)'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, side - 1, side - 1);
    const map = (a, b) => [x0 + (a + R) / (2 * R) * side, y0 + (R - b) / (2 * R) * side];
    for (const [D, test] of [[ctx.D.train, false], [ctx.D.test, true]]) {
      for (let k = 0; k < D.n; k++) {
        const [px, py] = map(D.X[k * 2], D.X[k * 2 + 1]), col = COLORS[D.y[k]];
        g.beginPath(); g.arc(px, py, test ? 3.6 : 3, 0, Math.PI * 2);
        if (test) { g.strokeStyle = `rgb(${col})`; g.lineWidth = 1.6; g.stroke(); }
        else { g.fillStyle = `rgb(${col})`; g.fill(); g.strokeStyle = 'rgba(4,10,31,.9)'; g.lineWidth = 1; g.stroke(); }
      }
    }
    g.font = '12px "DM Mono", monospace'; g.fillStyle = '#A9B7D6'; g.textAlign = 'left';
    const head = useC ? L(`${ctx.bits === 32 ? 'float32' : ctx.bits + '-bit'} weights · ${Math.round(ctx.prune * 100)}% pruned · test accuracy ${pct(c.acc)}`, `${ctx.bits === 32 ? 'float32' : ctx.bits + '-bit'} gewichten · ${Math.round(ctx.prune * 100)}% geprund · testnauwkeurigheid ${pct(c.acc)}`)
      : L(`step ${dec(ctx.net.t)} · train ${pct(ctx.trainAcc)} · test ${pct(ctx.testAcc)}`, `stap ${dec(ctx.net.t)} · train ${pct(ctx.trainAcc)} · test ${pct(ctx.testAcc)}`);
    g.fillText(head, x0, y0 - 10);
    const ly = y0 + side + 22, lh = 56;
    if (ctx.loss.length > 1) {
      const mxL = Math.max(...ctx.loss), mnL = Math.min(...ctx.loss);
      g.strokeStyle = 'rgba(159,219,255,.25)'; g.beginPath(); g.moveTo(x0, ly + lh); g.lineTo(x0 + side, ly + lh); g.stroke();
      g.strokeStyle = '#9FDBFF'; g.lineWidth = 1.5; g.beginPath();
      ctx.loss.forEach((v, i) => { const px = x0 + i / (ctx.loss.length - 1) * side, py = ly + lh - (v - mnL) / ((mxL - mnL) || 1) * lh; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
      g.stroke();
      g.fillStyle = '#A9B7D6'; g.fillText(L(`training loss ${dec(ctx.loss[ctx.loss.length - 1], 3)}`, `trainingsverlies ${dec(ctx.loss[ctx.loss.length - 1], 3)}`), x0, ly + lh + 18);
    }
  }
  function simulate(ctx) {
    const c = ctx.net ? compressed(ctx) : null, ratio = ctx.useComp && c ? c.bytes / c.f32 : 1;
    ctx.perItem = 0.35 + 2.4 * ratio;
    ctx.sim = ML.simulate({ rate: ctx.rate, workers: ctx.workers, batch: ctx.batch, base: 4, perItem: ctx.perItem, seconds: 30, seed: 9 });
    const s = ctx.sim, over = s.dropped > 0 || s.maxQ >= 1900;
    ctx.sStats.innerHTML = [['p50', dec(s.p50, 1) + ' ms'], ['p95', dec(s.p95, 1) + ' ms'], ['p99', dec(s.p99, 1) + ' ms'], [L('Throughput', 'Doorvoer'), dec(s.tput, 0) + ' /s'], [L('Busy', 'Bezet'), pct(Math.min(1, s.util))], [L('Dropped', 'Verloren'), dec(s.dropped)]].map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('');
    ctx.sNote.textContent = L(`Latency model: 4 ms per batch plus ${dec(ctx.perItem, 2)} ms per request for this model (${ctx.useComp && c ? `${ctx.bits === 32 ? 'float32' : ctx.bits + '-bit'}, ${Math.round(ctx.prune * 100)}% pruned` : 'float32'}). A simulation of a queue, not a real deployment.${over ? ' The queue overflows: add workers, batch more, or shrink the model.' : ''}`,
      `Latentiemodel: 4 ms per batch plus ${dec(ctx.perItem, 2)} ms per verzoek voor dit model (${ctx.useComp && c ? `${ctx.bits === 32 ? 'float32' : ctx.bits + '-bit'}, ${Math.round(ctx.prune * 100)}% geprund` : 'float32'}). Een simulatie van een wachtrij, geen echte uitrol.${over ? ' De wachtrij loopt over: voeg workers toe, batch meer of maak het model kleiner.' : ''}`);
    checkServe(ctx);
    ctx.dirty = true;
  }
  function drawServe(ctx, g, W, H) {
    const s = ctx.sim;
    if (!s) return;
    g.font = '12px "DM Mono", monospace'; g.textAlign = 'center';
    const boxes = [[L('clients', 'clients'), `${ctx.rate} /s`], [L('queue', 'wachtrij'), `max ${s.maxQ}`], [`${L('worker', 'worker')} × ${ctx.workers}`, `${L('batch', 'batch')} ≤ ${ctx.batch}`], [L('responses', 'antwoorden'), `${dec(s.tput, 0)} /s`]];
    const bw = Math.min(150, (W - 80) / 4.6), gap = (W - 80 - bw * 4) / 3, by = 100, bh = 58;
    boxes.forEach(([a, b], i) => {
      const x = 40 + i * (bw + gap);
      g.strokeStyle = i === 2 ? '#9FDBFF' : 'rgba(159,219,255,.45)'; g.lineWidth = i === 2 ? 2 : 1; g.strokeRect(x, by, bw, bh);
      g.fillStyle = '#EEF1F7'; g.fillText(a, x + bw / 2, by + 24); g.fillStyle = '#9FDBFF'; g.fillText(b, x + bw / 2, by + 43);
      if (i < 3) { g.strokeStyle = 'rgba(159,219,255,.45)'; g.beginPath(); g.moveTo(x + bw + 6, by + bh / 2); g.lineTo(x + bw + gap - 6, by + bh / 2); g.stroke(); g.beginPath(); g.moveTo(x + bw + gap - 6, by + bh / 2); g.lineTo(x + bw + gap - 12, by + bh / 2 - 4); g.lineTo(x + bw + gap - 12, by + bh / 2 + 4); g.closePath(); g.fillStyle = 'rgba(159,219,255,.6)'; g.fill(); }
    });
    const cy = by + bh + 60, cw = (W - 120) / 2, ch = Math.max(120, H - cy - 90);
    const axes = (x, title) => { g.strokeStyle = 'rgba(159,219,255,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, cy); g.lineTo(x, cy + ch); g.lineTo(x + cw, cy + ch); g.stroke(); g.fillStyle = '#A9B7D6'; g.textAlign = 'left'; g.fillText(title, x, cy - 10); };
    const x1 = 40, x2 = 80 + cw;
    axes(x1, L('queue length over 30 s', 'lengte van de wachtrij over 30 s'));
    const mq = Math.max(1, ...s.trace);
    g.strokeStyle = '#9FDBFF'; g.lineWidth = 1.5; g.beginPath();
    s.trace.forEach((v, i) => { const px = x1 + i / Math.max(1, s.trace.length - 1) * cw, py = cy + ch - v / mq * ch; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
    g.stroke();
    g.fillStyle = '#A9B7D6'; g.fillText(String(mq), x1 + 4, cy + 12);
    axes(x2, L('latency per request (ms)', 'latentie per verzoek (ms)'));
    const top = Math.max(60, Math.min(s.p99 * 1.3, 2000)), bins = 40, hist = new Array(bins).fill(0);
    for (const v of s.lat) hist[Math.min(bins - 1, Math.floor(v / top * bins))]++;
    const mh = Math.max(1, ...hist);
    hist.forEach((c, i) => { const bwid = cw / bins, hh = c / mh * (ch - 10); g.fillStyle = 'rgba(159,219,255,.55)'; g.fillRect(x2 + i * bwid + 1, cy + ch - hh, bwid - 2, hh); });
    const mark = (v, col, label) => { if (v > top) return; const px = x2 + v / top * cw; g.strokeStyle = col; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(px, cy); g.lineTo(px, cy + ch); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.fillText(label, px + 4, cy + 14); };
    mark(40, '#E2A85A', L('target 40', 'doel 40'));
    mark(s.p95, '#EEF1F7', 'p95');
    g.fillStyle = '#A9B7D6'; g.textAlign = 'right'; g.fillText(dec(top, 0) + ' ms', x2 + cw, cy + ch + 16); g.textAlign = 'left'; g.fillText('0', x2, cy + ch + 16);
  }
  /* ---------- challenge ---------- */
  function liveSteps(ctx) {
    const d = ctx.done, m = (ok) => (ok ? '✓' : '·');
    ctx.ch.live(`${m(d.train)} ${L('Train: spiral test accuracy ≥ 90%', 'Train: testnauwkeurigheid spiraal ≥ 90%')}\n${m(d.compress)} ${L('Compress: ≤ 4 bits, drop ≤ 2 points', 'Comprimeer: ≤ 4 bits, verlies ≤ 2 punten')}\n${m(d.serve)} ${L('Serve: 250 /s on 1 worker, p95 < 40 ms', 'Serveer: 250 /s op 1 worker, p95 < 40 ms')}`);
    if (d.train && d.compress && d.serve) ctx.ch.win();
  }
  function checkTrain(ctx) { if (!ctx.done.train && ctx.kind === 'spiral' && ctx.testAcc >= 0.9) { ctx.done.train = true; liveSteps(ctx); } }
  function checkCompress(ctx) {
    if (!ctx.net) return;
    const c = compressed(ctx);
    if (!ctx.done.compress && ctx.kind === 'spiral' && ctx.testAcc >= 0.9 && ctx.bits <= 4 && ctx.testAcc - c.acc <= 0.02) { ctx.done.compress = true; liveSteps(ctx); }
    ctx.dirty = true;
  }
  function checkServe(ctx) {
    const s = ctx.sim;
    if (!ctx.done.serve && ctx.rate >= 250 && ctx.workers === 1 && s.p95 < 40 && s.dropped === 0) { ctx.done.serve = true; liveSteps(ctx); }
  }
  function showMe(ctx) {
    ctx.ch.live(L('Training the spiral, then compressing to 6 bits and batching up to 16 requests…', 'Spiraal trainen, daarna comprimeren naar 6 bits en tot 16 verzoeken per batch…'));
    if (ctx.kind !== 'spiral') { ctx.kind = 'spiral'; reset(ctx, true); }
    setTimeout(() => {
      const D = ctx.D.train;
      while (ctx.net.t < 600) ctx.net.step(D.X, D.y, D.n, 0.03);
      ctx.testAcc = ML.accuracy(ctx.net.sizes, ctx.net.W, ctx.net.b, ctx.D.test);
      checkTrain(ctx);
      ctx.bits = 6; ctx.bitSeg.set(6); ctx.batch = 16; ctx.useComp = true;
      ctx.tabSeg.set('serve', true);
      liveSteps(ctx);
      if (!ctx.ch.done) ctx.ch.live(L('Shown: trained, compressed to 6 bits (try 4), batched to 16. Your turn to finish the three steps.', 'Getoond: getraind, gecomprimeerd naar 6 bits (probeer 4), batches van 16. Nu jij voor de drie stappen.'));
    }, 30);
  }
  /* ---------- the test suite, run live ---------- */
  function tests() {
    const T = [];
    T.push([L('MLP gradients match finite differences', 'MLP-gradiënten kloppen met eindige verschillen'), () => {
      const net = new MLP([2, 4, 3], 5), r = Geo.rng(4), n = 6, X = new Float64Array(n * 2), y = new Int32Array(n);
      for (let i = 0; i < n; i++) { X[i * 2] = r() * 2 - 1; X[i * 2 + 1] = r() * 2 - 1; y[i] = i % 3; }
      const g = net.grad(X, y, n);
      let worst = 0;
      for (const [arr, garr] of [[net.W[0], g.gW[0]], [net.b[1], g.gb[1]], [net.W[1], g.gW[1]]]) for (let i = 0; i < Math.min(arr.length, 6); i++) {
        const v = arr[i]; arr[i] = v + 1e-5; const lp = net.grad(X, y, n).loss; arr[i] = v - 1e-5; const lm = net.grad(X, y, n).loss; arr[i] = v;
        const num = (lp - lm) / 2e-5, rel = Math.abs(num - garr[i]) / Math.max(1e-8, Math.abs(num) + Math.abs(garr[i]));
        worst = Math.max(worst, rel);
      }
      return { ok: worst < 1e-4, detail: L('worst relative error ', 'grootste relatieve fout ') + worst.toExponential(1) };
    }]);
    T.push([L('Sphere fit recovers a known sphere', 'Bolfit vindt een bekende bol terug'), () => {
      const r = Geo.rng(2), n = 400, P = new Float32Array(n * 3), ids = [];
      for (let i = 0; i < n; i++) { const u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), e = (r() - 0.5) * 0.02; P[i * 3] = 3 + (20 + e) * s * Math.cos(t); P[i * 3 + 1] = -2 + (20 + e) * s * Math.sin(t); P[i * 3 + 2] = 5 + (20 + e) * u; ids.push(i); }
      const f = Geo.fitSphere(P, ids);
      return { ok: f && Math.abs(f.r - 20) < 0.05, detail: `r = ${dec(f.r, 3)} mm` };
    }]);
    T.push([L('Grid search returns the same neighbours as brute force', 'Rasterzoeken geeft dezelfde buren als brute force'), () => {
      const r = Geo.rng(8), A = new Float32Array(4500), B = new Float32Array(4500);
      for (let i = 0; i < 4500; i++) { A[i] = r() * 200 - 100; B[i] = r() * 200 - 100; }
      const nb = Geo.nnBrute(A, B), ng = Geo.nnGrid(A, B, 8), d = (i, j) => Math.hypot(A[i * 3] - B[j * 3], A[i * 3 + 1] - B[j * 3 + 1], A[i * 3 + 2] - B[j * 3 + 2]);
      let bad = 0;
      for (let i = 0; i < 1500; i++) if (Math.abs(d(i, nb[i]) - d(i, ng[i])) > 1e-6) bad++;
      return { ok: bad === 0, detail: L(`${bad} mismatches in 1,500 queries`, `${bad} verschillen in 1.500 zoekvragen`) };
    }]);
    T.push([L('Quantisation error stays within half a step', 'Kwantisatiefout blijft binnen een halve stap'), () => {
      const r = Geo.rng(6), P = new Float32Array(3000);
      for (let i = 0; i < 3000; i++) P[i] = r() * 200 - 100;
      const q = Geo.quantize(P, 10), bb = Geo.bbox(P), step = [0, 1, 2].map((k) => (bb.max[k] - bb.min[k]) / 1023), lim = 0.5 * Math.hypot(...step) + 1e-6;
      return { ok: q.max <= lim, detail: `${dec(q.max, 4)} ≤ ${dec(lim, 4)} mm` };
    }]);
    T.push([L('Slicing a closed mesh gives closed loops', 'Een gesloten mesh doorsnijden geeft gesloten lussen'), async () => {
      const hip = await Lab.loadHip(16), s = Geo.section(hip.parts.pelvis.pos, hip.parts.pelvis.idx, 1, 0);
      const closed = s.loops.filter((l) => l.closed).length;
      return { ok: s.loops.length > 0 && closed === s.loops.length, detail: L(`${closed} of ${s.loops.length} loops closed`, `${closed} van ${s.loops.length} lussen gesloten`) };
    }]);
    T.push([L('Simplification keeps the surface within 0.5 mm', 'Vereenvoudiging houdt het oppervlak binnen 0,5 mm'), async () => {
      const hip = await Lab.loadHip(16), p = hip.parts.pelvis, c = Geo.cluster(p.pos, p.idx, 4), e = Geo.surfaceError(p.pos, c.pos, c.idx);
      return { ok: e.mean < 0.5 && c.idx.length < p.idx.length, detail: L(`average error ${dec(e.mean, 3)} mm`, `gemiddelde fout ${dec(e.mean, 3)} mm`) };
    }]);
    T.push([L('The queue simulation loses no requests', 'De wachtrijsimulatie verliest geen verzoeken'), () => {
      const s = ML.simulate({ rate: 200, workers: 2, batch: 4, base: 4, perItem: 1, seconds: 20, seed: 3 });
      return { ok: s.served + s.dropped === s.arrivals, detail: `${dec(s.served)} + ${dec(s.dropped)} = ${dec(s.arrivals)}` };
    }]);
    T.push([L('Retrieval ranks the podcast first for “podcast”', 'Retrieval zet de podcast bovenaan voor “podcast”'), () => {
      const ex = Lab.guide.explain('podcast');
      return { ok: ex.top.length > 0 && ex.top[0].id === 'podcast', detail: ex.top.length ? ex.top[0].title : '–' };
    }]);
    T.push([L('The job-ad matcher finds PyTorch and flags C++ as a gap', 'De vacature-matcher vindt PyTorch en markeert C++ als gat'), () => {
      const m = Lab.match('We use Python, PyTorch and C++.');
      return { ok: m.use.some((s) => s.id === 'pytorch') && m.gaps.includes('c++'), detail: L(`${m.use.length} in use, gaps: ${m.gaps.join(', ')}`, `${m.use.length} in gebruik, gaten: ${m.gaps.join(', ')}`) };
    }]);
    return T;
  }
  async function runTests(ctx) {
    const T = tests();
    ctx.testList.innerHTML = '';
    ctx.term.innerHTML = '<span class="dim">$ npm test</span><br>';
    let pass = 0;
    const t00 = performance.now();
    for (const [name, fn] of T) {
      const t0 = performance.now();
      let res;
      try { res = await fn(); } catch (e) { res = { ok: false, detail: String(e && e.message || e) }; }
      const ms = performance.now() - t0;
      if (res.ok) pass++;
      const li = document.createElement('li');
      li.innerHTML = `<span class="${res.ok ? 'ok' : 'bad'}">${res.ok ? '✓' : '✗'}</span><span>${esc(name)}<br><span style="color:var(--slate)">${esc(res.detail)}</span></span><span>${dec(ms, 1)} ms</span>`;
      ctx.testList.appendChild(li);
      ctx.term.innerHTML += `<span class="${res.ok ? 'ok' : 'bad'}">${res.ok ? '✓' : '✗'}</span> ${esc(name)} <span class="dim">(${dec(ms, 1)} ms)</span><br>`;
      await new Promise((r) => setTimeout(r, 30));
    }
    ctx.term.innerHTML += `<br>${pass === T.length ? '<span class="ok">' : '<span class="bad">'}${L(`${pass} of ${T.length} tests passed`, `${pass} van ${T.length} tests geslaagd`)}</span> <span class="dim">${L('in', 'in')} ${dec(performance.now() - t00, 0)} ms</span>`;
  }
  function siteNumbers(ctx) {
    let js = 0, jsN = 0, mesh = 0;
    try {
      for (const e of performance.getEntriesByType('resource')) {
        const size = e.decodedBodySize || e.encodedBodySize || 0;
        if (/\/js\/[^/]+\.js(\?|$)/.test(e.name)) { js += size; jsN++; }
        if (/\/mesh\/[^/]+\.json(\?|$)/.test(e.name)) mesh += size;
      }
    } catch (e) { /* timing not available */ }
    const views = Object.keys(Lab.views).length;
    ctx.siteNums.textContent = L(`This site: no framework and no build step · ${jsN || 'several'} JavaScript files${js ? ', ' + dec(js / 1024, 0) + ' KB' : ''} · ${views} views · meshes loaded so far ${mesh ? dec(mesh / 1024, 0) + ' KB' : 'on demand'}.`,
      `Deze site: geen framework en geen build-stap · ${jsN || 'meerdere'} JavaScript-bestanden${js ? ', ' + dec(js / 1024, 0) + ' KB' : ''} · ${views} weergaven · meshes tot nu toe geladen ${mesh ? dec(mesh / 1024, 0) + ' KB' : 'op aanvraag'}.`);
  }
})();
