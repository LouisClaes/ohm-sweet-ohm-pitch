/* Technical backup: the neurosymbolic core, on the real case of 7 December. Three columns, read left to right:
   facts computed by code (true, false or unknown), the rule the language model proposed from a fixed vocabulary, and
   the verdict that logic gives. Ink = symbolic (code), teal = neural (language model).
   Everything shown is read from the app's store by build_tech_data.py (TECH_DATA.rules): the six facts and their truth
   values, the stored rule and label of the main episode, its status. Code: solver/facts.py, solver/rules.py (Kleene
   three-valued evaluation, rule check), registries/rules_vocab.json (13 predicates), guard/verify.py. */
(function () {
  'use strict';
  const R = (window.TECH_DATA || {}).rules;
  if (!R) { console.error('[deck] tech_data.js is missing: run build_tech_data.py'); return; }
  const lit = l => `${l.pred}(${l.args.map(a => (a === '*' ? '?U' : a)).join(', ')})`;
  const F = R.facts, ROW = 56, FY = 392;
  const status = { ai_hypothesis: 'AI hypothesis', confirmed: 'Confirmed by a public report', contradicted: 'Contradicted' }[R.status];
  const rowOf = l => F.sample.findIndex(f => f.pred === l.pred && f.args.join() === l.args.join());
  Deck.register({
    id: 'rules', order: 93, hidden: true, title: 'Neurosymbolic rules', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: neurosymbolic AI, on the real case',
      script: `Neurosymbolic means two kinds of AI with separate jobs. The symbolic part is code: it turns the data of an episode into facts, each one true, false or unknown. For this episode that is ${F.n} facts. The neural part is the language model: it reads the true facts and proposes a type of event, as a rule written in a fixed vocabulary of ${R.predicates.length} predicates. Then logic decides. Here both conditions are true, so the rule holds, and the label appears on screen as an ${status}.`,
      notes: [
        `The stored rule of 7 December, word for word: "${R.label}: ${R.literals.map(lit).join(' ∧ ')}". Definition: ${R.definition}`,
        `imported_price: ${R.definitions.imported_price}. si_state: ${R.definitions.si_state}.`,
        `The ${F.n} facts of this episode: ${F.true} true, ${F.false} false, ${F.unknown} unknown. "Unknown" is real here: the outage table was not in the local copy of the data, so new_outage is unknown, not false; Great Britain published no price, so abroad(GB) is unknown.`,
        'Three-valued (Kleene) logic: in an AND, false wins over unknown and unknown wins over true. A missing fact is unknown, never false.',
        'What code refuses in a proposed rule: a predicate outside the vocabulary, a wrong number of arguments, a threshold off the fixed grid, a rule without a cause, signs that contradict the episode, a digit or a plant or company name in the label, and a rule that does not hold on its own episode. The model gets one correction; otherwise the label is "unknown".',
        'A rule is an AND of at most six conditions, not a general program. The vocabulary: ' + R.predicates.join(', ') + '.',
        'The label is a hypothesis about the type of event. It is not a proven cause, and the screen says "AI hypothesis".',
      ],
    },
    html: `
      <h2 class="title" data-b="0">The model proposes a rule.<br>Logic decides if it holds.</h2>
      <p class="tk-key label" data-b="0"><span><i class="k-code"></i>Symbolic: code</span><span><i class="k-lm"></i>Neural: language model</span></p>

      <section class="ru-col c1" data-b="0">
        <p class="kicker">Facts, from code</p>
        <ul class="ru-facts">${F.sample.map(f => `<li class="${f.truth}"><code>${lit(f)}</code><span class="ru-t"><i></i>${f.truth}</span></li>`).join('')}</ul>
        <p class="label ru-n"><b>${F.n}</b> facts for this episode: <b>${F.true}</b> true, <b>${F.false}</b> false, <b>${F.unknown}</b> unknown</p>
      </section>

      <svg class="ru-wire" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
        ${R.literals.map((l, i) => `<path d="M648 ${FY + rowOf(l) * ROW}C700 ${FY + rowOf(l) * ROW} 690 ${488 + i * 62} 742 ${488 + i * 62}" data-b="1" data-draw data-draw-ms="600" data-delay="${200 + i * 150}"/>`).join('')}
        <path d="M1236 519H1316" data-b="2" data-draw data-draw-ms="400"/>
      </svg>

      <section class="ru-col c2" data-b="1">
        <p class="kicker lm">Rule, proposed by the model</p>
        <p class="ru-label">${R.label}</p>
        <p class="ru-rule">${R.literals.map((l, i) => `<code>${i ? '<b>∧</b> ' : ''}${lit(l)}</code>`).join('')}</p>
        <p class="label ru-gloss">The price lay above every Belgian upward bid, while the system was short.</p>
      </section>

      <section class="ru-col c3" data-b="2">
        <p class="kicker">Verdict, from logic</p>
        <p class="ru-verdict"><code>true ∧ true</code><b>holds</b></p>
        <p class="ru-status"><i></i>${status}</p>
        <p class="ru-kleene"><code>true ∧ unknown = unknown</code><code>false ∧ unknown = false</code></p>
        <p class="label">A missing measurement is unknown, never false.</p>
      </section>

      <p class="ru-lead lead" data-b="2">A rule outside the ${R.predicates.length}-predicate vocabulary, or failing on its own episode, is refused.</p>
      <p class="src">Evidence Desk store, read 11 December 2026: facts and rule of the episode of 7 December, 15:45 to 19:15 · solver/facts.py, solver/rules.py, registries/rules_vocab.json</p>`,
  });
})();
