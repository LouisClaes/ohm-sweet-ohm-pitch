/* Technical backup: how past cases become ground truth and how the simplest explanation wins.
   Left top: the real state of the store (TECH_DATA.rules): the episode of 7 December and one earlier episode share one
   rule; both are still "AI hypothesis", none is confirmed. Left bottom: the path that confirms a case (a public report
   states a reason, code matches it to the rule's cause). Right: Occam's razor as the app computes it, the description
   length of a rule in bits (solver/rules.py description_length, called here by build_tech_data.py for 10 cases, 1 miss).
   Honest status on the slide: the ranking needs 3 confirmed cases and the store holds 0. */
(function () {
  'use strict';
  const R = (window.TECH_DATA || {}).rules;
  if (!R) { console.error('[deck] tech_data.js is missing: run build_tech_data.py'); return; }
  const DL = R.dl_example, PX = 13;                            // px per bit
  const rule = R.literals.map(l => `${l.pred}(${l.args.join(', ')})`).join(' ∧ ');
  const STEPS = [['k-doc', 'A public report', 'states a reason'], ['k-q', 'A short quote', 'found in its text'], ['k-eq', 'Code compares it', 'with the rule\'s cause'], ['k-ok', 'Confirmed', 'or contradicted']];
  Deck.register({
    id: 'precedent', order: 94, hidden: true, title: 'Past cases', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: past cases as ground truth, and Occam\'s razor',
      script: `Every episode gets a label through a rule, and that label starts as an AI hypothesis. It becomes ground truth only when a public report states the same reason: the model extracts the stated reason with a quote, and code checks that it is the cause the rule names. A new episode is then compared with earlier episodes where the same rule holds, and the desk can say: confirmed in so many of so many similar cases. When several rules fit, the shortest description wins: every extra condition costs about ${Math.round(R.bits_per_literal)} bits, and so does every case the rule gets wrong. That is Occam's razor, written as code.`,
      notes: [
        `Real state of the prototype's store: ${R.store.episodes} episodes, ${R.store.ground_truth} confirmed by a report. The 7 December episode carries "${R.label}" through its rule (${rule}); ${R.similar_unconfirmed} similar earlier episode, not yet confirmed. The screen says: too few confirmed cases to give a rate.`,
        'So say "this is how it works and it is built", not "it has learned from past cases". The rate and the bit count have not yet run on confirmed data.',
        'Why none is confirmed yet: the news search for a day needs a search key that is not set on the demo laptop, so no report has been read for these episodes.',
        'Ranking between labels: among labels with at least 3 confirmed similar cases, the highest lower Wilson bound (95 %) of "confirmed out of similar" wins; a cautious share that does not reward one lucky case. With fewer cases: the rule with the fewest conditions.',
        `Description length in the code: conditions × log2(${R.n_literal_space}) + log2(n + 1) + log2(C(n, e)) bits, n cases, e misses. The bars use n = ${DL.n}, e = ${DL.e}: ${DL.two} bits for two conditions, ${DL.three} bits for three.`,
        '"Similar" means: the same rule holds on the earlier episode. A separate "has this happened before" search on the day page compares the shape of the day (price and imbalance) and returns at most three earlier days.',
        'Only earlier episodes count, and only reports published before the new episode ended. No person confirms labels by hand.',
      ],
    },
    html: `
      <h2 class="title" data-b="0">A label stays a hypothesis<br>until a public report confirms it.</h2>
      <svg class="pc-svg" width="1728" height="640" viewBox="0 0 1728 640">
        <g data-b="0">
          <text class="pc-k" x="0" y="20">THE STORE TODAY</text>
          <text class="pc-big" x="0" y="104"><tspan class="n">${R.store.ground_truth}</tspan> of <tspan class="n">${R.store.episodes}</tspan></text>
          <text class="pc-bigl" x="232" y="104">episodes confirmed by a public report</text>
          <path class="pc-line" d="M0 250H860"/>
          <path class="pc-arc" d="M190 230C190 150 650 150 650 222" data-draw data-draw-ms="900" data-delay="300"/>
          <text class="pc-arcl" x="420" y="178">same rule holds</text>
          <circle class="pc-hyp" cx="190" cy="250" r="17"/>
          <text class="pc-name" x="190" y="304">an earlier episode</text>
          <text class="pc-st" x="190" y="334">AI hypothesis</text>
          <circle class="pc-ev" cx="650" cy="250" r="20"/><circle class="pc-hyp over" cx="650" cy="250" r="29"/>
          <text class="pc-name" x="650" y="310">7 December, 17:00</text>
          <text class="pc-st" x="650" y="340">AI hypothesis</text>
        </g>
        <g data-b="1">
          <text class="pc-k" x="0" y="416">HOW A CASE GETS CONFIRMED</text>
          <path class="pc-chain" d="M24 468H714" data-draw data-draw-ms="900"/>
          ${STEPS.map((s, i) => `<g transform="translate(${i * 230} 0)"><circle class="pc-step ${s[0]}" cx="24" cy="468" r="${i === 3 ? 17 : 13}"/><text class="pc-sn" x="0" y="520">${s[1]}</text><text class="pc-ss" x="0" y="550">${s[2]}</text></g>`).join('')}
        </g>
        <g data-b="2">
          <path class="pc-div" d="M930 0V560"/>
          <text class="pc-k lm" x="1000" y="20">OCCAM'S RAZOR, IN BITS</text>
          <text class="pc-rn" x="1000" y="96">Rule with <tspan class="n">2</tspan> conditions</text>
          <rect class="pc-bar win" x="1000" y="116" width="${(DL.two * PX).toFixed(0)}" height="44"/>
          <text class="pc-bn" x="${1000 + DL.two * PX + 18}" y="148"><tspan class="n">${DL.two}</tspan> bits</text>
          <text class="pc-rn" x="1000" y="236">Rule with <tspan class="n">3</tspan> conditions</text>
          <rect class="pc-bar" x="1000" y="256" width="${(DL.three * PX).toFixed(0)}" height="44"/>
          <text class="pc-bn" x="${1000 + DL.three * PX + 18}" y="288"><tspan class="n">${DL.three}</tspan> bits</text>
          <text class="pc-note" x="1000" y="352">Same ${DL.n} cases, ${DL.e} miss each. The shorter rule wins.</text>
          <text class="pc-rn" x="1000" y="446">Between labels</text>
          <text class="pc-note" x="1000" y="486">the higher confirmed share of similar cases wins,</text>
          <text class="pc-note" x="1000" y="518">counted cautiously, from 3 confirmed cases on.</text>
        </g>
      </svg>
      <p class="pc-lead lead" data-b="2">Built and tested. It needs 3 confirmed cases; the store holds ${R.store.ground_truth}.</p>
      <p class="src">Evidence Desk store and code, read 11 December 2026: solver/labels.py, solver/rules.py, runtime/newsroom.py · bars computed with the app's own description-length function</p>`,
  });
})();
