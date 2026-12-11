/* Technical backup: news gathering. One row, read left to right: who is read, what the rule filter keeps, which days are
   searched for an episode, how much the language model reads, and what comes out (stated reasons with a quote, each
   checked against the data by code). Every count is a constant in the app's code (commit 65cbcf0):
   news/sources.py (37 enabled sources: 15 outlets, 9 energy bodies, 13 company press rooms), news/prefilter.py (330 terms),
   news/day_search.py (episode day + 3 days, at most 12 fragments, at most 3 claims, quote at most 14 words and found in
   the fragment), runtime/answering.py (the three data-check outcomes). Ink marks = code, hollow teal = language model. */
(function () {
  'use strict';
  const X = [0, 372, 716, 1040, 1372];                       // left edge of each station inside the 1728 px drawing
  const dots = (n, x, y, cols = 8, gap = 30) => Array.from({ length: n }, (_, i) =>
    `<circle cx="${x + 9 + (i % cols) * gap}" cy="${y + Math.floor(i / cols) * gap}" r="8"/>`).join('');
  const GROUPS = [[15, 'news outlets', 262], [9, 'energy bodies', 366], [13, 'company press rooms', 470]];
  const frag = (x, y) => `<g transform="translate(${x} ${y})"><rect width="78" height="50" rx="5"/><path d="M12 18H66M12 32H48"/></g>`;
  const VERDICT = ['The data shows it too', 'The data does not show it', 'Not in our data'];
  const arrow = (x1, x2, b, d) => `<path class="nw-arrow" d="M${x1} 386H${x2}" marker-end="url(#nw-head)" data-b="${b}" data-draw data-draw-ms="500" data-delay="${d}"/>`;

  Deck.register({
    id: 'news', order: 96, hidden: true, title: 'News gathering', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: news gathering',
      script: 'We read public sources only: news outlets, energy bodies and company press rooms, in Dutch, English and French. A rule filter keeps what is about the power system. When an episode is investigated, the desk looks at that day and the three days after it. The language model reads short fragments and may return at most three stated reasons, each with a short quote that code must find in the text. Then code compares every stated reason with the data.',
      notes: [
        'Counts are constants in the code: 37 enabled sources (15 news outlets, 9 energy bodies, 13 company press rooms; 16 Dutch, 15 English, 6 French), 330 filter terms plus names from the knowledge graph, the episode day plus 3 days, at most 12 fragments, at most 3 stated reasons, a quote of at most 14 words.',
        'Honest status: the fetcher (feeds and sitemaps, rule filter, rule linker) is a command-line job. The search for one day runs with the answer and needs a web-search key and the network. On the demo laptop that key is empty, so the demo shows no report for 7 December. Do not quote a number of articles.',
        'Elia\'s own press pages are switched off (the site blocks automated reading). No market messages (REMIT) and no German-language feeds are read.',
        'The three outcomes are decided by code: the stated reason is among the episode\'s own facts ("the data shows it too"), it is outside Belgium or outside our datasets ("not in our data"), or neither ("the data does not show it"). There is no "contradicted" outcome.',
        'Copyright: for news outlets only the headline and the feed summary are stored; for search results the article text is not stored. Public bodies and press rooms: the page text is stored.',
        'The quote is matched after lower-casing and removing accents and punctuation: the same words, not character-exact.',
      ],
    },
    html: `
      <h2 class="title" data-b="0">Reports state a reason.<br>The data checks it.</h2>
      <p class="tk-key label" data-b="0"><span><i class="k-code"></i>Code</span><span><i class="k-lm"></i>Language model</span></p>
      <svg class="nw-svg" width="1728" height="600" viewBox="0 0 1728 600" aria-hidden="false">
        <defs><marker id="nw-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>

        <g data-b="0">
          <text class="nw-num" x="${X[0]}" y="150">37</text>
          <text class="nw-lab" x="${X[0]}" y="196">public sources</text>
          ${GROUPS.map(([n, name, y]) => `<text class="nw-sub" x="${X[0]}" y="${y}" data-qa="exempt">${n} ${name}</text><g class="nw-dots">${dots(n, X[0], y + 24)}</g>`).join('')}
        </g>
        ${arrow(272, 352, 0, 350)}
        <g data-b="0">
          <text class="nw-num" x="${X[1]}" y="150">330</text>
          <text class="nw-lab" x="${X[1]}" y="196">filter terms, and graph names</text>
          <path class="nw-funnel" d="M${X[1]} 290L${X[1] + 150} 356V416L${X[1]} 482"/>
          <path class="nw-in" d="M${X[1] + 10} 322H${X[1] + 60}M${X[1] + 10} 354H${X[1] + 96}M${X[1] + 10} 386H${X[1] + 130}M${X[1] + 10} 418H${X[1] + 96}M${X[1] + 10} 450H${X[1] + 60}"/>
          <path class="nw-out" d="M${X[1] + 150} 372H${X[1] + 250}M${X[1] + 150} 400H${X[1] + 250}"/>
        </g>

        ${arrow(636, 696, 1, 0)}
        <g data-b="1">
          <text class="nw-num" x="${X[2]}" y="150">+3</text>
          <text class="nw-lab" x="${X[2]}" y="196">days after the episode</text>
          ${[0, 1, 2, 3].map(i => `<rect class="nw-day${i === 0 ? ' ev' : ''}" x="${X[2] + i * 66}" y="356" width="58" height="58" rx="6"/><text class="nw-sub mid" x="${X[2] + i * 66 + 29}" y="448" data-qa="exempt">${i === 0 ? 'day' : '+' + i}</text>`).join('')}
        </g>
        ${arrow(992, 1024, 1, 150)}
        <g data-b="1">
          <text class="nw-num lm" x="${X[3]}" y="150">12</text>
          <text class="nw-lab" x="${X[3]}" y="196">fragments the model reads</text>
          <g class="nw-frags">${[0, 1, 2, 3].map(r => [0, 1, 2].map(c => frag(X[3] + c * 90, 268 + r * 62)).join('')).join('')}</g>
        </g>
        ${arrow(1320, 1356, 1, 300)}
        <g data-b="1">
          <text class="nw-num" x="${X[4]}" y="150">3</text>
          <text class="nw-lab" x="${X[4]}" y="196">stated reasons, each quoted</text>
          ${[0, 1, 2].map(i => `<g transform="translate(${X[4]} ${262 + i * 104})"><text class="nw-q" x="0" y="30">“</text><path class="nw-quote" d="M34 8H${[250, 196, 228][i]}M34 28H${[168, 236, 140][i]}"/></g>`).join('')}
        </g>
        <g data-b="2">
          ${VERDICT.map((v, i) => `<g transform="translate(${X[4] + 34} ${262 + i * 104})"><circle class="nw-v v${i}" cx="8" cy="58" r="8"/><text class="nw-vt" x="28" y="66">${v}</text></g>`).join('')}
        </g>
      </svg>
      <p class="nw-foot label" data-b="1">A quote is kept only when code finds its words in the source.</p>
      <p class="src">Evidence Desk code, 10 December 2026: news/sources.py, prefilter.py, day_search.py, runtime/answering.py · limits are settings in the code · the day search needs a search key</p>`,
  });
})();
