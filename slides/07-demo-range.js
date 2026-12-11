/* Slide 4 · Many questions (the camera pulls back from the demo window). Six browser windows, each the REAL app
   (js/applive.js), answering from the same recording as slide 3 (app_replay.js): no screenshots.
   One build: the demo window of slide 3 (its last picture: the example brief, same frame, same place) shrinks into the
   bottom left of a 3 x 2 grid; around it fade in five more uses of the same desk: the Alerts page, the 7 December
   answer, the News page, the neighbours on 7 December (the answer at its map) and what is new from the regulators.
   Nothing is highlighted and nothing types: the next click goes on to the closing slide.
   Every window shows something different, and none shows an empty result. */
(function () {
  'use strict';
  // Stage grid (layout): 96 px margins, three 544 px columns, 48 px gaps, 16:9 windows (544 x 306), a 46 px label band
  // above each window, 48 px between a window and the next row's label.
  const M = 96, G = 48, LAB = 46;
  const W = (1920 - 2 * M - 2 * G) / 3, H = W * 720 / 1280, S = W / 1280;
  const X = [0, 1, 2].map(c => M + c * (W + G));
  const Y = [266, 266 + H + G + LAB];
  const V = window.DEMO_VISIT || { WIN: { x: 224, y: 222, s: 1.15 }, visit: () => [], doc: () => '', hold: null };
  const Q = (window.APP_REPLAY || {}).q || {};
  const ASK = 'form.chat__composer button[type=submit]';
  const answered = c => c.until(() => c.$$('#chatThread > li').length >= 1 && !c.$('.chat__typing'));

  /* what each small window shows: one state, built when the deck loads */
  const page = name => [async c => {                         // one of the app's other pages, opened from its own menu
    const b = c.$(`#nav [data-nav="${name}"]`);
    if (b) b.click();
    let last = -1;
    await c.until(() => { const v = c.$(`section.view[data-view="${name}"]`), n = v && !v.hidden ? v.innerHTML.length : 0, same = n > 0 && n === last; last = n; return same; }, 4000);
  }];
  const spike = [async c => {                                // the 7 December alert, asked: the answer of slide 3
    const b = c.$('ul.live > li:first-child [data-ask-about]');
    if (b) b.click();
    await c.sleep(0);
    await c.click(ASK);
    await answered(c);
  }];
  const ask = (q, then) => [async c => {                     // a question, asked; `then` moves the page to the part to show
    await c.type('#qChat', q || '', 0);
    await c.click(ASK);
    await answered(c);
    if (then) await then(c);
  }];
  const toMap = c => c.scroll('.st__map', 0, { top: 76 });   // the neighbours' answer, at its map of prices and flows
  // TILES[0] is the demo window that shrinks into its place.
  const TILES = [
    { c: 0, r: 1, lead: true, lab: '<b>Account management</b> · example brief' },
    { c: 1, r: 0, steps: spike, lab: '<b>aFRR</b> · price spike' },
    { c: 0, r: 0, steps: page('alerts'), lab: '<b>Alerts</b>' },
    { c: 2, r: 0, steps: page('nieuws'), lab: '<b>News</b>' },
    { c: 1, r: 1, steps: ask(Q.neighbours, toMap), lab: '<b>The neighbours</b> · 7 December' },
    { c: 2, r: 1, steps: ask(Q.regulators), lab: '<b>Regulators</b> · what is new' },
  ];

  const label = t => `<p class="dr-lab" style="left:${X[t.c]}px;top:${Y[t.r] - LAB}px">${t.lab}</p>`;
  const tile = t => t.lead
    ? `${label(t)}<div class="dr-leadbox"><div class="dr-win"></div></div>`
    : `<div class="dr-tile" style="transform-origin:${X[t.c] + W / 2}px ${Y[t.r] + H / 2}px">${label(t)}<div class="dr-win"></div></div>`;

  // fade an element in or out; d 0 = at once (static, jumps, backwards)
  function show(n, on, d, scale) {
    n.style.transition = d ? `opacity ${d}ms var(--fade), transform ${d}ms var(--ease)` : 'none';
    n.style.opacity = on ? 1 : 0;
    n.style.transform = on || !scale ? 'none' : `scale(${scale})`;
  }
  // the demo window: as slide 3 left it (grid false) or in its place in the grid
  function pose(box, grid, d) {
    box.style.setProperty('--d', (d || 0) + 'ms');
    box.classList.toggle('dr-grid', !!grid);
    box.style.transform = grid ? `translate(${X[0]}px,${Y[1]}px) scale(${S / V.WIN.s})` : `translate(${V.WIN.x}px,${V.WIN.y}px)`;
    if (!d) void box.offsetWidth;
  }
  // the rest picture: the grid, everything in place
  function rest(el) {
    pose(el._box, true, 0);
    el._t.forEach(t => show(t.wrap || t.labEl, true, 0));
  }

  Deck.register({
    id: 'demo-range', order: 7, title: 'Many questions', tag: 'Many questions', brand: false, steps: 1, time: [146, 164],
    notes: {
      title: 'Many questions: zoom out',
      script: 'Let\'s zoom out. The same desk serves the aFRR specialist and the account manager, with alerts and news beside them. ' +
        'Every new question is its own investigation: what the neighbours did on the seventh of December, or what is new from the regulators.',
      notes: [
        'All six windows run the real app from the same recording as the slide before; nothing is a screenshot. Added by the slide: the grid, the zoom-out and the labels above the windows. The bottom-left window is the example brief from the slide before, an illustration; its label says "example brief".',
        '"What did the neighbouring countries do on 7 December at 17:00?" (one of the app\'s own example questions) gets the 7 December answer; the window shows it at its map of prices and flows per country. "What is new from the regulators CREG and ACER?" gets three publications, titles as the source wrote them. A question about a market party (Eneco, for example) also works, but the app then adds its own line that positions and consultation responses of parties are not connected yet; that is why the grid shows the regulators.',
        'The Alerts page is shown as of the evening of 7 December, like the demo. The News page lists the items the app held when it was recorded (11 December).',
      ],
    },
    html: `
      <h2 class="title dr-title" data-b="0">One desk. Many questions.</h2>
      ${TILES.map(tile).join('')}`,
    mount(el) {
      const hosts = el.querySelectorAll('.dr-win'), labs = el.querySelectorAll('.dr-lab');
      el._box = el.querySelector('.dr-leadbox');
      el._t = TILES.map((t, i) => Object.assign({}, t, {
        win: t.lead
          ? AppLive.mount(hosts[i], { x: 0, y: 0, s: V.WIN.s, steps: V.visit(), doc: V.doc(), hold: V.hold, start: 99 })
          : AppLive.mount(hosts[i], { x: X[t.c], y: Y[t.r], s: S, steps: t.steps, start: 0, bar: false, cursor: false }),
        wrap: t.lead ? null : hosts[i].parentNode,
        labEl: labs[i],
      }));
      pose(el._box, true, 0);
    },
    step(el, k, dir) {
      const T = el._t, play = dir > 0 && !Deck.reduced;
      rest(el);
      if (!play) return;
      // the picture the previous slide ended on (the demo window on the brief), then the camera pulls back
      pose(el._box, false, 0);
      show(T[0].labEl, false, 0);
      T.slice(1).forEach(t => show(t.wrap, false, 0, 0.94));
      Deck.later(() => pose(el._box, true, 1500), 800);
      T.slice(1).forEach((t, i) => Deck.later(() => show(t.wrap, true, 700), 1250 + i * 110));
      Deck.later(() => show(T[0].labEl, true, 500), 2050);
    },
  });
})();
