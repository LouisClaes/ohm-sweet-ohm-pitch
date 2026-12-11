/* Slide 2 · After. The same phone in the same place. 0 the flood of slide 1 rewinds out and the phone is calm, 1 the
   Evidence Desk alert lands first (the one orange highlight), 2 the customer mails arrive under it in time order and each
   gets a quiet "Answer ready".
   Uses window.EDPhone from 01-before.js. Figures come only from DECK_DATA.hero; null renders as "…". */
(function () {
  'use strict';
  const H = (window.DECK_DATA || {}).hero || {}, E = window.EDPhone, esc = Deck.esc;
  const val = v => v === null || v === undefined || v === '' ? '…'
    : typeof v === 'number' ? (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-GB', { maximumFractionDigits: 2 }) : esc(v);
  /* a price is written with two decimals, as the app writes it (14,400.00 €/MWh) */
  const eur = v => typeof v === 'number' ? (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : val(v);
  const ratio = H.price > 0 && H.median > 0 ? Math.round(H.price / H.median) : null;   // spike / median of the whole day
  const at = esc(H.time || '…');
  const what = typeof H.price === 'number' && H.price < 0 ? `Extreme negative price at ${at}` : `Price spike at ${at}`;
  const READY = '<span class="nw">now</span><span class="rd"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 10.500l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>Answer ready</span>';
  const MAILS = [E.FLOOD[0], E.FLOOD[1], E.FLOOD[2]];

  const alert = `
    <div class="af-alert"><span class="ph-app ed"><img src="assets/brand/elia-tile.png" alt="Elia"></span>
      <div class="ph-body">
        <div class="ph-row"><span class="t">Evidence Desk</span><span class="w"><span class="nw">now</span><span class="fs">first</span></span></div>
        <div class="ln big" style="--i:0">${what}</div>
        <div class="ln" style="--i:1">Imbalance price: <b>${eur(H.price)} ${esc(H.priceUnit || '€/MWh')}</b></div>
        <div class="ln" style="--i:2">${ratio ? `Why it stands out: about <b>${ratio} times</b> the median price of that day` : 'Why it stands out: …'}</div>
      </div>
    </div>`;

  Deck.register({
    id: 'after', order: 2, title: 'After', steps: 3, time: [34, 60],
    notes: {
      title: 'After',
      script: 'Now rewind. Same day, same phone.\n\n' +
        'This time, one message comes first. Evidence Desk tells the team what happened, when, and why it stands out.\n\n' +
        'Then the customers write. Same questions, but now an answer is ready, with the evidence behind it.',
      notes: [
        'The phone alert is an illustration of the intended delivery. The app does not send push notifications today; the same alert is real in the app\'s "Live alerts" list, as the next slide shows.',
        `Date, time, price and median come from DECK_DATA.hero (${H.source || 'source to be added'}). "About ${ratio || '…'} times" is the spike divided by the median of the whole day (${eur(H.price)} / ${eur(H.median)}), so it is known once the day is complete; a live alert would compare with the days before. It is not a statement about the cause.`,
        H.status || 'Status at Elia: to be added.',
        'The companies are real parties from our knowledge graph, the messages are invented. "Answer ready" means a prepared explanation that a person on the team reviews and sends.',
        'The app icon is the Elia logo, because the tool is meant for Elia\'s own market team. It is our design, not an Elia product.',
      ],
    },
    html: `
      <h2 class="af-say" data-b="0"><span class="af-l1">Same day.</span><span class="af-l2">One message first.</span></h2>
      ${E.phone(`<div class="af-flood" aria-hidden="true">${E.FLOOD.map(m => E.card(m)).join('')}</div>${alert}
        ${MAILS.map((m, i) => E.card(m, `data-mail style="--i:${i}"`, READY)).join('')}`,
        `<b class="ph-badge num" aria-hidden="true">${E.FLOOD.length}</b>`)}
      <p class="illus af-illus">Invented example messages</p>`,

    mount(el) {
      el._flood = [...el.querySelectorAll('.af-flood .ph-card')];
      el._flood.forEach((c, j) => { c.style.zIndex = j + 1; });
      el._badge = el.querySelector('.ph-badge');
      E.flood(el._flood, 0);
    },
    enter(el, dir) { el._fresh = dir > 0; },
    step(el, k, dir) {
      const cards = el._flood, badge = el._badge, N = cards.length;
      const show = n => { E.flood(cards, n); badge.textContent = Math.max(1, n); badge.classList.toggle('up', n > 0); };
      const dur = ms => cards.forEach(c => { c.style.transitionDuration = ms; });
      const rewind = k === 0 && el._fresh && dir > 0 && !Deck.reduced;
      el._fresh = false;
      if (!rewind) { dur(''); show(0); return; }
      // start from the exact last picture of slide 1, then run the flood backwards
      el.classList.add('af-cut');
      dur('0ms'); show(N); void el.offsetWidth;
      el.classList.remove('af-cut');
      const T = 950;
      for (let j = 1; j <= N; j++) {
        Deck.later(() => { dur(j === N ? '420ms, 260ms' : '200ms, 60ms'); show(N - j); }, 420 + T * Math.pow(j / N, 0.8));
      }
    },
  });
})();
