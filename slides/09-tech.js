/* Hidden technical slide for the jury questions (press H). One flow from public source to worded answer, the guardrail, then the
   path from prototype to incubator. Facts: evidence-desk README and docs/architecture.md. */
(function () {
  'use strict';
  const COL = [
    { h: 'Public sources', l: ['Elia Open Data', 'ENTSO-E', 'Energy-Charts', 'EDF outages', 'Market news'] },
    { h: 'Store', l: ['DuckDB mirror', 'CSV day cache', 'Knowledge graph'] },
    { h: 'Engine', l: ['Python, FastAPI', 'Every calculation', 'Similar earlier days'] },
    { h: 'Language model', l: ['Understands the question', 'Words the answer', 'Types no numbers'] },
    { h: 'Delivery', l: ['Dashboard, alerts page', 'Teams card, not sending yet', 'E-mail briefing as draft'] },
  ];
  const PATH = [
    { h: 'Now', l: ['Working prototype', 'Public data only', 'One process, Docker'] },
    { h: 'Pilot', l: ['Login and rate limit', 'Automatic run, phone alerts', 'Market team feedback'] },
    { h: 'Service', l: ['Elia hosting, monitoring', 'Report export', 'More markets and sources'] },
  ];
  const X = i => 96 + i * 352;
  Deck.register({
    id: 'tech', order: 99, hidden: true, title: 'Technical', tag: 'Technical backup', steps: 3,
    notes: {
      title: 'Technical backup (hidden, press H)',
      script: 'Public sources go into a local store. A Python engine does every calculation. The language model only receives finished facts with placeholders, and words the answer. A sentence that contains a digit of its own is refused. From here, the path is a pilot with login and a daily run, then a hosted service.',
      notes: [
        'Not part of the three minutes. Open with H, return with H.',
        'Guardrail: the model gets facts as placeholders such as {price}; the app fills in the values. A digit outside a placeholder, an unknown placeholder or causal wording is refused, then fixed sentences are used (README, "The language model").',
        'Today there is no login and no rate limit, and no automatic daily run: these are the pilot items (README, "Running it as a service" and "Limits").',
        'The incubator path is our proposal, not an agreed plan.',
        'Built today: dashboard, alerts page for the last four complete days, question bar, follow-up questions in the same thread (a follow-up can ask for a chart; that needs the language model key), clickable sources, similar days, knowledge graph. Not built yet: phone alerts, report export.',
      ],
    },
    html: `
      <h2 class="title" data-b="0">From public data to a checked answer.</h2>
      <div class="tc-flow" data-b="0" data-stagger="110">
        ${COL.map((c, i) => `<section class="tc-col${i === 3 ? ' lm' : ''}" style="left:${i * 352}px"><h3>${c.h}</h3><ul class="label">${c.l.map(t => `<li>${t}</li>`).join('')}</ul></section>`).join('')}
      </div>
      <svg class="tc-arrows" width="1920" height="60" viewBox="0 0 1920 60" aria-hidden="true">
        ${COL.slice(1).map((c, i) => `<path d="M${X(i) + 14} 30H${X(i + 1) - 16}" data-b="0" data-draw data-draw-ms="500" data-delay="${300 + i * 160}"/>`).join('')}
        ${COL.map((c, i) => `<circle class="${i === 3 ? 'lm' : ''}" cx="${X(i)}" cy="30" r="9"/>`).join('')}
      </svg>
      <div class="tc-guard" data-b="1"><code>“The price reached <b>{price}</b>.”</code><span class="label">The app fills in the number. A digit typed by the model is refused.</span></div>
      <div class="tc-path" data-b="2" data-stagger="140">
        ${PATH.map((p, i) => `<section class="${i === 0 ? 'now' : ''}"><h3>${p.h}</h3><p class="label">${p.l.join('<br>')}</p></section>`).join('')}
      </div>
      <p class="src">Evidence Desk README and architecture notes, 10 December 2026 · pilot and service steps are our proposal</p>`,
  });
})();
