/* Technical backup: how the language model is fenced in, and what it can do.
   Left: four fences around the model, from the inside out (what it may see, what it may pick from, the shape of its
   answer, the last check before the screen). Right: the tools it can call, and the chart tool at work: the tool's own
   example call from the code (runtime/followup.py), drawn here from the real series of 7 December (TECH_DATA.chart).
   Code: runtime/orchestrator.py (blind case), runtime/tools.py (5 investigation tools), runtime/followup.py
   (get_values, show_chart), llm.py (schema-constrained output), guard/verify.py (digit and causal-wording checks). */
(function () {
  'use strict';
  const C = (window.TECH_DATA || {}).chart;
  if (!C) { console.error('[deck] tech_data.js is missing: run build_tech_data.py'); return; }
  const fmt = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-GB', { maximumFractionDigits: 0 });
  const FENCE = ['Checked before the screen: no digit, no causal wording', 'A fixed answer form', 'Registered indicators and tools only', 'Blind: data up to the end of the episode'];
  const TOOLS = [['Investigation', ['get_series', 'get_outage', 'kg_neighbours', 'find_documents', 'test_rule']], ['Follow-up', ['get_values', 'show_chart']]];
  const PW = 760, PH = 66, n = C.t.length, px = i => +(i * PW / (n - 1)).toFixed(1);
  const panel = (p, k) => {
    const lo = Math.min(0, ...p.values), hi = Math.max(0, ...p.values), y = v => +(PH - (v - lo) / (hi - lo) * PH).toFixed(1);
    const ext = p.values.reduce((b, v, i) => (Math.abs(v) > Math.abs(p.values[b]) ? i : b), 0);
    const right = ext > n * 0.6;
    return `<g transform="translate(0 ${k * 128})">
      <text class="ag-pn" x="0" y="-14">${p.name}</text>
      <path class="ag-zero" d="M0 ${y(0)}H${PW}"/>
      <path class="ag-peak" d="M${px(C.peak_i)} -6V${PH + 6}"/>
      <path class="ag-line" d="M${p.values.map((v, i) => `${px(i)} ${y(v)}`).join('L')}"/>
      <circle class="ag-pt" cx="${px(ext)}" cy="${y(p.values[ext])}" r="7"/>
      <text class="ag-val${right ? ' end' : ''}" x="${px(ext) + (right ? -16 : 16)}" y="${y(p.values[ext]) + (p.values[ext] < 0 ? 4 : 22)}">${fmt(p.values[ext])} ${p.unit}</text>
    </g>`;
  };
  Deck.register({
    id: 'agent', order: 95, hidden: true, title: 'Grounded AI', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: how the model is grounded, and its skills',
      script: 'The language model works inside four fences. It is blind to everything after the episode ended. It can only pick from registered indicators and tools. Its answer has to fit a fixed form. And before anything reaches the screen, code refuses a digit the model typed or a causal claim. Inside those fences it has real skills: it can ask for a series, an outage, the graph around a company, documents, or test a rule on earlier episodes. In a follow-up it can ask for a chart: it names the indicators and the window, code draws it from the data, and every figure stays clickable to its source.',
      notes: [
        'The model does see numbers (the values at the peak, the last 24 quarter-hours of each indicator). It never types them: sentences carry slots, the app fills in the value. Say "types no numbers", not "sees no numbers".',
        'The chart call on the slide is the example in the tool\'s own description in the code: ' + JSON.stringify(C.call) + '. The lines are the real series of 7 December. The model cannot pass data to the chart, only indicator names and a time window; code keeps at most three panels.',
        'Custom visuals: in the first answer the model picks one of nine chart templates (or none) for the main indicators; in a follow-up it calls show_chart. In both cases code builds the chart and remembers every point for a click.',
        'A clickable number opens: the value unrounded, its unit, the dataset and the rows it came from, the formula and its inputs, when it was retrieved and from which copy.',
        'Causal wording check: seven English phrases (caused, causes, because of, due to, led to, triggered, resulted in). A failed line is replaced by its fixed sentence; there is no retry.',
        'Roles (aFRR, mFRR, Imbalance, FCR, Account management) change the angle and the order of the answer, not the analysis.',
        'Model: Claude Opus 5.5, every call in a ledger, a daily cost cap. Without a key the app still answers with fixed sentences. No evaluation score has been run yet: do not quote one.',
      ],
    },
    html: `
      <h2 class="title" data-b="0">The model can ask for data.<br>It cannot make data.</h2>
      <div class="ag-fences" data-b="0" data-stagger="170">
        ${FENCE.map((t, i) => `<div class="ag-f f${i}" data-stagger-item><span class="label"><b>${4 - i}</b>${t}</span></div>`).join('')}
        <div class="ag-core" data-stagger-item><i></i><span>Language model</span></div>
      </div>
      <section class="ag-tools" data-b="1">
        <p class="kicker">Tools it can call</p>
        ${TOOLS.map(([g, list]) => `<p class="ag-row"><span class="label">${g}</span>${list.map(t => `<code${t === 'show_chart' ? ' class="hot"' : ''}>${t}</code>`).join('')}</p>`).join('')}
      </section>
      <section class="ag-chart" data-b="2">
        <p class="ag-call"><code>show_chart(<b>${C.call.indicator_ids.join('</b>, <b>')}</b>, −${C.call.minutes_before} min, +${C.call.minutes_after} min)</code></p>
        <svg width="${PW}" height="270" viewBox="0 -40 ${PW} 270">
          ${C.panels.map(panel).join('')}
          <text class="ag-x" x="0" y="${128 + PH + 30}" data-qa="exempt">${C.t[0]}</text>
          <text class="ag-x mid hl" x="${px(C.peak_i)}" y="${128 + PH + 30}" data-qa="exempt">${C.t[C.peak_i]}</text>
          <text class="ag-x end" x="${PW}" y="${128 + PH + 30}" data-qa="exempt">${C.t[n - 1]}</text>
        </svg>
        <p class="label ag-cap">It names indicators and a window. Code draws; each figure stays clickable.</p>
      </section>
      <p class="src">Evidence Desk code: runtime/tools.py, followup.py, guard/verify.py · chart data: Elia Open Data ods134, ods127, 7 December 2026</p>`,
  });
})();
