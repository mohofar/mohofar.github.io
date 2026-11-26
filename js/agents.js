/* 07 · Agents: an inspector for the lab guide. Type a question and see tokens, BM25 retrieval, the decision and the answer. */
(function () {
  'use strict';
  const Lab = window.Lab, ui = Lab.ui, L = Lab.L, esc = Lab.esc, $ = Lab.$, $$ = Lab.$$;
  const dec = (v, d) => Lab.fmt(v, d);
  const EXAMPLES = () => [
    L('What is he best at?', 'Waar is hij het beste in?'),
    L('Take me to the mesh room', 'Breng me naar de meshkamer'),
    L('Does he know Kubernetes?', 'Kent hij Kubernetes?'),
    L('What is the weather in Delft?', 'Wat voor weer is het in Delft?'),
    L('Which papers are published?', 'Welke publicaties zijn verschenen?')
  ];
  Lab.makeRoom('agents', {
    noGL: true,
    setup(ctx) {
      ctx.done = { cite: false, tool: false, refuse: false };
      const box = ui.div('ag');
      box.innerHTML = `<form class="ag-ask"><label class="sr" for="agQ">${L('Question for the lab guide', 'Vraag voor de labgids')}</label><input id="agQ" autocomplete="off" placeholder="${L('Ask the guide anything about Morteza', 'Vraag de gids iets over Morteza')}"><button type="submit">${L('Run', 'Start')}</button></form>
        <div class="ag-chips">${EXAMPLES().map((q) => `<button type="button">${esc(q)}</button>`).join('')}</div>
        <div class="ag-flow">
          <section class="ag-st"><h4><span>1</span>${L('Tokens', 'Tokens')}</h4><div class="ag-tok" data-tok></div></section>
          <section class="ag-st"><h4><span>2</span>${L('Retrieve · BM25', 'Ophalen · BM25')}</h4><ol class="ag-rank" data-rank></ol></section>
          <section class="ag-st"><h4><span>3</span>${L('Decide', 'Beslissen')}</h4><ul class="ag-rules" data-rules></ul><pre class="ag-tool" data-tool hidden></pre></section>
          <section class="ag-st"><h4><span>4</span>${L('Answer', 'Antwoord')}</h4><p class="ag-ans" data-ans></p><div class="ag-cites" data-cites></div><div class="cta" data-run></div></section>
        </div>`;
      ctx.inst.appendChild(box);
      ctx.el = { q: $('#agQ', box), tok: $('[data-tok]', box), rank: $('[data-rank]', box), rules: $('[data-rules]', box), tool: $('[data-tool]', box), ans: $('[data-ans]', box), cites: $('[data-cites]', box), run: $('[data-run]', box) };
      $('form', box).addEventListener('submit', (e) => { e.preventDefault(); inspect(ctx, ctx.el.q.value); });
      $$('.ag-chips button', box).forEach((b) => b.addEventListener('click', () => { ctx.el.q.value = b.textContent; inspect(ctx, b.textContent); }));
      ctx.spec.textContent = L('Rule-based agent · BM25 over the CV · runs in your browser', 'Agent met regels · BM25 over het cv · draait in je browser');
      const P = ctx.panel;
      P.appendChild(ui.div('probe', L('In production, step 4 would be a language-model call grounded on the retrieved entries. Here the answer is assembled from them, so the whole pipeline runs offline and you can see every decision.',
        'In productie zou stap 4 een aanroep van een taalmodel zijn, gegrond op de opgehaalde items. Hier wordt het antwoord daaruit samengesteld, zodat de hele pipeline offline draait en je elke beslissing kunt zien.')));
      ctx.liveSteps = () => {
        const d = ctx.done, m = (ok) => (ok ? '✓' : '·');
        ctx.ch.live(`${m(d.cite)} ${L('An answer with sources', 'Een antwoord met bronnen')}\n${m(d.tool)} ${L('A tool call', 'Een tool-aanroep')}\n${m(d.refuse)} ${L('A polite refusal', 'Een beleefde weigering')}`);
        if (d.cite && d.tool && d.refuse) ctx.ch.win();
      };
      ctx.liveSteps();
      ctx.actions.appendChild(ui.btn(L('Show me', 'Laat zien'), 'ghost', () => { const q = EXAMPLES()[0]; ctx.el.q.value = q; inspect(ctx, q); }));
      inspect(ctx, EXAMPLES()[0], true);
    },
    enter() {}
  });
  function inspect(ctx, q, auto) {
    if (!q || !q.trim() || !Lab.guide || !Lab.guide.explain) return;
    const ex = Lab.guide.explain(q), E = ctx.el;
    E.tok.innerHTML = ex.tokens.length ? ex.tokens.map((t) => `<span>${esc(t)}</span>`).join('') : `<span>${L('(no content words)', '(geen inhoudswoorden)')}</span>`;
    const mx = Math.max(1e-6, ...ex.ranked.slice(0, 5).map((x) => x.s));
    E.rank.innerHTML = ex.ranked.slice(0, 5).map((x, i) => `<li class="${i === 0 && x.s > 0 ? 'top' : ''}"><span>${esc(x.title)}</span><span class="b"><i style="width:${(x.s / mx * 100).toFixed(0)}%"></i></span><span class="s">${dec(x.s, 2)}</span></li>`).join('');
    E.rules.innerHTML = ex.rules.map((r) => `<li class="${r.fired ? 'on' : ''}">${r.fired ? '●' : '○'} ${esc(r.name)}</li>`).join('');
    E.tool.hidden = !ex.decision.tool;
    if (ex.decision.tool) E.tool.textContent = JSON.stringify(ex.decision.tool, null, 2);
    E.ans.textContent = ex.answer.t;
    E.cites.innerHTML = (ex.answer.cites || []).map((c, i) => `<span><b>[${i + 1}]</b>${esc(c)}</span>`).join('');
    E.run.innerHTML = '';
    if (ex.answer.go) {
      const b = ui.btn(L('Run this tool →', 'Voer deze tool uit →'), '', () => { location.hash = ex.answer.go; });
      E.run.appendChild(b);
    }
    if (auto) return;
    if (ex.decision.kind === 'answer' && ex.answer.cites && ex.answer.cites.length) ctx.done.cite = true;
    if (ex.decision.tool) ctx.done.tool = true;
    if (ex.decision.kind === 'refuse') ctx.done.refuse = true;
    ctx.liveSteps();
  }
})();
