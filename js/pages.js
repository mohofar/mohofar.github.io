/* Reading pages: path, questions, building, toolbox (job-ad matcher), papers, podcast, contact. */
(function () {
  'use strict';
  const Lab = window.Lab, S = Lab.S, esc = Lab.esc, $ = Lab.$, $$ = Lab.$$, ui = Lab.ui, L = Lab.L;

  function page(id, title, build, onEnter) {
    Lab.views[id] = {
      el: document.getElementById('v-' + id), title, built: false,
      enter() { if (!this.built) { build(this.el); this.built = true; } if (onEnter) onEnter(this.el); }
    };
  }
  const head = (k, h, lead) => `<div class="page-h"><span class="k">${k}</span><h1 tabindex="-1">${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>`;

  Lab.copy = function (text, el) {
    const sel = () => { if (el && el.select) { el.focus(); el.select(); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => { sel(); return false; }); } catch (e) { /* fall through */ }
    sel();
    return Promise.resolve(false);
  };

  /* job-ad matcher, shared with the lab guide and the test suite */
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  Lab.match = function (text) {
    const t = ' ' + String(text).toLowerCase().replace(/[‐-―]/g, '-') + ' ';
    const hit = (w) => new RegExp('(^|[^a-z0-9à-ÿ+#])' + reEsc(w) + '(?=[^a-z0-9à-ÿ+#]|$)').test(t);
    const found = S.skills.filter((s) => s.syn.some(hit) || hit(s.name.toLowerCase()));
    return { use: found.filter((s) => s.status === 'use'), building: found.filter((s) => s.status === 'building'), next: found.filter((s) => s.status === 'next'), gaps: S.gapTerms.filter(hit) };
  };

  /* ---------- path: a timeline drawn as roots ---------- */
  const INPUT_TO_PATH = { phd: 0, industry: 1, compress: 2, covid: 3, bme: 4, ee: 5 };
  page('path', L('Path', 'Pad'), (el) => {
    const P = S.path, nx = S.next;
    const item = (c, i) => `<li class="pt-item" data-i="${i}" style="--w:${Math.max(3, 12 - i * 1.6).toFixed(1)}px">
        <svg class="pt-root" viewBox="0 0 74 40" aria-hidden="true"><path d="M0 4 C 20 6, 40 26, 60 21" stroke-width="${Math.max(2, 5 - i * 0.5).toFixed(1)}"/><path d="M12 8 q -5 14 -11 26" stroke-width="1.2" opacity=".4"/></svg>
        <button class="pt-head" type="button" aria-expanded="false"><span class="pt-node"></span><span class="pt-y">${esc(c.y)}</span><span class="pt-t">${esc(c.t)}</span><span class="pt-p">${esc(c.p)}</span><span class="pt-x" aria-hidden="true">+</span></button>
        <div class="pt-body" hidden><p>${esc(c.s)}</p><div class="tags">${(c.g || []).map((g) => `<span class="tag">${esc(g)}</span>`).join('')}</div></div></li>`;
    el.innerHTML = `<div class="wrap">${head(L('Path', 'Pad'), L('My path', 'Mijn pad'), L('The experiences that feed the network, newest first. Open a chapter to read it.', 'De ervaringen die het netwerk voeden, de nieuwste eerst. Open een hoofdstuk om het te lezen.'))}
      <div class="pt">
        <div class="pt-top" data-i="next">
          <button class="pt-head" type="button" aria-expanded="false"><span class="pt-node"></span><span class="pt-y">${esc(nx.y)}</span><span class="pt-t">${esc(nx.t)}</span><span class="pt-p">${esc(nx.p)}</span><span class="pt-x" aria-hidden="true">+</span></button>
          <div class="pt-body" hidden><p>${esc(nx.s)}</p><div><a class="btn" href="#contact">${L('Talk about what is next →', 'Praat over de volgende stap →')}</a></div></div>
        </div>
        <div class="pt-ground"><span>${L('today', 'vandaag')}</span></div>
        <ol class="pt-list">${P.map(item).join('')}</ol>
      </div>
      <div class="side" id="pathSide">${S.side.map((s) => `<div><b>${esc(s.k)}</b>${esc(s.t)}</div>`).join('')}</div>
    </div>`;
    el._set = (box, open) => {
      const b = $('.pt-head', box), body = $('.pt-body', box), x = $('.pt-x', box);
      box.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); body.hidden = !open; x.textContent = open ? '−' : '+';
    };
    $$('.pt-item, .pt-top', el).forEach((box) => $('.pt-head', box).addEventListener('click', () => el._set(box, !box.classList.contains('open'))));
    el._set($('.pt-item', el), true);
  }, (el) => {
    if (Lab.pathOpen != null) {
      const inp = S.network.inputs[Lab.pathOpen], idx = inp ? INPUT_TO_PATH[inp.id] : undefined;
      Lab.pathOpen = null;
      if (idx != null) {
        const box = $$('.pt-item', el)[idx];
        el._set(box, true);
        requestAnimationFrame(() => box.scrollIntoView({ block: 'center', behavior: Lab.reduced ? 'auto' : 'smooth' }));
      } else if (inp) requestAnimationFrame(() => $('#pathSide', el).scrollIntoView({ block: 'center' }));
    }
  });

  /* ---------- research questions: static drawings that say what the question is about ---------- */
  const FEMUR = '<circle cx="12" cy="11" r="10" vector-effect="non-scaling-stroke"/><path vector-effect="non-scaling-stroke" d="M18 16 L28 27 Q34 24 37 28 Q38 34 33 38 L32 72 L22 72 L23 38 L15 23 Z"/>';
  const femur = (x, y, s, a) => `<g transform="translate(${x} ${y}) scale(${s})" ${a}>${FEMUR}</g>`;
  const solid = 'fill="#EAD9B5" stroke="#142B6F" stroke-width="1.6"';
  function netGlyph(x0, gap, layers, top, h) {
    let e = '', n = '';
    const pos = layers.map((c, li) => Array.from({ length: c }, (_, i) => [x0 + li * gap, top + (i + 0.5) * h / c]));
    for (let l = 0; l < pos.length - 1; l++) for (const a of pos[l]) for (const b of pos[l + 1]) e += `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="#C7CFE0" stroke-width=".8"/>`;
    pos.forEach((col) => col.forEach(([x, y]) => { n += `<circle cx="${x}" cy="${y}" r="4.2" fill="#142B6F"/>`; }));
    return e + n;
  }
  const GLYPH = {
    adapt: () => `<rect x="18" y="14" width="100" height="100" rx="8" fill="#0E1E4D"/><circle cx="68" cy="64" r="30" fill="#6F7FA6"/><circle cx="68" cy="64" r="14" fill="#2A3A6A"/>
      <path d="M128 64 H160" stroke="#0B1433" stroke-width="2"/><path d="M166 64 l-10 -6 v12 z" fill="#0B1433"/><text class="gl" x="146" y="52" text-anchor="middle">${L('model', 'model')}</text>
      <rect x="182" y="14" width="100" height="100" rx="8" fill="#0E1E4D"/><circle cx="232" cy="64" r="30" fill="#6F7FA6"/><circle cx="232" cy="64" r="14" fill="#2A3A6A"/>
      <circle cx="232" cy="64" r="30" fill="rgba(159,219,255,.5)" stroke="#9FDBFF" stroke-width="2.5"/>
      <text class="gl" x="68" y="134" text-anchor="middle">${L('child scan', 'scan van een kind')}</text><text class="gl" x="232" y="134" text-anchor="middle">${L('mask, no labels used', 'masker, zonder labels')}</text>`,
    grow: () => `<path d="M16 124 H288" stroke="#0B1433" stroke-width="1.2"/>` + [[0.58, 30], [0.78, 88], [0.95, 154], [1.12, 226]].map(([s, x], i) =>
      femur(x, 124 - 72 * s, s, solid) + `<text class="gl" x="${x + 20 * s}" y="141" text-anchor="middle">${[1, 8, 12, 16][i]}${L(' y', ' jr')}</text>`).join(''),
    fan: () => femur(28, 30, 1.0, solid) + `<text class="gl" x="48" y="122" text-anchor="middle">${L('today', 'vandaag')}</text>
      <g fill="none" stroke="#2E57D6" stroke-width="1.4" stroke-dasharray="4 4"><path d="M80 52 C120 52 140 30 180 34"/><path d="M80 58 C120 58 140 58 180 60"/><path d="M80 64 C120 64 140 92 180 92"/></g>
      ${femur(206, 32, 0.94, 'fill="rgba(46,87,214,.08)" stroke="#142B6F" stroke-width="1.3"')}${femur(200, 24, 1.06, 'fill="none" stroke="#2E57D6" stroke-width="1.3" stroke-dasharray="3 3"')}${femur(212, 40, 0.84, 'fill="none" stroke="#2E57D6" stroke-width="1.3" stroke-dasharray="3 3"')}
      <text class="gl" x="232" y="132" text-anchor="middle">${L('in a few years?', 'over een paar jaar?')}</text>`,
    density: () => `<defs><linearGradient id="qdv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAD9B5"/><stop offset="1" stop-color="#142B6F"/></linearGradient><linearGradient id="qdh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#EAD9B5"/><stop offset="1" stop-color="#142B6F"/></linearGradient></defs>
      ${femur(44, 8, 1.75, 'fill="url(#qdv)" stroke="#142B6F" stroke-width="1.6"')}
      <text class="gl" x="176" y="30">${L('bone density', 'botdichtheid')}</text><rect x="176" y="38" width="96" height="12" fill="url(#qdh)"/>
      <text class="gl" x="176" y="64">${L('low', 'laag')}</text><text class="gl" x="272" y="64" text-anchor="end">${L('high', 'hoog')}</text>
      <text class="gl" x="176" y="98">${L('3D shape', '3D-vorm')}</text><text class="gl" x="176" y="114">${L('+ density', '+ dichtheid')}</text><text class="gl" x="176" y="130">${L('+ time', '+ tijd')}</text>`,
    small: () => netGlyph(24, 30, [5, 7, 7, 5], 14, 104) + `<path d="M130 66 H158" stroke="#0B1433" stroke-width="2"/><path d="M164 66 l-10 -6 v12 z" fill="#0B1433"/>`
      + netGlyph(192, 30, [3, 4, 2], 36, 60) + `<circle cx="268" cy="22" r="10" fill="none" stroke="#2E57D6" stroke-width="1.8"/><path d="M268 22 V15 M268 22 L273 25 M265 9 H271" stroke="#2E57D6" stroke-width="1.8"/>
      <text class="gl" x="70" y="140" text-anchor="middle">${L('large', 'groot')}</text><text class="gl" x="222" y="140" text-anchor="middle">${L('small, fast', 'klein, snel')}</text>`,
    monitor: () => `<rect x="24" y="44" width="256" height="34" fill="#C7CFE0" opacity=".55"/><text class="gl" x="28" y="38">${L('normal range', 'normaal bereik')}</text>
      <polyline points="24,64 44,56 64,67 84,58 104,65 124,54 144,62 164,57 184,66 204,52 224,40 244,30 264,20 280,14" fill="none" stroke="#142B6F" stroke-width="2"/>
      <g transform="translate(236 4)"><path d="M0 20 L12 0 L24 20 Z" fill="#E2A85A"/><text class="gw" x="12" y="17" text-anchor="middle">!</text></g><text class="gl" x="230" y="18" text-anchor="end">${L('drift: warn', 'drift: waarschuw')}</text>
      <path d="M24 124 H282" stroke="#0B1433" stroke-width="1.2"/><text class="gl" x="282" y="140" text-anchor="end">${L('incoming scans over time', 'binnenkomende scans in de tijd')}</text>`,
    ground: () => `<path d="M20 18 H168 a8 8 0 0 1 8 8 V84 a8 8 0 0 1 -8 8 H62 L44 110 L48 92 H28 a8 8 0 0 1 -8 -8 V26 a8 8 0 0 1 8 -8 Z" fill="#FFFFFF" stroke="#142B6F" stroke-width="1.6"/>
      <rect x="34" y="32" width="122" height="6" rx="3" fill="#C7CFE0"/><rect x="34" y="46" width="104" height="6" rx="3" fill="#C7CFE0"/><rect x="34" y="60" width="70" height="6" rx="3" fill="#C7CFE0"/>
      <rect x="112" y="57" width="20" height="14" rx="3" fill="#2E57D6"/><text class="gw" x="122" y="68" text-anchor="middle" fill="#FFFFFF">1</text>
      <rect x="138" y="57" width="20" height="14" rx="3" fill="#2E57D6"/><text class="gw" x="148" y="68" text-anchor="middle" fill="#FFFFFF">2</text>
      <g fill="#FFFFFF" stroke="#142B6F" stroke-width="1.4"><path d="M214 12 H246 L256 22 V60 H214 Z"/><path d="M226 66 H258 L268 76 V114 H226 Z"/></g>
      <g stroke="#C7CFE0" stroke-width="3"><path d="M220 30 H248 M220 38 H244 M220 46 H248"/><path d="M232 84 H260 M232 92 H256 M232 100 H260"/></g>
      <text class="gl" x="250" y="10" text-anchor="end">1</text><text class="gl" x="272" y="72">2</text>
      <g fill="none" stroke="#2E57D6" stroke-width="1.2" stroke-dasharray="3 3"><path d="M132 64 C170 64 190 36 212 36"/><path d="M158 66 C190 70 206 90 224 90"/></g>
      <text class="gl" x="98" y="136" text-anchor="middle">${L('answer', 'antwoord')}</text><text class="gl" x="240" y="136" text-anchor="middle">${L('sources', 'bronnen')}</text>`
  };
  page('questions', L('Questions', 'Vragen'), (el) => {
    el.innerHTML = `<div class="wrap">${head(L('Questions', 'Vragen'), L('What I am working on', 'Waar ik aan werk'), L('The questions behind my work. The answers stay with the papers until they are published.', 'De vragen achter mijn werk. De antwoorden blijven bij de publicaties tot ze zijn verschenen.'))}
      <div class="qgrid">${S.questions.map((q) => {
        const r = Lab.routeById(q.route);
        return `<article class="qcard"><svg viewBox="0 0 300 150" role="img" aria-label="${esc(q.t)}">${GLYPH[q.g] ? GLYPH[q.g]() : ''}</svg>
          <h3>${esc(q.t)}</h3><p>${esc(q.q)}</p>
          <div class="row2"><span class="pill ${q.sk}">${esc(q.st)}</span><a href="#${r.id}">${L('Related room', 'Bijbehorende kamer')} → ${r.n} ${esc(r.name)}</a></div></article>`;
      }).join('')}</div></div>`;
  });

  /* ---------- building: the future CV ---------- */
  page('building', L('Building', 'In aanbouw'), (el) => {
    const B = S.building;
    const card = (c, solidCard) => {
      const tot = c.steps ? c.steps.length : 0, done = tot ? c.steps.filter((s) => s.done).length : 0;
      return `<article class="kcard${solidCard ? ' solid' : ''}"><h3>${esc(c.t)}</h3>${c.when ? `<span class="prog-t">${esc(c.when)}</span>` : ''}${c.d ? `<p>${esc(c.d)}</p>` : ''}${c.stack ? `<span class="stack">${esc(c.stack)}</span>` : ''}`
        + (tot ? `<div class="prog" role="progressbar" aria-label="${esc(c.t)}" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${done}"><i style="width:${Math.round(done / tot * 100)}%"></i></div><span class="prog-t">${L(`${done} of ${tot} milestones`, `${done} van ${tot} mijlpalen`)}</span><details><summary>${L('Milestones', 'Mijlpalen')}</summary><ul>${c.steps.map((s) => `<li class="${s.done ? 'd' : ''}">${esc(s.t)}</li>`).join('')}</ul></details>` : '')
        + '</article>';
    };
    const col = (t, items, s) => `<section class="kcol"><h2><span>${t}</span><span>${items.length}</span></h2>${items.map((c) => card(c, s)).join('')}</section>`;
    const growing = S.skills.filter((s) => s.status !== 'use');
    el.innerHTML = `<div class="wrap">${head(L('Building', 'In aanbouw'), L('The next version of my CV', 'De volgende versie van mijn cv'), L('This part of my CV is being written now, in the open. Each project has public milestones, and the bars fill as I finish them.', 'Dit deel van mijn cv wordt nu geschreven, openlijk. Elk project heeft openbare mijlpalen, en de balken vullen zich zodra ik ze afrond.'))}
      <div class="kanban">${col(L('Building now', 'Nu in aanbouw'), B.now)}${col(L('Next', 'Hierna'), B.next)}${col(L('Certifications', 'Certificaten'), B.certs)}${col(L('Done', 'Klaar'), B.done, true)}</div>
      <div class="sec-h" style="margin-top:48px"><h2>${L('Skills growing out of these projects', 'Vaardigheden die uit deze projecten groeien')}</h2><p>${L('They are the dashed nodes in the network, and they turn solid when a project ships.', 'Het zijn de gestippelde knopen in het netwerk; ze worden vol zodra een project af is.')}</p></div>
      <div class="tags" style="margin-top:14px">${growing.map((s) => `<span class="tag">${esc(s.name)} · ${s.status === 'next' ? L('next', 'gepland') : L('building', 'in aanbouw')}</span>`).join('')}</div>
    </div>`;
  });

  /* ---------- toolbox: job-ad matcher and skill explorer ---------- */
  const EXAMPLE = () => L('Machine Learning Engineer, 3D Medical Imaging. You will develop deep learning models for segmentation of CT and MRI scans, work with 3D meshes and point clouds, and bring models into production. Requirements: Python and PyTorch; experience with medical imaging and DICOM; generative models or statistical shape models; model optimisation with ONNX or TensorRT; Docker and Kubernetes; cloud experience on AWS or Azure; MLOps tools such as MLflow. Familiarity with IEC 62304 is a plus. Nice to have: C++, diffusion models, federated learning.',
    'Machine Learning Engineer, 3D medische beeldvorming. Je ontwikkelt deep-learningmodellen voor segmentatie van CT- en MRI-scans, werkt met 3D-meshes en puntenwolken en brengt modellen in productie. Wat we vragen: Python en PyTorch; ervaring met medische beeldvorming en DICOM; generatieve modellen of statistische vormmodellen; modeloptimalisatie met ONNX of TensorRT; Docker en Kubernetes; ervaring met de cloud (AWS of Azure); MLOps-tools zoals MLflow. Kennis van IEC 62304 is een pré. Mooi meegenomen: C++, diffusion-modellen, federated learning.');
  const STAT = () => ({ use: ['●', '', L('In use', 'In gebruik')], building: ['◐', 'b', L('Building now', 'Nu in aanbouw')], next: ['○', 'b', L('Planned next', 'Gepland')] });
  function matchHTML(m) {
    const tot = m.use.length + m.building.length + m.next.length + m.gaps.length, st = STAT();
    if (!tot) return `<p class="probe">${L('No skills from my list were found. Try pasting the full requirements section.', 'Er zijn geen vaardigheden van mijn lijst gevonden. Plak de volledige lijst met eisen.')}</p>`;
    const pc = Math.round((m.use.length + m.building.length) / tot * 100);
    const li = (s) => `<li><span class="ic ${st[s.status][1]}">${st[s.status][0]}</span><span>${esc(s.name)}<span class="sub">${esc(s.ev)}</span></span><a href="#${s.route}">${L('room', 'kamer')} ${Lab.routeById(s.route).n} →</a></li>`;
    const sec = (k, arr) => arr.length ? `<p class="ctl-h">${st[k][2]}</p><ul class="mlist">${arr.map(li).join('')}</ul>` : '';
    return `<div class="match-sum"><span class="pct">${pc}%</span><span class="lbl">${L(`of the ${tot} skills this ad names are in use or being built now: ${m.use.length} in use, ${m.building.length} building, ${m.next.length} planned, ${m.gaps.length} not on my list yet.`, `van de ${tot} vaardigheden in deze vacature is in gebruik of nu in aanbouw: ${m.use.length} in gebruik, ${m.building.length} in aanbouw, ${m.next.length} gepland, ${m.gaps.length} nog niet op mijn lijst.`)}</span></div>`
      + sec('use', m.use) + sec('building', m.building) + sec('next', m.next)
      + (m.gaps.length ? `<p class="ctl-h">${L('Not on my list yet', 'Nog niet op mijn lijst')}</p><ul class="mlist">${m.gaps.map((g) => `<li><span class="ic b">·</span><span>${esc(g)}</span><span class="st">${L('ask me', 'vraag het me')}</span></li>`).join('')}</ul>` : '');
  }
  function matchText(m) {
    const tot = m.use.length + m.building.length + m.next.length + m.gaps.length, pc = tot ? Math.round((m.use.length + m.building.length) / tot * 100) : 0, names = (a) => a.map((s) => s.name).join(', ') || L('none', 'geen');
    return L(`Match with ${S.name}: ${pc}% of the ${tot} skills in this ad are in use or being built.\nIn use: ${names(m.use)}.\nBuilding now: ${names(m.building)}.\nPlanned: ${names(m.next)}.\nNot on the list yet: ${m.gaps.join(', ') || 'none'}.`,
      `Match met ${S.name}: ${pc}% van de ${tot} vaardigheden in deze vacature is in gebruik of in aanbouw.\nIn gebruik: ${names(m.use)}.\nNu in aanbouw: ${names(m.building)}.\nGepland: ${names(m.next)}.\nNog niet op de lijst: ${m.gaps.join(', ') || 'geen'}.`);
  }
  page('toolbox', 'Toolbox', (el) => {
    el.innerHTML = `<div class="wrap">${head('Toolbox', L('Match me to your job', 'Match mij met je vacature'), L('Paste a job description. The matcher finds the skills it names, shows my evidence for each, and lists what is not on my list yet. It runs in your browser; the text is not sent anywhere.', 'Plak een vacaturetekst. De matcher vindt de genoemde vaardigheden, laat mijn bewijs per vaardigheid zien en noemt wat nog niet op mijn lijst staat. Alles draait in je browser; de tekst wordt nergens heen gestuurd.'))}
      <div class="tb-grid">
        <section class="tb-box" aria-labelledby="mH"><h2 id="mH">${L('Job ad matcher', 'Vacature-matcher')}</h2>
          <label class="sr" for="ad">${L('Job description', 'Vacaturetekst')}</label><textarea id="ad" placeholder="${L('Paste a job description here…', 'Plak hier een vacaturetekst…')}"></textarea>
          <div class="cta"><button type="button" class="btn" id="mGo">${L('Match', 'Match')}</button><button type="button" class="btn ghost" id="mEx">${L('Try an example ad', 'Probeer een voorbeeld')}</button><button type="button" class="btn ghost" id="mCopy" hidden>${L('Copy the summary', 'Kopieer de samenvatting')}</button></div>
          <div id="mOut" aria-live="polite"></div>
        </section>
        <section class="tb-box" aria-labelledby="sH"><h2 id="sH">${L('All skills', 'Alle vaardigheden')}</h2>
          <input type="search" id="sQ" placeholder="${L('Search skills, for example segmentation', 'Zoek vaardigheden, bijvoorbeeld segmentatie')}" aria-label="${L('Search skills', 'Zoek vaardigheden')}">
          <div class="chips" id="sSt">${[['all', L('All', 'Alle')], ['use', L('In use', 'In gebruik')], ['building', L('Building', 'In aanbouw')], ['next', L('Next', 'Gepland')]].map(([v, l], i) => `<button type="button" class="chip${i ? '' : ' on'}" data-v="${v}">${l}</button>`).join('')}</div>
          <div class="chips" id="sRt"><button type="button" class="chip on" data-v="all">${L('All rooms', 'Alle kamers')}</button>${S.routes.map((r) => `<button type="button" class="chip" data-v="${r.id}">${r.n} ${esc(r.name)}</button>`).join('')}</div>
          <ul class="mlist" id="sList"></ul>
        </section>
      </div></div>`;
    const ad = $('#ad', el), out = $('#mOut', el), cp = $('#mCopy', el);
    let last = null;
    const run = () => { if (!ad.value.trim()) { out.innerHTML = `<p class="probe">${L('Paste a job description first, or try the example.', 'Plak eerst een vacaturetekst, of probeer het voorbeeld.')}</p>`; return; } last = Lab.match(ad.value); out.innerHTML = matchHTML(last); cp.hidden = false; };
    $('#mGo', el).addEventListener('click', run);
    $('#mEx', el).addEventListener('click', () => { ad.value = EXAMPLE(); run(); });
    cp.addEventListener('click', () => { if (last) Lab.copy(matchText(last), ad).then((ok) => Lab.toast(ok ? L('Summary copied.', 'Samenvatting gekopieerd.') : L('Copying is blocked here. The ad text is selected instead.', 'Kopiëren wordt hier geblokkeerd. In plaats daarvan is de vacaturetekst geselecteerd.'))); });
    let st = 'all', rt = 'all';
    const list = () => {
      const q = $('#sQ', el).value.trim().toLowerCase(), S2 = STAT();
      const items = S.skills.filter((s) => (st === 'all' || s.status === st) && (rt === 'all' || s.route === rt) && (!q || s.name.toLowerCase().includes(q) || s.syn.some((w) => w.includes(q))));
      $('#sList', el).innerHTML = items.map((s) => `<li><span class="ic ${S2[s.status][1]}">${S2[s.status][0]}</span><span>${esc(s.name)}<span class="sub">${esc(s.ev)}</span></span><a href="#${s.route}">${L('room', 'kamer')} ${Lab.routeById(s.route).n} →</a></li>`).join('') || `<li><span></span><span>${L('No skill matches that search.', 'Geen vaardigheid past bij die zoekopdracht.')}</span><span></span></li>`;
    };
    const chips = (id, setter) => $$('#' + id + ' .chip', el).forEach((c) => c.addEventListener('click', () => { $$('#' + id + ' .chip', el).forEach((x) => x.classList.toggle('on', x === c)); setter(c.dataset.v); list(); }));
    chips('sSt', (v) => { st = v; }); chips('sRt', (v) => { rt = v; });
    $('#sQ', el).addEventListener('input', list);
    list();
    el._run = run;
  }, (el) => { if (Lab.toolboxPrefill) { $('#ad', el).value = Lab.toolboxPrefill; Lab.toolboxPrefill = null; el._run(); } });

  /* ---------- papers ---------- */
  page('papers', L('Papers', 'Publicaties'), (el) => {
    const topics = [['all', L('All', 'Alle')]].concat(Object.entries(S.topics));
    el.innerHTML = `<div class="wrap">${head(L('Papers', 'Publicaties'), L('Papers, preprints and talks', 'Publicaties, preprints en presentaties'), L('Selected work, newest first. Work under review is listed by its question only. The full list is on Google Scholar.', 'Geselecteerd werk, het nieuwste eerst. Werk dat nog wordt beoordeeld staat er alleen met de onderzoeksvraag. De volledige lijst staat op Google Scholar.'))}
      <div class="chips" id="pT" style="margin-bottom:18px">${topics.map(([v, l], i) => `<button type="button" class="chip${i ? '' : ' on'}" data-v="${v}">${esc(l)}</button>`).join('')}</div>
      <ul class="plist" id="pL"></ul>
      <p style="margin-top:22px"><a class="btn ghost" href="${S.links.scholar}" target="_blank" rel="noopener">${L('Full list on Google Scholar', 'Volledige lijst op Google Scholar')} ↗</a></p></div>`;
    const render = (tp) => {
      $('#pL', el).innerHTML = S.papers.filter((p) => tp === 'all' || p.topic === tp).sort((a, b) => b.y - a.y)
        .map((p) => `<li><span class="yr">${p.y}</span><span><span class="pt2">${esc(p.t)}</span><span class="pv">${esc(p.v)}${p.note ? ' · ' + esc(p.note) : ''}</span></span><span class="pr"><span class="pill ${p.sk}">${esc(p.st)}</span></span></li>`).join('');
    };
    $$('#pT .chip', el).forEach((c) => c.addEventListener('click', () => { $$('#pT .chip', el).forEach((x) => x.classList.toggle('on', x === c)); render(c.dataset.v); }));
    render('all');
  });

  /* ---------- podcast ---------- */
  page('podcast', 'Podcast', (el) => {
    const P = S.podcast;
    el.innerHTML = `<div class="wrap">${head('Podcast', esc(P.name), L('Conversations about AI in health care, hosted by me.', 'Gesprekken over AI in de zorg, gepresenteerd door mij.'))}
      <div class="pod">
        <div class="l"><span class="nm">${esc(P.name)}</span>
          <div class="wave" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i style="height:${8 + Math.round(Math.abs(Math.sin(i * 1.7)) * 34)}px"></i>`).join('')}</div>
          <p>${esc(P.blurb)} ${L('We read papers together, try new tools, and talk about what AI can and cannot do for care.', 'We lezen samen papers, proberen nieuwe tools en praten over wat AI wel en niet kan betekenen voor de zorg.')}</p>
          <a class="btn" href="${S.links.spotify}" target="_blank" rel="noopener" style="align-self:flex-start;background:var(--ice);color:var(--navy-950);border-color:var(--ice)">${L('Listen on Spotify', 'Luister op Spotify')} ↗</a></div>
        <div class="r"><p class="ctl-h" style="margin-bottom:6px">${L('Episodes', 'Afleveringen')}</p>${P.episodes.map((e, i) => `<div class="ep"><b>${String(i + 1).padStart(2, '0')}</b><span>${esc(e)}</span></div>`).join('')}${P.soon.map((e) => `<div class="ep soon"><b>··</b><span>${esc(e)} · ${L('coming soon', 'binnenkort')}</span></div>`).join('')}</div>
      </div></div>`;
  });

  /* ---------- contact ---------- */
  page('contact', 'Contact', (el) => {
    const Lk = S.links;
    el.innerHTML = `<div class="wrap">${head('Contact', L('Start a conversation', 'Begin een gesprek'), esc(S.open + ' ' + S.based))}
      <div class="contact-grid">
        <div class="links">
          <a href="${Lk.linkedin}" target="_blank" rel="noopener"><span class="t">LinkedIn</span><span class="u">${esc(Lk.linkedin.replace('https://www.', ''))}</span></a>
          <a href="${Lk.scholar}" target="_blank" rel="noopener"><span class="t">Google Scholar</span><span class="u">${L('papers and citations', 'publicaties en citaties')}</span></a>
          <a href="${Lk.github}" target="_blank" rel="noopener"><span class="t">GitHub</span><span class="u">${esc(Lk.github.replace('https://', ''))}</span></a>
          <a href="${Lk.spotify}" target="_blank" rel="noopener"><span class="t">Podcast</span><span class="u">${L('ZorgAI on Spotify', 'ZorgAI op Spotify')}</span></a>
          ${S.email ? `<div class="emailbox" style="padding-top:16px;border-top:1.5px solid var(--ink)"><span>${esc(S.email)}</span><button type="button" class="btn ghost" id="cpE">${L('Copy address', 'Kopieer adres')}</button></div>` : ''}
        </div>
        <form class="composer" id="comp" novalidate>
          <p class="ctl-h">${L('Write a first message', 'Schrijf een eerste bericht')}</p>
          <label>${L('Your name and team', 'Je naam en team')}<input id="cName" autocomplete="name" placeholder="${L('For example: Sam, 3D vision team', 'Bijvoorbeeld: Sam, team 3D-computervisie')}"></label>
          <div id="cTopic"></div>
          <label>${L('Message', 'Bericht')}<textarea id="cMsg"></textarea></label>
          <div class="cta"><button class="btn" type="submit">${L('Copy message', 'Kopieer bericht')}</button><a class="btn ghost" href="${Lk.linkedin}" target="_blank" rel="noopener">${L('Open LinkedIn', 'Open LinkedIn')} ↗</a></div>
          <p class="probe" id="cNote" aria-live="polite">${L('Copy the message, then paste it into LinkedIn', 'Kopieer het bericht en plak het in LinkedIn')}${S.email ? L(' or an email', ' of een e-mail') : ''}.</p>
        </form>
      </div></div>`;
    const name = $('#cName', el), msg = $('#cMsg', el);
    let dirty = false;
    const write = () => {
      if (dirty) return;
      const r = Lab.routeById(Lab.contactTopic), who = name.value.trim() || L('[your name]', '[je naam]'), field = r ? r.fieldShort : L('3D vision and medical imaging', '3D-computervisie en medische beeldvorming');
      const t = {
        role: L(`Hi Morteza, I'm ${who}. I explored your lab${r ? ` and the ${r.name} room` : ''}. We have a role in ${field} that could fit you. Could we talk?`, `Hoi Morteza, ik ben ${who}. Ik heb je lab bekeken${r ? ` en de kamer ${r.name}` : ''}. We hebben een functie in ${field} die bij je zou kunnen passen. Zullen we praten?`),
        collab: L(`Hi Morteza, I'm ${who}. Our work on [topic] could connect with yours on ${field}. Would you be open to a call?`, `Hoi Morteza, ik ben ${who}. Ons werk aan [onderwerp] sluit misschien aan bij jouw werk in ${field}. Sta je open voor een gesprek?`),
        talk: L(`Hi Morteza, I'm ${who}. We would like to invite you to give a talk or join an episode about ${field}.`, `Hoi Morteza, ik ben ${who}. We willen je uitnodigen voor een presentatie of een aflevering over ${field}.`),
        other: L(`Hi Morteza, I'm ${who}. `, `Hoi Morteza, ik ben ${who}. `)
      }[el._topic.value];
      msg.value = t;
    };
    el._topic = ui.seg({ label: L('About', 'Over'), options: [['role', L('A role', 'Een functie')], ['collab', L('Collaboration', 'Samenwerking')], ['talk', L('Talk or podcast', 'Presentatie of podcast')], ['other', L('Something else', 'Iets anders')]], value: 'role', onChange: () => { dirty = false; write(); } });
    $('#cTopic', el).appendChild(el._topic.el);
    name.addEventListener('input', write);
    msg.addEventListener('input', () => { dirty = true; });
    $('#comp', el).addEventListener('submit', (e) => {
      e.preventDefault();
      Lab.copy(msg.value, msg).then((ok) => { $('#cNote', el).textContent = ok ? L('Copied. Paste it into LinkedIn to send it.', 'Gekopieerd. Plak het in LinkedIn om het te versturen.') : L('Copying is blocked here, so the message is selected. Copy it with your keyboard.', 'Kopiëren wordt hier geblokkeerd, dus het bericht is geselecteerd. Kopieer het met je toetsenbord.'); });
    });
    if (S.email) $('#cpE', el).addEventListener('click', (e) => Lab.copy(S.email).then((ok) => { e.target.textContent = ok ? L('Copied', 'Gekopieerd') : L('Select the address to copy it', 'Selecteer het adres om het te kopiëren'); }));
    el._write = () => { dirty = false; write(); };
    write();
  }, (el) => { if (el._write) el._write(); });
})();
