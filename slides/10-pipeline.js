/* Technical backup, first slide (H opens it): the whole pipeline as one path that weaves between two lanes.
   Upper lane = plain code (ink, filled), lower lane = language model (teal, hollow). The path dips into the model lane
   three times and comes back through a code check each time: that is the architecture in one picture.
   Facts (Evidence Desk, commit 65cbcf0 of 10 December 2026): runtime/orchestrator.py (prepare: 27 indicators, 13 facts;
   run_case: investigate, signs, rule, one correction), solver/detect.py (spread against the 90 days before),
   runtime/answering.py (word, check_answer, assert_grounded), guard/verify.py (digit and causal-wording checks). */
(function () {
  'use strict';
  const CY = 170, MY = 400;                                   // lane heights inside the drawing
  const N = [
    { x: 140, k: 'c', n: 'Sources', s: ['Elia, ENTSO-E,', 'Energy-Charts, news'], b: 0 },
    { x: 330, k: 'c', n: 'Detect', s: ['against the', '90 days before'], b: 0 },
    { x: 500, k: 'c', n: 'Measure', s: ['27 indicators,', '13 facts'], b: 0 },
    { x: 680, k: 'm', n: 'Investigate', s: ['asks for data', 'through 5 tools'], b: 1 },
    { x: 860, k: 'c', g: 1, n: 'Rule out', s: ['explanations with', 'the wrong sign'], b: 1 },
    { x: 1040, k: 'm', n: 'Propose a rule', s: ['from a fixed', 'vocabulary'], b: 1 },
    { x: 1220, k: 'c', g: 1, n: 'Evaluate', s: ['true, false', 'or unknown'], b: 1 },
    { x: 1370, k: 'm', n: 'Word', s: ['sentences with', 'empty slots'], b: 1 },
    { x: 1510, k: 'c', g: 1, n: 'Check', s: ['no digit, no', 'causal words'], b: 1 },
    { x: 1706, k: 'a', n: 'Answer', s: ['every number', 'sourced'], b: 1 },
  ];
  const y = n => (n.k === 'm' ? MY : CY);
  const seg = (a, b) => (y(a) === y(b) ? `H${b.x}` : `C${(a.x + b.x) / 2} ${y(a)} ${(a.x + b.x) / 2} ${y(b)} ${b.x} ${y(b)}`);
  const path = (from, to) => `M${N[from].x} ${y(N[from])}` + N.slice(from + 1, to + 1).map((n, i) => seg(N[from + i], n)).join('');
  const label = n => {
    const end = n.k === 'a';
    const tx = end ? n.x + 22 : n.x, anchor = end ? 'end' : 'middle';
    const top = n.k === 'm' ? MY + 58 : CY - 96;
    return `<text class="pl-name ${n.k}" x="${tx}" y="${top}" text-anchor="${anchor}">${n.n}</text>` +
      n.s.map((t, i) => `<text class="pl-sub" x="${tx}" y="${top + 30 + i * 24}" text-anchor="${anchor}">${t}</text>`).join('');
  };
  const mark = n => n.k === 'm' ? `<circle class="pl-m" cx="${n.x}" cy="${MY}" r="15"/>`
    : `<circle class="pl-${n.k}" cx="${n.x}" cy="${CY}" r="${n.k === 'a' ? 18 : 13}"/>`;

  Deck.register({
    id: 'pipeline', order: 90, hidden: true, title: 'Pipeline', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: the pipeline (press H)',
      script: 'Everything that is a number is computed by plain code: reading the public data, detecting the episode, measuring twenty-seven indicators and thirteen facts. The language model comes in three times: it investigates by asking for data, it proposes a rule, and it words the answer. Each time, its output goes back through code: explanations with the wrong sign are ruled out, the rule is evaluated by logic, and the wording is checked before anything reaches the screen.',
      notes: [
        'Not part of the three minutes. H opens this slide, the arrow keys walk through the technical slides, H returns.',
        'Sources read at answer time: 13 Elia Open Data datasets (imbalance, activations, wind, solar, load, outages, flows, bids), ENTSO-E Transparency (imbalance prices abroad, forecasts and actuals), Energy-Charts (day-ahead price), and public news.',
        'Detect: the spread is the imbalance price minus the day-ahead price; a quarter-hour is flagged beyond the 99.5 % level of the 90 days before, or at 500 euro per MWh or more.',
        'Investigate: the model can call five tools (a series, an outage, graph neighbours, documents, test a rule). It sees data only up to the end of the episode.',
        'Word: the model gets sentence templates with slot names and no values. Check: a digit outside a slot or causal wording puts the fixed sentence back.',
        'Model: Claude Opus 5.5. Without a key the app still answers, with fixed sentences.',
        'A new investigation takes about a minute in the background; a stored one is reused. This story path is switched on by a setting (it is on in the demo).',
      ],
    },
    html: `
      <h2 class="title" data-b="0">Code computes. The model words.<br>Code checks.</h2>
      <svg class="pl-svg" width="1728" height="540" viewBox="0 0 1728 540">
        <g data-b="0">
          <path class="pl-lane" d="M96 ${CY}H1728"/><path class="pl-lane" d="M246 ${MY}H1728"/>
          <text class="pl-lname" x="0" y="${CY + 7}">CODE</text>
          <text class="pl-lname lm" x="0" y="${MY + 7}">LANGUAGE MODEL</text>
        </g>
        <path class="pl-path" d="${path(0, 2)}" data-b="0" data-draw data-draw-ms="900" data-delay="200"/>
        <path class="pl-path" d="${path(2, 9)}" data-b="1" data-draw data-draw-ms="2000"/>
        ${N.map((n, i) => `<g class="pl-node ${n.k}${n.g ? ' g' : ''}" data-b="${n.b}" style="--delay:${n.b === 0 ? 200 + i * 300 : (i - 2) * 250}ms">${mark(n)}${label(n)}</g>`).join('')}
      </svg>
      <p class="pl-lead lead" data-b="2">Three model steps. Each one returns through a code check.</p>
      <p class="src">Evidence Desk code, 10 December 2026: runtime/orchestrator.py, runtime/answering.py, solver/detect.py, guard/verify.py</p>`,
  });
})();
