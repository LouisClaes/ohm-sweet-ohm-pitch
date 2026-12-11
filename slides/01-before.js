/* Slide 1 · Before. One phone stays on stage: 0 the first mail lands between the two halves of the question, 1 the flood
   (24 mails and missed calls, faster and faster, the older ones pushed down into a compressed stack), 2 the phone steps
   aside and the open sources somebody has to dig through appear, with no answer.
   The phone (markup, flood list, stack geometry) is shared with slide 2 through window.EDPhone, so 02-after.js needs this
   file. Its CSS is in 01-before.css under :is(#before, #after). */
(function () {
  'use strict';
  const HERO = (window.DECK_DATA || {}).hero || {};
  const PHONE = '<svg class="ic" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6.6 3.2 9.4 3c.5 0 .9.3 1 .8l.9 3.6c.1.4 0 .8-.3 1.1L9.2 10c1 2 2.700 3.700 4.800 4.800l1.500-1.800c.3-.3.7-.4 1.100-.3l3.600.9c.5.1.8.5.8 1l-.2 2.800c-.1 2-1.700 3.500-3.700 3.300C9.800 20.100 3.900 14.200 3.300 6.900 3.100 4.900 4.600 3.300 6.600 3.200Z" fill="currentColor"/></svg>';
  const CALL = 'Missed call';
  /* Real parties from the Evidence Desk knowledge graph (data/reference/parties.csv: Elia's public lists of balance
     responsible parties, balancing providers and distribution grids). The MESSAGES are invented. h = drawn logo height. */
  const CO = {
    engie: { name: 'ENGIE', src: 'assets/logos/engie.svg', h: 35 },
    luminus: { name: 'Luminus', src: 'assets/logos/luminus.svg', h: 34 },
    total: { name: 'TotalEnergies', src: 'assets/logos/totalenergies.svg', h: 24 },
    eneco: { name: 'Eneco', src: 'assets/logos/eneco.svg', h: 36 },
    basf: { name: 'BASF', src: 'assets/logos/basf.png', h: 30 },
    rwe: { name: 'RWE', src: 'assets/logos/rwe.svg', h: 25 },
    arcelor: { name: 'ArcelorMittal', src: 'assets/logos/arcelormittal.svg', h: 38 },
    fluvius: { name: 'Fluvius', src: 'assets/logos/fluvius.svg', h: 36 },
    colruyt: { name: 'Colruyt Group', src: 'assets/logos/colruyt.svg', h: 24 },
    vattenfall: { name: 'Vattenfall', src: 'assets/logos/vattenfall.svg', h: 23 },
    axpo: { name: 'Axpo', src: 'assets/logos/axpo.svg', h: 40 },
  };
  /* oldest first, the most relevant partners first and last (those are the ones the audience can read). Each question
     fits the party's role: balancing providers ask about activations, large users about consumption, the grid operator
     about the grid. The badge counts exactly these messages. */
  const FLOOD = [
    ['engie', 'What is going on with the price?'],
    ['luminus', `Was aFRR activated at ${Deck.esc(HERO.time || '…')}?`],
    ['total', 'Was mFRR activated as well?'],
    ['eneco', 'Is this price correct?'],
    ['basf', 'Should we use less power now?'],
    ['rwe', 'Was there an outage?'],
    ['engie', CALL],
    ['arcelor', 'How long will this last?'],
    ['fluvius', 'Is something wrong on the grid?'],
    ['colruyt', 'What will this cost us?'],
    ['luminus', CALL],
    ['vattenfall', 'Is the shortage over?'],
    ['axpo', 'Is the published data right?'],
    ['total', 'Who can we talk to?'],
    ['arcelor', CALL],
    ['rwe', CALL],
    ['eneco', 'Our customers are calling us.'],
    ['fluvius', 'Any news from your side?'],
    ['colruyt', CALL],
    ['basf', 'Can we run at full load again?'],
    ['total', CALL],
    ['eneco', 'How much was the system short?'],
    ['luminus', 'What should we tell customers?'],
    ['engie', 'Can someone call us back?'],
  ];
  const FULL = 5, CARD_H = 98, PITCH = 108;                 // five readable cards, then a compressed stack

  /* the clock shows a moment just after the quarter-hour of the spike (its end plus five minutes): derived from
     hero.time with a fixed offset, an illustration and not a claim about delivery */
  const LOCK_AFTER_MIN = 20;
  const lockTime = (() => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(HERO.time || '');
    if (!m) return '…';
    const t = (+m[1] * 60 + +m[2] + LOCK_AFTER_MIN) % 1440;
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  })();
  const lockDate = Deck.esc(String(HERO.dateLong || '…').replace(/\s+\d{4}$/, ''));

  const card = ([who, text], extra = '', right = 'now') => `
    <div class="ph-card${text === CALL ? ' is-call' : ''}" ${extra}><div class="ph-in">
      <div class="ph-row"><img class="ph-logo" src="${CO[who].src}" alt="${CO[who].name}" style="height:${CO[who].h}px"><span class="w">${right}</span></div>
      <div class="m">${text === CALL ? PHONE : ''}${text}</div>
    </div></div>`;

  /* where the card with i newer cards above it sits (i < 0: not arrived yet) */
  function place(node, i) {
    let y, s = 1, o = 1;
    if (i < 0) { y = -44; s = 0.96; o = 0; }
    else if (i < FULL) y = i * PITCH;
    else {
      const d = Math.min(i - FULL, 3), bottom = (FULL - 1) * PITCH + CARD_H + [26, 47, 63, 63][d];
      s = [0.94, 0.88, 0.82, 0.78][d]; y = bottom - CARD_H; o = d < 3 ? 1 : 0;   // scaled from its bottom edge
    }
    node.style.transform = `translate3d(0, ${y}px, 0) scale(${s})`;
    node.style.opacity = o;
    node.classList.toggle('deep', i >= FULL);
    node.style.setProperty('--shade', i < FULL ? 0 : [0.16, 0.34, 0.5, 0.5][Math.min(i - FULL, 3)]);
  }
  const flood = (nodes, shown) => nodes.forEach((n, j) => place(n, shown - 1 - j));

  const phone = (stack, badge) => `
    <div class="ph-rig"><div class="ph-buzz"><div class="ph" data-qa="exempt">
      <span class="ph-btn a"></span><span class="ph-btn u"></span><span class="ph-btn d"></span><span class="ph-btn p"></span>
      <div class="ph-frame"><div class="ph-bezel"><div class="ph-screen">
        <div class="ph-island"></div>
        <div class="ph-status"><span class="sig" aria-hidden="true"><i style="height:6px"></i><i style="height:9px"></i><i style="height:12px"></i><i style="height:15px"></i></span><span>5G</span><span class="bat" aria-hidden="true"><span></span></span></div>
        <div class="ph-date">${lockDate}</div>
        <div class="ph-time">${lockTime}</div>
        <div class="ph-stack">${stack}</div>
        <div class="ph-glare" aria-hidden="true"></div>
      </div></div></div>
      ${badge}
    </div></div></div>`;

  window.EDPhone = { FLOOD, FULL, CARD_H, PITCH, card, flood, phone };

  /* ---- the scramble: seven open sources as small unlabelled data sketches (shapes, not data) ---- */
  const P = (d, c = '') => `<path class="${c}" d="${d}"/>`;
  const bar = (x, y, w, h, c = '') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const SRC = [
    ['Imbalance prices', 96, 318, 330, P('M0 78H24V70H48V82H72V66H96V74H120V60H144V72H168V12H192V40H216V68H240V76H264V64H288V72H330')],
    ['Cross-border flows', 510, 346, 250, P('M0 18H150M138 6l13 12-13 12M250 48H70M82 36 69 48l13 12M0 78H206M194 66l13 12-13 12')],
    ['Outages', 890, 306, 230, bar(0, 6, 120, 16, 'f') + bar(64, 34, 166, 16) + bar(26, 62, 78, 16, 'f') + bar(150, 62, 60, 16)],
    ['Activations', 216, 538, 270, [22, 34, 12, -18, -30, -10, 26, 40, 16, -24, -36, 8].map((v, i) => bar(i * 23, v > 0 ? 45 - v : 45, 13, Math.abs(v), v > 0 ? 'f' : '')).join('') + P('M-6 45H280', 'h')],
    ['Neighbouring countries', 690, 560, 300, [0, 80, 160, 240].map((x, i) => P(`M${x} ${[60, 44, 66, 38][i]}l14 ${[-18, 14, -30, 10][i]} 14 ${[10, -26, 8, 22][i]} 14 ${[-30, 12, 14, -34][i]} 14 ${[16, -8, -22, 12][i]}`) + P(`M${x} 84h58`, 'h')).join('')],
    ['Day-ahead prices', 420, 756, 300, P('M0 40H25V48H50V56H75V50H100V34H125V22H150V36H175V58H200V66H225V44H250V16H275V30H300')],
    ['News', 872, 776, 250, bar(0, 4, 210, 16, 'f') + P('M0 42H250M0 60H226M0 78H164', 'h2')],
  ];
  const field = SRC.map(([name, x, y, w, art], i) => `
    <li class="bf-src" style="left:${x}px;top:${y}px;--i:${i}"><div class="bf-drift"><svg viewBox="0 0 ${w} 90" width="${w}" height="90" aria-hidden="true">${art}</svg><span>${name}</span></div></li>`).join('');

  const N = FLOOD.length;
  /* gap before each arrival after the first: from a breath to a burst, about 2.3 s in all */
  const GAPS = Array.from({ length: N - 1 }, (_, j) => Math.max(58, 400 * Math.pow(0.78, j)));

  Deck.register({
    id: 'before', order: 1, title: 'Before', steps: 3, time: [6, 34],
    notes: {
      title: 'Before',
      script: 'An ordinary day for the market team. Then the price jumps, and one customer asks: what is going on?\n\n' +
        'Moments later, everybody asks. Suppliers, traders, factories, grid operators. Always the same question.\n\n' +
        'So the team digs. Prices, activations, borders, outages, news. The data is open, but it is everywhere. ' +
        'Everyone asks. Nobody knows yet.',
      notes: [
        'The companies are real parties from our knowledge graph, which is built from Elia\'s public lists. The messages are invented examples: none of these companies sent them.',
        'ENGIE (Electrabel), Luminus, TotalEnergies, Eneco and RWE are both balance responsible parties and balancing providers. BASF Antwerpen, ArcelorMittal Energy, Colruyt Group, Vattenfall and Axpo are balance responsible parties (Elia ods196). Fluvius is a distribution system operator.',
        'The badge counts the example messages in this animation. It is not a measured number of requests.',
        `The date on the phone is the day of the price spike (${HERO.dateLong || '…'}). The clock is set ${LOCK_AFTER_MIN} minutes after the start of that quarter-hour (${HERO.time || '…'}), just after it ends: an illustration, not a measured moment.`,
        'The small drawings next to the sources are sketches, not data.',
      ],
    },
    html: `
      <h1 class="bf-hook" data-b="0" data-b-out="2"><span class="l">What is</span> <span class="r">going on?</span></h1>
      <h2 class="title bf-title" data-b="2">Everyone asks.<br>Nobody knows yet.</h2>
      <ul class="bf-field">${field}</ul>
      ${phone(FLOOD.map(m => card(m)).join(''), '<b class="ph-badge num" aria-hidden="true">1</b>')}
      <p class="illus bf-illus">Invented example messages</p>`,

    mount(el) {
      el._cards = [...el.querySelectorAll('.ph-card')];
      el._badge = el.querySelector('.ph-badge');
      el._cards.forEach((c, j) => { c.style.zIndex = j + 1; place(c, -1); });
    },
    step(el, k, dir) {
      const cards = el._cards, badge = el._badge, buzz = el.querySelector('.ph-buzz');
      const show = n => { flood(cards, n); badge.textContent = n; badge.classList.toggle('up', n > 0); };
      const live = dir > 0 && !Deck.reduced;
      cards.forEach(c => { c.style.transitionDuration = ''; });
      buzz.getAnimations().forEach(a => a.cancel());
      if (k === 0) {
        if (!live && dir !== 0) { show(1); return; }
        cards.forEach(c => { c.style.transitionDuration = '0ms'; });
        show(0); void el.offsetWidth;
        cards.forEach(c => { c.style.transitionDuration = ''; });
        Deck.later(() => show(1), 1100);
        return;
      }
      if (k === 2 || !live) { show(N); return; }
      show(1);
      let t = 120;
      GAPS.forEach((g, j) => {
        Deck.later(() => {
          const ms = Math.max(170, Math.min(520, g * 1.9)) + 'ms';
          cards.forEach(c => { c.style.transitionDuration = ms + ', ' + (g < 120 ? '60ms' : '220ms'); });
          show(j + 2);
        }, t);
        t += g;
      });
      // the phone buzzes harder as the flood speeds up, then rests
      const K = 34, keys = Array.from({ length: K + 1 }, (_, i) => {
        const a = i === K ? 0 : 2.6 * Math.pow(i / K, 1.4), sgn = i % 2 ? 1 : -1;
        return { transform: `translate3d(${(sgn * a).toFixed(2)}px, 0, 0) rotate(${(sgn * a * 0.07).toFixed(3)}deg)` };
      });
      buzz.animate(keys, { duration: t + 60, easing: 'linear' });
      Deck.later(() => { cards.forEach(c => { c.style.transitionDuration = '700ms'; }); show(N); }, t + 40);
    },
    leave(el) { el.querySelector('.ph-buzz').getAnimations().forEach(a => a.cancel()); },
  });
})();
