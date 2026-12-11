/* Technical backup: how an episode is detected. One chart, one vertical scale, two panels that share it:
   left the 90 days before 7 December (one bar per day: the lowest to the highest spread of that day), right 7 December
   itself (one bar per quarter-hour). The threshold is recomputed every day from the 90 days before it (the two teal
   step lines roll along) and runs straight on into the day. Bars beyond it are flagged (orange); flagged quarter-hours
   in a row become one episode.
   Every number comes from TECH_DATA.detect, written by build_tech_data.py with the app's own detector (solver/detect.py:
   spread = imbalance price - day-ahead price, the 0.995 and 0.005 quantiles of the 90 days before, or 500 EUR/MWh). */
(function () {
  'use strict';
  const T = (window.TECH_DATA || {}).detect;
  if (!T) { console.error('[deck] tech_data.js is missing: run build_tech_data.py'); return; }
  const fmt = (n, d = 0) => Number(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sgn = n => (n < 0 ? '−' : '+') + fmt(Math.abs(n));
  // one compressed scale for both panels: linear near zero, logarithmic beyond about 50 EUR/MWh
  const f = s => Math.sign(s) * Math.log10(1 + Math.abs(s) / 50);
  const Y0 = 70, H = 410, FMAX = f(20000), FMIN = f(-2000);
  const Y = s => +(Y0 + (FMAX - f(s)) / (FMAX - FMIN) * H).toFixed(1);
  const SX = 110, DW = 9, GAP = 96, days = T.strip.slice(0, -1), today = T.strip[T.strip.length - 1];
  const SE = SX + days.length * DW;                           // right edge of the 90-day strip
  const QX = SE + GAP, QW = (1728 - QX) / 96;                 // the day panel
  const qx = i => +(QX + i * QW).toFixed(1);
  const step = key => 'M' + T.strip.map((d, j) => `${SX + j * DW} ${Y(d[key])}H${SX + (j + 1) * DW}`).join('L').replace(/L(?=[^L]*$)/, 'L') + `H1728`;
  const months = days.map((d, j) => ({ j, d: d.day })).filter(o => o.j === 0 || o.d.endsWith('-01'));
  const MON = { '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec' };
  const main = T.main, qi = t => T.qh.findIndex(q => q.t === t);
  const e0 = qi(main.from), e1 = qi(main.to), ep = qi(main.peak);
  const TICKS = [-1000, 0, 1000, 10000];

  Deck.register({
    id: 'detect', order: 91, hidden: true, title: 'Detection', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: detection and the rolling window',
      script: `We watch one quantity: the imbalance price minus the day-ahead price, the spread. For every day, the threshold comes from the ${T.window_days} days before it, so it follows the market. On 7 December that window held ${fmt(T.n)} quarter-hours, and ninety-nine and a half percent of them lay below plus ${fmt(T.hi)} euro per megawatt-hour. A quarter-hour beyond that level, or ${fmt(T.bound)} euro or more away from the day-ahead price, is flagged. Flagged quarter-hours in a row become one episode: on 7 December, ${main.n} of them, from ${main.from} to ${main.to}.`,
      notes: [
        `Numbers for 7 December: window ${T.window_from} to ${T.window_to}, ${fmt(T.n)} spreads, upper level ${sgn(T.hi)}, lower level ${sgn(T.lo)} EUR/MWh; peak at ${main.peak} with a spread of ${sgn(main.peak_s)} (price ${fmt(T.qh[ep].price, 2)}, day-ahead ${fmt(T.qh[ep].da, 2)}).`,
        'The window only holds days before the day itself, so nothing from the day (or later) enters its own threshold. A day with less than 90 days of history is not judged.',
        'An episode is a run of flagged quarter-hours in one direction with at most one unflagged quarter-hour between two of them. There is no minimum length. The desk investigates the strongest episode of a day.',
        `The day also had ${T.episodes.length - 1} smaller episodes (${T.episodes.filter(e => !e.main).map(e => e.from).join(', ')}).`,
        'Vertical scale: compressed (logarithmic beyond about 50 EUR/MWh), otherwise the 90 normal days would be a flat line next to the peak.',
        'Check on history (docs/backtest.md, a separate back-test with the quantile rule only): 274 days judged, 151 episodes, all 33 days with a spread of 500 EUR/MWh or more were found. Precision and the explanations were not measured there. Do not say "100 % detection" without that scope.',
        'The "Live alerts" list on the start page uses a simpler rule (a day whose most extreme price lies 250 EUR/MWh or more from that day\'s median). The detector on this slide is what the investigation uses.',
        'This is not a z-score. A robust z (median and MAD of the 14 days before) exists too, as one of the 27 indicators, not as the alarm.',
      ],
    },
    html: `
      <h2 class="title" data-b="0">Unusual means beyond 99.5 %<br>of the 90 days before.</h2>
      <p class="dt-formula label" data-b="0"><b>spread</b> = imbalance price − day-ahead price</p>
      <svg class="dt-svg" width="1728" height="560" viewBox="0 0 1728 560">
        <g data-b="0">
          ${TICKS.map(t => `<path class="dt-grid${t === 0 ? ' zero' : ''}" d="M${SX - 8} ${Y(t)}H1728"/><text class="dt-tick" x="${SX - 18}" y="${Y(t) + 7}" data-qa="exempt">${t === 0 ? '0' : sgn(t)}</text>`).join('')}
          <text class="dt-unit" x="0" y="${Y0 - 30}" data-qa="exempt">€/MWh</text>
          <g class="dt-days">${days.map((d, j) => `<path d="M${SX + j * DW + 4.5} ${Y(d.max)}V${Y(d.min)}"/>`).join('')}</g>
          ${months.map(o => `<path class="dt-grid" d="M${SX + o.j * DW} ${Y0 + H}v10"/><text class="dt-x" x="${SX + o.j * DW}" y="${Y0 + H + 36}" data-qa="exempt">${o.j === 0 ? Number(o.d.slice(8)) + ' ' : ''}${MON[o.d.slice(5, 7)]}</text>`).join('')}
          <text class="dt-cap" x="${SX}" y="${Y0 + H + 70}">One bar per day: its lowest to its highest spread</text>
          ${[0, 6, 12, 18, 24].map(h => `<text class="dt-x${h === 24 ? ' end' : h ? ' mid' : ''}" x="${qx(h * 4)}" y="${Y0 + H + 36}" data-qa="exempt">${String(h).padStart(2, '0')}:00</text>`).join('')}
          <text class="dt-cap" x="${QX}" y="${Y0 + H + 70}">Monday 7 December, one bar per quarter-hour</text>
        </g>
        <g class="dt-roll" data-b="1">
          <path class="dt-bracket" d="M${SX} ${Y0 - 14}v-14H${SE}v14"/>
          <text class="dt-wlab" x="${(SX + SE) / 2}" y="${Y0 - 42}">The 90 days before: ${fmt(T.n)} quarter-hours</text>
        </g>
        <path class="dt-th" d="${step('hi')}" data-b="1" data-draw data-draw-ms="1700" data-delay="500"/>
        <path class="dt-th" d="${step('lo')}" data-b="1" data-draw data-draw-ms="1700" data-delay="500"/>
        <g data-b="1" style="--delay:1500ms">
          <text class="dt-thl" x="${SE + GAP / 2}" y="${Y(T.hi) + 32}">${sgn(T.hi)}</text>
          <text class="dt-thl" x="${SE + GAP / 2}" y="${Y(T.lo) - 14}">${sgn(T.lo)}</text>
          <path class="dt-bound" d="M${QX} ${Y(T.bound)}H1728M${QX} ${Y(-T.bound)}H1728"/>
          <text class="dt-bl" x="1728" y="${Y(-T.bound) + 28}">or ${fmt(T.bound)} from the day-ahead price</text>
        </g>
        <g data-b="2">
          <rect class="dt-ep" x="${qx(e0)}" y="${Y0}" width="${(qx(e1) - qx(e0)).toFixed(1)}" height="${H}"/>
          <g class="dt-qh">${T.qh.map((q, i) => `<path class="${q.flag ? 'f' : ''}" d="M${(qx(i) + QW / 2).toFixed(1)} ${Y(0)}V${Y(q.s)}"/>`).join('')}</g>
          <text class="dt-epl" x="${qx(e0) - 14}" y="${Y(main.peak_s) + 8}">${sgn(main.peak_s)} at ${main.peak}</text>
          <text class="dt-epn" x="${(qx(e0) + qx(e1)) / 2}" y="${Y0 - 14}">One episode</text>
        </g>
      </svg>
      <p class="dt-lead lead" data-b="2">${main.n} flagged quarter-hours, at most one gap apart, become one episode.</p>
      <p class="src">${T.source} · window ${T.window_from} to ${T.window_to} · vertical scale compressed (logarithmic)</p>`,
  });
})();
