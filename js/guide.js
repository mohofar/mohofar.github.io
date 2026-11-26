/* Lab guide: a small in-browser agent. Intent rules decide on tools (navigate, look up skills, match a job ad);
   otherwise BM25 retrieval over CV entries picks an answer and cites it; below a threshold it declines.
   Works in Dutch and English. Nothing typed leaves the page. */
(function () {
  'use strict';
  const Lab = window.Lab, S = Lab.S, $ = Lab.$, L = Lab.L;
  const G = Lab.guide = {};
  let btn, panel, log, input, sugg, greeted = false, index = null;

  const TARGETS = [
    ['vision', ['vision', 'computer vision', 'slice', 'slicer', 'beeld', 'computervisie', 'beeldkamer', 'room 1', 'room 01', 'kamer 1', 'kamer 01']],
    ['meshes', ['mesh', 'meshes', 'meshkamer', 'room 2', 'room 02', 'kamer 2', 'kamer 02']],
    ['generative', ['generative', 'morph', 'shape room', 'generatief', 'room 3', 'room 03', 'kamer 3', 'kamer 03']],
    ['simulation', ['simulation', 'x-ray', 'xray', 'radiograph', 'dxa', 'simulatie', 'röntgen', 'room 4', 'room 04', 'kamer 4', 'kamer 04']],
    ['biomedical', ['biomedical', 'calipers', 'measuring', 'biomedisch', 'schuifmaat', 'room 5', 'room 05', 'kamer 5', 'kamer 05']],
    ['software', ['software', 'engineering', 'mlops', 'ml engineering', 'room 6', 'room 06', 'kamer 6', 'kamer 06']],
    ['agents', ['agents', 'agent', 'inspector', 'inspecteur', 'room 7', 'room 07', 'kamer 7', 'kamer 07']],
    ['path', ['path', 'timeline', 'career', 'history', 'pad', 'loopbaan', 'tijdlijn']],
    ['questions', ['questions', 'research questions', 'vragen', 'onderzoeksvragen']],
    ['building', ['building', 'roadmap', 'in aanbouw']],
    ['toolbox', ['toolbox', 'matcher', 'job matcher']],
    ['papers', ['papers', 'publications', 'publicaties', 'artikelen']],
    ['podcast', ['podcast', 'zorgai']],
    ['contact', ['contact', 'contactpagina']],
    ['network', ['network', 'routes', 'all rooms', 'netwerk', 'alle kamers']],
    ['home', ['home', 'start', 'beginning', 'scan', 'begin']]
  ];
  const ROUTE_KEYS = {
    vision: ['vision', 'computer vision', 'segment', 'segmentation', 'sam', 'foundation model', 'labels', 'annotation', 'beeld', 'computervisie', 'segmentatie', 'annotaties'],
    meshes: ['mesh', 'meshes', 'surface', 'shape model', 'correspondence', '3d model', 'oppervlak', 'vormmodel'],
    generative: ['generative', 'vae', 'flow matching', 'growth', 'longitudinal', 'over time', 'generatief', 'generatieve', 'groei'],
    simulation: ['simulation', 'simulate', 'x-ray', 'radiograph', 'dxa', 'physics', 'mri', 'simulatie', 'röntgen', 'fysica'],
    biomedical: ['clinical', 'measure', 'measurement', 'reliability', 'icc', 'hip', 'dysplasia', 'orthopaedic', 'biomedical', 'klinisch', 'meten', 'meting', 'betrouwbaarheid', 'heup', 'biomedisch'],
    software: ['software', 'engineering', 'ml engineering', 'deploy', 'deployment', 'mlops', 'onnx', 'tensorrt', 'compression', 'pruning', 'distillation', 'production', 'serving', 'tests', 'softwareontwikkeling', 'productie', 'compressie'],
    agents: ['agents', 'agent', 'llm', 'llms', 'language model', 'rag', 'retrieval', 'tool', 'chatbot', 'assistant', 'taalmodel', 'taalmodellen', 'assistent']
  };
  const PAGES = () => ({ network: L('the network', 'het netwerk'), home: L('the start', 'het begin'), path: L('the path', 'het pad'), questions: L('the questions', 'de vragen'), building: L('the building page', 'de pagina In aanbouw'), toolbox: L('the toolbox', 'de toolbox'), papers: L('the papers', 'de publicaties'), podcast: L('the podcast', 'de podcast'), contact: L('the contact page', 'de contactpagina') });
  const label = (id) => { const r = Lab.routeById(id); return r ? L(`room ${r.n}, ${r.name}`, `kamer ${r.n}, ${r.name}`) : PAGES()[id] || id; };

  const KB = [
    { id: 'about', title: () => L('About', 'Over mij'), k: ['who', 'who is', 'yourself', 'background', 'introduce', 'bio', 'morteza', 'about him', 'wie', 'wie is', 'achtergrond', 'voorstellen', 'over hem'], a: () => ({ t: `${S.about} ${S.now}`, acts: [[L('Read the path', 'Lees het pad'), 'path']] }) },
    { id: 'available', title: () => L('Availability', 'Beschikbaarheid'), k: ['available', 'availability', 'hire', 'hiring', 'job', 'jobs', 'open to', 'looking', 'start date', 'when can', 'vacancy', 'position', 'beschikbaar', 'beschikbaarheid', 'baan', 'vacature', 'functie', 'aannemen', 'starten'], a: () => ({ t: `${S.open} ${L('He finishes his PhD in 2027. LinkedIn is the quickest way to reach him.', 'Hij rondt zijn promotie af in 2027. Via LinkedIn bereik je hem het snelst.')}`, acts: [['Contact', 'contact'], [L('Match a job ad', 'Match een vacature'), 'toolbox']] }) },
    { id: 'location', title: () => L('Location', 'Locatie'), k: ['where', 'location', 'based', 'live', 'lives', 'relocate', 'country', 'city', 'netherlands', 'waar', 'woont', 'locatie', 'gevestigd', 'verhuizen', 'nederland'], a: () => ({ t: S.based }) },
    { id: 'languages', title: () => L('Languages', 'Talen'), k: ['language', 'languages', 'dutch', 'english', 'persian', 'speak', 'taal', 'talen', 'nederlands', 'engels', 'perzisch', 'spreekt'], a: () => ({ t: L('Languages: ', 'Talen: ') + S.languages }) },
    { id: 'education', title: () => L('Education', 'Opleiding'), k: ['education', 'degree', 'degrees', 'study', 'studied', 'university', 'phd', 'msc', 'bsc', 'master', 'bachelor', 'opleiding', 'studie', 'gestudeerd', 'universiteit', 'promotie', 'diploma'],
      a: () => ({ t: L('PhD at TU Delft and Erasmus MC (2023–2027), MSc in biomedical engineering at Amirkabir University of Technology (2016–2019), BSc in electrical engineering at Urmia University of Technology (2011–2016).', 'Promotie aan de TU Delft en het Erasmus MC (2023–2027), MSc biomedische technologie aan de Amirkabir University of Technology (2016–2019), BSc elektrotechniek aan de Urmia University of Technology (2011–2016).'), acts: [[L('See the path', 'Bekijk het pad'), 'path']] }) },
    { id: 'papers', title: () => L('Papers', 'Publicaties'), k: ['paper', 'papers', 'publication', 'publications', 'published', 'scholar', 'citations', 'publicatie', 'publicaties', 'artikel', 'artikelen', 'gepubliceerd', 'verschenen'],
      a: () => ({ t: L(`${S.papers.filter((p) => p.sk === 'pub').length} published papers are listed, from CovidCTNet in npj Digital Medicine (2021) to PedVision in Biomedical Signal Processing and Control (2026), plus preprints, a CVPR workshop paper and an oral talk at MICCAI 2026.`, `Er staan ${S.papers.filter((p) => p.sk === 'pub').length} gepubliceerde artikelen, van CovidCTNet in npj Digital Medicine (2021) tot PedVision in Biomedical Signal Processing and Control (2026), plus preprints, een CVPR-workshoppaper en een mondelinge presentatie op MICCAI 2026.`), acts: [[L('Open papers', 'Open publicaties'), 'papers'], ['Google Scholar', S.links.scholar]] }) },
    { id: 'podcast', title: () => 'Podcast', k: ['podcast', 'zorgai', 'spotify', 'listen', 'episode', 'episodes', 'luisteren', 'aflevering', 'afleveringen'], a: () => ({ t: `${S.podcast.name}: ${S.podcast.blurb}`, acts: [[L('Podcast page', 'Podcastpagina'), 'podcast'], ['Spotify', S.links.spotify]] }) },
    { id: 'contact', title: () => 'Contact', k: ['contact', 'email', 'reach', 'linkedin', 'message', 'talk to', 'call', 'get in touch', 'bereiken', 'bericht', 'mailen', 'bellen', 'contact opnemen'], a: () => ({ t: L('LinkedIn is the best way to reach him. The contact page helps you write a first message.', 'LinkedIn is de beste manier om hem te bereiken. De contactpagina helpt je een eerste bericht te schrijven.'), acts: [[L('Contact page', 'Contactpagina'), 'contact'], ['LinkedIn', S.links.linkedin]] }) },
    { id: 'best', title: () => L('Strengths', 'Sterke punten'), k: ['best', 'strongest', 'strength', 'strengths', 'expertise', 'good at', 'speciality', 'specialty', 'focus', 'beste', 'sterkste', 'sterk', 'goed in', 'specialiteit'],
      a: () => ({ t: L('Three things: segmentation that needs few or no manual labels, generative 3D models of anatomy over time, and making models small and fast enough to ship. He is now adding the cloud and MLOps side.', 'Drie dingen: segmentatie die weinig of geen handmatige annotaties nodig heeft, generatieve 3D-modellen van anatomie in de tijd, en modellen klein en snel genoeg maken om ze in productie te brengen. Nu voegt hij de cloud- en MLOps-kant toe.'), acts: [[L('Vision room', 'Kamer Beeld'), 'vision'], [L('Generative room', 'Kamer Generatief'), 'generative'], [L('Software room', 'Kamer Software'), 'software']] }) },
    { id: 'bring', title: () => L('What he brings', 'Wat hij meebrengt'), k: ['bring', 'team', 'value', 'why hire', 'why him', 'brengen', 'meebrengen', 'waarde', 'waarom'],
      a: () => { const r = Lab.routeById(Lab.current); return r ? { t: L(`For ${r.fieldShort}: `, `Voor ${r.fieldShort}: `) + r.bring.join('; ') + '.', acts: [[L('Talk to him', 'Praat met hem'), 'contact']] } : { t: L('Research depth in 3D medical imaging, models that work with little labelled data, and the engineering to ship them. Each room ends with what he would bring to a team in that field.', 'Onderzoeksdiepte in 3D medische beeldvorming, modellen die werken met weinig gelabelde data, en de engineering om ze in productie te brengen. Elke kamer eindigt met wat hij een team in dat vakgebied zou brengen.'), acts: [[L('See the network', 'Bekijk het netwerk'), 'network']] }; } },
    { id: 'site', title: () => L('This website', 'Deze website'), k: ['site', 'website', 'built', 'this page', 'three.js', 'how did', 'gebouwd', 'deze pagina', 'gemaakt'], a: () => ({ t: L('Plain HTML, CSS and JavaScript with three.js. Every instrument runs in your browser on four public CT scans of children’s hips (TCIA Pediatric-CT-SEG, CC BY 4.0). The geometry code, the small neural network and this guide were written for this site.', 'Gewone HTML, CSS en JavaScript met three.js. Elk instrument draait in je browser op vier publieke CT-scans van kinderheupen (TCIA Pediatric-CT-SEG, CC BY 4.0). De geometriecode, het kleine neurale netwerk en deze gids zijn voor deze site geschreven.') }) },
    { id: 'data', title: () => L('Data and privacy', 'Data en privacy'), k: ['data', 'dataset', 'privacy', 'private', 'patient', 'patients', 'safe', 'licence', 'license', 'gegevens', 'patiënt', 'patiënten', 'veilig', 'licentie'], a: () => ({ t: L('Only public data: four CT scans from TCIA Pediatric-CT-SEG, licensed CC BY 4.0. Nothing from private cohorts appears here, and this guide runs in your browser, so what you type is not sent anywhere.', 'Alleen publieke data: vier CT-scans uit TCIA Pediatric-CT-SEG, met licentie CC BY 4.0. Niets uit privécohorten staat hier, en deze gids draait in je browser, dus wat je typt wordt nergens heen gestuurd.') }) },
    { id: 'research', title: () => L('Research', 'Onderzoek'), k: ['research', 'working on', 'current work', 'thesis', 'research question', 'hipstar', 'onderzoek', 'werkt aan', 'proefschrift', 'onderzoeksvraag'], a: () => ({ t: `${S.now} ${L('The research questions are on their own page, without spoilers.', 'De onderzoeksvragen staan op een eigen pagina, zonder spoilers.')}`, acts: [[L('Research questions', 'Onderzoeksvragen'), 'questions']] }) },
    { id: 'future', title: () => L('Building now', 'In aanbouw'), k: ['future', 'next step', 'plans', 'learning', 'roadmap', 'certification', 'certificate', 'building now', 'toekomst', 'plannen', 'leert', 'certificaat', 'in aanbouw'], a: () => ({ t: L('Building now: a hospital-ready imaging AI service and reusable AI services on AWS. Next: an image search platform on Azure, foundation-model adaptation, and certifications in 2027.', 'Nu in aanbouw: een ziekenhuisklare beeld-AI-service en herbruikbare AI-services op AWS. Daarna: een zoekplatform voor beelden op Azure, het aanpassen van foundation models en certificaten in 2027.'), acts: [[L('Building page', 'Pagina In aanbouw'), 'building']] }) },
    { id: 'teach', title: () => L('Teaching', 'Onderwijs'), k: ['teach', 'teaching', 'supervise', 'supervision', 'mentor', 'student', 'students', 'onderwijs', 'lesgeven', 'begeleiding', 'begeleidt', 'studenten'], a: () => ({ t: L('He co-taught the ESB 2025 pre-course on AI-based shape representation and co-supervised an MSc student at TU Delft on lung-cancer recurrence prediction with radiology foundation models.', 'Hij was mededocent van de ESB 2025 pre-course over AI-gebaseerde vormrepresentatie en medebegeleider van een masterstudent aan de TU Delft over het voorspellen van terugkerende longkanker met radiologische foundation models.') }) },
    { id: 'award', title: () => L('Award', 'Prijs'), k: ['award', 'awards', 'prize', 'won', 'prijs', 'prijzen', 'gewonnen'], a: () => ({ t: L('Best New Algorithm at the Global Annual Achievement Awards for AI (2022), for CovidCTNet.', 'Best New Algorithm bij de Global Annual Achievement Awards for AI (2022), voor CovidCTNet.') }) },
    { id: 'review', title: () => L('Peer review', 'Reviewwerk'), k: ['review', 'reviewer', 'peer review', 'recensent', 'reviewen'], a: () => ({ t: L('He reviews for Expert Systems with Applications, Neural Networks and IEEE TCSVT.', 'Hij reviewt voor Expert Systems with Applications, Neural Networks en IEEE TCSVT.') }) },
    { id: 'passport', title: () => L('Challenges', 'Uitdagingen'), k: ['passport', 'solved', 'challenge', 'challenges', 'game', 'score', 'opgelost', 'uitdaging', 'uitdagingen', 'spel'], a: () => ({ t: L(`Each room has a small challenge. You have solved ${Lab.passport.solved.size} of ${Lab.N}; the diamonds in the header fill as you go.`, `Elke kamer heeft een kleine uitdaging. Je hebt er ${Lab.passport.solved.size} van ${Lab.N} opgelost; de ruitjes in de kop vullen zich onderweg.`), acts: [[L('The network', 'Het netwerk'), 'network']] }) },
    { id: 'hello', title: () => L('Greeting', 'Begroeting'), k: ['hello', 'hi', 'hey', 'good morning', 'hallo', 'hoi', 'goedemorgen', 'goedemiddag'], a: () => ({ t: L('Hello. Ask about Morteza’s skills, papers or availability, or tell me where to go, for example “take me to the mesh room”.', 'Hallo. Vraag naar de vaardigheden, publicaties of beschikbaarheid van Morteza, of zeg waar je heen wilt, bijvoorbeeld “breng me naar de meshkamer”.') }) },
    { id: 'thanks', title: () => L('Thanks', 'Bedankt'), k: ['thanks', 'thank you', 'great', 'cool', 'nice', 'dank', 'bedankt', 'dankjewel', 'mooi', 'top'], a: () => ({ t: L('You’re welcome. To talk to Morteza himself, the contact page helps you write a message.', 'Graag gedaan. Wil je Morteza zelf spreken? De contactpagina helpt je een bericht te schrijven.'), acts: [['Contact', 'contact']] }) }
  ];
  S.routes.forEach((r) => KB.push({
    id: 'room:' + r.id, title: () => L(`Room ${r.n} · ${r.name}`, `Kamer ${r.n} · ${r.name}`),
    k: [r.name.toLowerCase(), r.field.toLowerCase(), r.fieldShort.toLowerCase()].concat(ROUTE_KEYS[r.id] || []),
    a: () => ({ t: L(`In Morteza’s words: “${r.does}”`, `In de woorden van Morteza: “${r.does}”`), acts: [[L(`Open room ${r.n}`, `Open kamer ${r.n}`), r.id]], cites: r.evidence.slice(0, 3).map((e) => `${e.t} (${e.s})`) })
  }));

  /* ---------- BM25 over the entries ---------- */
  const STOP = new Set(('a an the of to in on for and or is are was were be been what which who whom how does do did has have had he his him you your me my i it its this that these those with about at as by from into can could would should will tell please there their they them than then so if not no yes any some much many very also just ' +
    'where waar vertel vertellen zien weten wil graag show de het een en of van in op voor is zijn was waren wat welke wie hoe heeft hebben had hij zijn je jij jou jouw u uw mij mijn ik met over aan als bij uit dat die deze dit er niet geen wel om tot ook nog kan kun kunt zou zal mag graag eens nu toch dan maar').split(' '));
  const stem = (w) => (w.length > 5 && w.endsWith('en') ? w.slice(0, -2) : w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  const toks = (s) => (String(s).toLowerCase().replace(/[’']/g, '').match(/[a-z0-9à-ÿ+#.]+/g) || []).map((w) => w.replace(/^\.+|\.+$/g, '')).filter((w) => w && !STOP.has(w)).map(stem);
  function buildIndex() {
    const docs = KB.map((e) => {
      const kw = toks(e.k.join(' ')), tokens = kw.concat(kw, kw, toks(e.title()), toks(e.a().t)), tf = new Map();
      tokens.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
      return { e, tf, len: tokens.length };
    });
    const df = new Map();
    docs.forEach((d) => d.tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)));
    index = { docs, df, avg: docs.reduce((s, d) => s + d.len, 0) / docs.length, N: docs.length };
  }
  function bm25(qt, t) {
    if (!index) buildIndex();
    const { docs, df, avg, N } = index, k1 = 1.2, b = 0.75, uq = Array.from(new Set(qt));
    return docs.map((d) => {
      let s = 0;
      for (const w of uq) { const f = d.tf.get(w); if (!f) continue; const n = df.get(w), idf = Math.log(1 + (N - n + 0.5) / (n + 0.5)); s += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * d.len / avg)); }
      for (const k of d.e.k) if (k.includes(' ') && t.includes(' ' + k + ' ')) s += 1;
      const cov = uq.length ? uq.filter((w) => d.tf.has(w)).length / uq.length : 0;
      return { id: d.e.id, title: d.e.title(), s, cov, e: d.e };
    }).sort((x, y) => y.s - x.s);
  }
  const THRESH = 1.6;
  const has = (t, k) => t.includes(' ' + k + ' ') || (k.length > 5 && t.includes(k));

  G.explain = function (raw) {
    const q = String(raw || '').trim();
    const t = ' ' + q.toLowerCase().replace(/[?!.,;:()"“”]+/g, ' ').replace(/\s+/g, ' ') + ' ';
    const tokens = toks(q), ranked = bm25(tokens, t), rules = [], R = (name, fired) => { rules.push({ name, fired: !!fired }); return !!fired; };
    const done = (decision, answer) => {
      const names = [L('Long text: treat it as a job ad', 'Lange tekst: behandel als vacature'), L('Asks for the next room', 'Vraagt om de volgende kamer'), L('A navigation verb and a known place', 'Een navigatiewerkwoord en een bekende plek'),
        L('Asks what he has done in a field', 'Vraagt wat hij in een vakgebied heeft gedaan'), L('Asks about a skill', 'Vraagt naar een vaardigheid'), L(`Retrieval score ≥ ${THRESH} and most words matched`, `Retrievalscore ≥ ${THRESH} en de meeste woorden gevonden`), L('Otherwise: decline', 'Anders: weigeren')];
      while (rules.length < names.length) rules.push({ name: names[rules.length], fired: false });
      return { q, tokens, ranked, top: ranked.filter((x) => x.s > 0), rules, decision, answer };
    };
    // 1 · job ad
    if (R(L('Long text: treat it as a job ad', 'Lange tekst: behandel als vacature'), q.length > 280)) {
      const m = Lab.match(q), tot = m.use.length + m.building.length + m.next.length + m.gaps.length, pc = tot ? Math.round((m.use.length + m.building.length) / tot * 100) : 0;
      return done({ kind: 'tool', tool: { tool: 'match_job_ad', args: { characters: q.length } } },
        { t: L(`That looks like a job ad. ${pc}% of the ${tot} skills it names are in use or being built: ${m.use.length} in use, ${m.building.length} building, ${m.next.length} planned, ${m.gaps.length} not on the list yet${m.gaps.length ? ` (${m.gaps.join(', ')})` : ''}.`,
          `Dat lijkt op een vacature. ${pc}% van de ${tot} genoemde vaardigheden is in gebruik of in aanbouw: ${m.use.length} in gebruik, ${m.building.length} in aanbouw, ${m.next.length} gepland, ${m.gaps.length} nog niet op de lijst${m.gaps.length ? ` (${m.gaps.join(', ')})` : ''}.`),
          acts: [[L('See the full match', 'Bekijk de volledige match'), () => { Lab.toolboxPrefill = q; location.hash = 'toolbox'; }]], cites: [L('Skill list', 'Lijst met vaardigheden')] });
    }
    // 2 · next room
    if (R(L('Asks for the next room', 'Vraagt om de volgende kamer'), / next (room|route) | volgende kamer /.test(t))) {
      const i = S.routes.findIndex((r) => r.id === Lab.current), nx = S.routes[(i + 1) % Lab.N];
      return done({ kind: 'tool', tool: { tool: 'navigate', args: { to: nx.id } } }, { t: L(`Opening room ${nx.n}, ${nx.name}.`, `Ik open kamer ${nx.n}, ${nx.name}.`), go: nx.id });
    }
    // 3 · navigation
    let nav = null;
    if (/ (go|open|show|take|bring|visit|navigate|jump|ga|toon|breng|bezoek|navigeer|naar) /.test(t)) for (const [id, words] of TARGETS) if (words.some((w) => has(t, w))) { nav = id; break; }
    if (R(L('A navigation verb and a known place', 'Een navigatiewerkwoord en een bekende plek'), nav)) {
      return done({ kind: 'tool', tool: { tool: 'navigate', args: { to: nav } } }, { t: L(`Opening ${label(nav)}.`, `Ik open ${label(nav)}.`), go: nav });
    }
    // 4 · what has he done in a field
    const routeHit = S.routes.find((r) => has(t, r.field.toLowerCase()) || has(t, r.fieldShort.toLowerCase()) || has(t, r.name.toLowerCase()));
    if (R(L('Asks what he has done in a field', 'Vraagt wat hij in een vakgebied heeft gedaan'), routeHit && / (done|did|do in|work in|worked in|experience in|evidence|project|projects|background in|gedaan|deed|gewerkt|ervaring in|bewijs|projecten|achtergrond in) /.test(t))) {
      const e = KB.find((x) => x.id === 'room:' + routeHit.id);
      return done({ kind: 'answer', entry: e.id }, e.a());
    }
    // 5 · skills
    const m = Lab.match(q), found = m.use.concat(m.building, m.next);
    const skillQ = / (know|knows|experience|experienced|familiar|worked|use|used|uses|skill|skills|proficient|can he|can you|does he|do you|has he|have you|ken|kent|kennis|ervaring|werkt|gewerkt|gebruikt|gebruik|vaardigheid|vaardigheden|kan hij) /.test(t);
    if (R(L('Asks about a skill', 'Vraagt naar een vaardigheid'), skillQ && (found.length || m.gaps.length))) {
      const parts = found.slice(0, 5).map((s) => `${s.name}: ${s.status === 'use' ? L('in use', 'in gebruik') : s.status === 'building' ? L('building now', 'nu in aanbouw') : L('planned', 'gepland')} (${s.ev})`);
      if (m.gaps.length) parts.push(`${m.gaps.slice(0, 3).join(', ')}: ${L('not on his skill list yet', 'staat nog niet op zijn lijst')}`);
      const r = found.length ? Lab.routeById(found[0].route) : null;
      return done({ kind: 'tool', tool: { tool: 'lookup_skills', args: { skills: found.map((s) => s.id).concat(m.gaps) } } },
        { t: parts.join('. ') + '.', acts: r ? [[L(`Open room ${r.n}`, `Open kamer ${r.n}`), r.id], [L('All skills', 'Alle vaardigheden'), 'toolbox']] : [[L('All skills', 'Alle vaardigheden'), 'toolbox']], cites: found.slice(0, 3).map((s) => s.name + ' · ' + s.ev) });
    }
    // 6 · retrieval
    const best = ranked[0];
    if (R(L(`Retrieval score ≥ ${THRESH} and most words matched`, `Retrievalscore ≥ ${THRESH} en de meeste woorden gevonden`), best && best.s >= THRESH && (best.cov >= 0.6 || (best.cov >= 0.5 && best.s >= 3.5)))) {
      const ans = best.e.a();
      return done({ kind: 'answer', entry: best.id }, Object.assign({ cites: [best.title + L(' · from the CV', ' · uit het cv')] }, ans));
    }
    // 7 · decline
    R(L('Otherwise: decline', 'Anders: weigeren'), true);
    return done({ kind: 'refuse' }, { t: L('I can only answer from Morteza’s CV, and I did not find that there. Ask about his skills, papers, availability or one of the rooms, or contact him directly.', 'Ik kan alleen antwoorden vanuit het cv van Morteza, en daar vond ik dit niet. Vraag naar zijn vaardigheden, publicaties, beschikbaarheid of een van de kamers, of neem direct contact met hem op.'), acts: [['Contact', 'contact'], [L('The network', 'Het netwerk'), 'network']] });
  };
  G.answer = (q) => G.explain(q).answer;

  /* ---------- chat panel ---------- */
  function add(who, text, acts, cites) {
    const d = document.createElement('div');
    d.className = 'msg ' + who;
    d.textContent = text;
    if (cites && cites.length) { const s = document.createElement('div'); s.className = 'src'; s.textContent = L('Sources: ', 'Bronnen: ') + cites.map((c, i) => `[${i + 1}] ${c}`).join('  '); d.appendChild(s); }
    if (acts && acts.length) {
      const a = document.createElement('div');
      a.className = 'acts';
      for (const [lab, target] of acts) {
        if (typeof target === 'string' && /^https?:/.test(target)) { const l = document.createElement('a'); l.href = target; l.target = '_blank'; l.rel = 'noopener'; l.textContent = lab + ' ↗'; a.appendChild(l); }
        else {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'act'; b.textContent = lab + ' →';
          b.addEventListener('click', () => { if (typeof target === 'function') target(); else location.hash = target; if (Lab.narrow()) G.close(); });
          a.appendChild(b);
        }
      }
      d.appendChild(a);
    }
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }
  function ask(q) {
    if (!q.trim()) return;
    add('me', q.length > 300 ? q.slice(0, 280) + '…' : q);
    const r = G.answer(q);
    setTimeout(() => {
      add('bot', r.t, r.acts, r.cites);
      if (r.go) setTimeout(() => { location.hash = r.go; if (Lab.narrow()) G.close(); }, 450);
    }, Lab.reduced ? 0 : 260);
  }
  G.context = function (view) {
    if (!sugg) return;
    const r = Lab.routeById(view);
    const list = r ? [L(`What has he done in ${r.fieldShort}?`, `Wat heeft hij gedaan in ${r.fieldShort}?`), L('What would he bring to my team?', 'Wat zou hij mijn team brengen?'), L('Take me to the next room', 'Breng me naar de volgende kamer'), L('How do I contact him?', 'Hoe neem ik contact op?')]
      : view === 'toolbox' ? [L('Does he know Kubernetes?', 'Kent hij Kubernetes?'), L('Does he use PyTorch?', 'Gebruikt hij PyTorch?'), L('What is he building now?', 'Wat is er nu in aanbouw?'), L('Take me to the network', 'Breng me naar het netwerk')]
        : [L('What is he best at?', 'Waar is hij het beste in?'), L('Is he available?', 'Is hij beschikbaar?'), L('Does he know point clouds?', 'Kent hij puntenwolken?'), L('Take me to the software room', 'Breng me naar de kamer Software')];
    sugg.innerHTML = '';
    list.forEach((s) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); sugg.appendChild(b); });
  };
  G.open = function () {
    panel.hidden = false; btn.hidden = true; btn.setAttribute('aria-expanded', 'true');
    if (!greeted) { greeted = true; add('bot', L('Hi, I am the lab guide. I answer from Morteza’s CV, show my sources and can take you to any room. You can also paste a job ad. What would you like to know?', 'Hoi, ik ben de labgids. Ik antwoord vanuit het cv van Morteza, laat mijn bronnen zien en breng je naar elke kamer. Je kunt ook een vacature plakken. Wat wil je weten?')); }
    input.focus();
  };
  G.close = function () { panel.hidden = true; btn.hidden = false; btn.setAttribute('aria-expanded', 'false'); btn.focus({ preventScroll: true }); };
  G.init = function () {
    btn = document.createElement('button');
    btn.className = 'guide-btn'; btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'guide'); btn.setAttribute('aria-label', L('Ask the lab guide', 'Vraag het de labgids'));
    btn.innerHTML = `<b>?</b><span>${L('Ask the lab', 'Vraag het lab')}</span>`;
    panel = document.createElement('section');
    panel.className = 'guide'; panel.id = 'guide'; panel.hidden = true; panel.setAttribute('aria-label', L('Lab guide', 'Labgids'));
    panel.innerHTML = `<header><div><b>${L('Lab guide', 'Labgids')}</b><span>${L('Answers from Morteza’s CV · runs in your browser', 'Antwoorden uit het cv van Morteza · draait in je browser')}</span></div><button type="button">${L('close', 'sluiten')}</button></header>
      <div class="g-log" aria-live="polite"></div><div class="g-sugg"></div>
      <form class="g-form"><label class="sr" for="gIn">${L('Ask the lab guide', 'Vraag het de labgids')}</label><input id="gIn" autocomplete="off" placeholder="${L('Ask, or paste a job ad', 'Vraag iets, of plak een vacature')}"><button type="submit">${L('Ask', 'Vraag')}</button></form>`;
    document.body.append(btn, panel);
    log = $('.g-log', panel); input = $('#gIn', panel); sugg = $('.g-sugg', panel);
    btn.addEventListener('click', G.open);
    $('header button', panel).addEventListener('click', G.close);
    $('form', panel).addEventListener('submit', (e) => { e.preventDefault(); const q = input.value; input.value = ''; ask(q); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) G.close(); });
    G.context(Lab.current);
  };
})();
