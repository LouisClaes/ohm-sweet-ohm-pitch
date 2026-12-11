/* Slide 3 · The demo: one browser window, one visit to the desk, ten clicks.
   The window holds the REAL app (js/applive.js): its own page and code, answering from the recording in app_replay.js
   (tools/app_capture/record.py). Every click below is what a visitor does: point, click, type, scroll. The page does
   the rest itself. The window never moves or zooms; the pointer stays where the last click left it.

    0 the desk's start page; the 7 December alert arrives on top of "Live alerts"
    1 a click on the alert: the app writes its question into the box
    2 Ask: the answer comes out; without a stop the page scrolls past its chart and its map of the neighbours to
      "How the desk got here", and a click opens it: the steps the desk took
    3 a click on the number in step 1 ("the difference was 14,032.47 EUR/MWh"): the app's origin panel opens
    4 the panel closes; a calm scroll down all the steps
    5 a follow-up types itself into the box
    6 Ask: the new answer and its chart, in the same thread
    7 New investigation; the role menu; "Account management"
    8 their request types itself; Ask; the team's example brief appears in the thread, compact (an illustration: the
      app did not write it; the label above the window says so)
    9 down to the end of the brief; "Save as PDF"; a file chip (illustration: the export is not built)
   The slide itself adds only: the title, the "Illustration" label and the file chip.
   window.DEMO_VISIT hands the same visit to the grid slide, which shows its last picture in a small window. */
(function () {
  'use strict';
  const WIN = { x: 224, y: 222, s: 1.15 };                 // the window on the stage: the same frame from the first click to the last
  const ASK = 'form.chat__composer button[type=submit]';
  const HOW = 'details.st__more:not(.st__sources) > summary';
  const R = () => window.APP_REPLAY || {};
  const headH = c => { const h = c.$('header.bar'); return h ? h.getBoundingClientRect().height : 63; };
  /* the part of the page a reader sees: under the app's header, above its docked question box */
  const band = c => { const d = c.$('.chat:not(.chat--home) .chat__dock'); return [headH(c) + 14, AppLive.VH - (d ? d.getBoundingClientRect().height : 12)]; };
  const answered = (c, n) => c.until(() => c.$$('#chatThread > li').length >= n && !c.$('.chat__typing'));

  /* The team's example brief as the desk's answer, compact: its kicker, headline, lead paragraph, four key figures and its chart, plus
     "Save as PDF". The pieces and their look are taken from the brief page itself (assets/brief, loaded as the window's
     second document), so nothing is retyped; they sit in a shadow root so the brief's styles and the app's do not mix. */
  function briefCard(c) {
    const src = c.w.doc.contentDocument, d = c.frame.contentDocument;
    const body = d.querySelector('#chatThread > li:last-child .chat__body');
    const host = d.createElement('div'), root = host.attachShadow({ mode: 'open' });
    const css = [...src.querySelectorAll('style')].map(x => x.textContent).join('\n')
      .replace(/@media \(prefers-color-scheme: dark\) \{[\s\S]*?\n\}/, '').replace(/:root\[data-theme="dark"\] \{[\s\S]*?\n\}/, '').replace(/:root/g, ':host');
    const sheet = d.createElement('article');
    sheet.className = 'sheet';
    ['.sheet > .kicker', '.sheet > h1', '.sheet > .lead', '.sheet > .kpis', '.sheet > figure'].forEach(q => { const n = src.querySelector(q); if (n) sheet.appendChild(d.importNode(n, true)); });
    const foot = d.createElement('div'), btn = d.createElement('button');
    foot.className = 'foot'; btn.className = 'btn'; btn.type = 'button'; btn.textContent = 'Save as PDF';
    foot.appendChild(btn); sheet.appendChild(foot);
    const st = d.createElement('style');
    st.textContent = css + '\n:host{display:block;color:var(--ink);font:400 15px/1.55 var(--font)} .sheet{padding:24px 28px 18px} .lead{font-size:15px;margin-bottom:16px;max-width:none} .kpis{margin-bottom:20px} .foot{display:flex;justify-content:flex-end;margin-top:14px}';
    root.append(st, sheet);
    if (body) body.replaceChildren(host);
    return (c.frame._brief = { host, btn, foot });
  }

  /* the visit, click by click. ui.flag(name, on) and ui.chip(box) are the slide's own two overlays (none in the grid slide) */
  function visit(ui) {
    ui = ui || {};
    const flag = ui.flag || (() => {}), chip = ui.chip || (() => {}), Q = R().q || {};
    return [
      /* 0 the alert arrives: its place in the list opens, the count goes up */
      async c => {
        flag('dm-brief', false); flag('dm-saved', false);
        const li = c.$('ul.live > li');
        if (!li || c.fast) return;
        const counts = c.$$('#liveRail .rail__h [data-count], header.bar [data-count]').filter(n => /\d/.test(n.textContent));
        const now = counts.map(n => n.textContent), less = t => t.replace(/\d+/, d => Math.max(0, d - 1));
        const h = li.getBoundingClientRect().height, gap = parseFloat(c.win.getComputedStyle(li.parentNode).rowGap) || 18;
        li.style.cssText = `box-sizing:border-box;height:0;padding-top:0;padding-bottom:0;margin-bottom:${-gap}px;opacity:0;overflow:hidden;transform:translateY(-8px)`;
        counts.forEach((n, i) => { n.textContent = less(now[i]); });
        void li.offsetHeight;
        await c.sleep(1100);
        const d = c.ms(560), e = 'cubic-bezier(.2,.8,.2,1)';
        li.style.transition = `height ${d}ms ${e}, margin-bottom ${d}ms ${e}, padding ${d}ms ${e}, transform ${d}ms ${e}, opacity ${c.ms(360)}ms ease ${c.ms(180)}ms`;
        li.style.height = h + 'px'; li.style.marginBottom = '0px'; li.style.paddingTop = li.style.paddingBottom = ''; li.style.opacity = '1'; li.style.transform = 'none';
        counts.forEach((n, i) => { n.textContent = now[i]; });
        li.classList.add('al-flash');
        await c.sleep(d + 80);
        li.removeAttribute('style');
      },
      /* 1 a click on the alert: the app writes the alert's question into the box */
      async c => {
        await c.click('ul.live > li:first-child [data-ask-about]', undefined, { from: [1180, 560] });
        await c.sleep(500);
        await c.point(ASK);
      },
      /* 2 Ask: the answer comes out; straight on past the chart and the map; a click opens "How the desk got here" */
      async c => {
        await c.click(ASK);
        c.arm(true);                                         // the thread now ends with the new question: its answer rises in
        await answered(c, 1);
        await c.sleep(950);
        c.arm(false);
        const b = band(c);
        await c.scroll(HOW, 3000, { top: b[0] + (b[1] - b[0]) * 0.6 });
        await c.click(HOW, undefined, { at: [0.11, 0.5] });
        await c.sleep(200);
        await c.scroll(HOW, 900, { top: b[0] + 4 });
      },
      /* 3 every number can be checked: a click on the difference in step 1 ("the difference was 14,032.47 EUR/MWh") opens
         the app's origin panel for that value */
      async c => {
        const all = c.$$('.st__pipe [data-prov]');
        const v = all.find(n => /EUR\/MWh/.test(n.textContent)) || all[0];
        if (!v) return;
        const r = v.getClientRects()[0];                    // the token may wrap: point at its first line
        await c.click([r.left + r.width * 0.5, r.top + r.height / 2], undefined, { el: v });
        await c.until(() => c.$('.op:not([hidden]) #opBody .op__part'));
        await c.sleep(700);
      },
      /* 4 the panel closes; down through all the steps, to the last one */
      async c => {
        const x = c.$('.op:not([hidden]) .op__sheet [data-op-close]') || c.$('.op:not([hidden]) [data-op-close]');
        if (x) { await c.click(x); await c.sleep(350); }
        const last = c.$('.st__pipe > li:last-child'), b = band(c);
        if (last) await c.scroll(last, 3000, { top: b[1] - last.getBoundingClientRect().height - 26 });
      },
      /* 5 the follow-up types itself into the box, which is always at hand */
      async c => {
        await c.click('#qChat', undefined, { at: [0.3, 0.5] });
        await c.type('#qChat', Q.follow || '');
        await c.sleep(250);
        await c.point(ASK);
      },
      /* 6 Ask: the new question lands under the first answer, then its answer with the chart */
      async c => {
        await c.click(ASK);
        await c.until(() => c.$$('#chatThread > li').length >= 2);
        c.arm(true);
        await c.scroll('#chatThread > li:last-child .chat__me', 700, { top: headH(c) + 22 });
        await answered(c, 2);
        await c.sleep(800);                                  // the answer has risen in before the page moves on
        const chart = c.$('#chatThread > li:last-child .fc'), b = band(c);
        if (chart) await c.scroll(chart, undefined, { band: b });
        else await c.scroll('#chatThread > li:last-child .chat__me', undefined, { top: b[0] + 8 });
        c.arm(false);
      },
      /* 7 a new investigation, then the role menu: Account management */
      async c => {
        await c.click('.inv__new');
        await c.scroll(0, 0);                                // the start page opens at its top
        await c.sleep(550);
        await c.click('#roleBtn');
        await c.sleep(380);
        await c.click('.rmenu [data-role-pick="Lead"]');
        await c.sleep(500);
      },
      /* 8 their request, typed; Ask; the example brief appears as the answer, in the thread */
      async c => {
        await c.click('#qChat', undefined, { at: [0.25, 0.45] });
        await c.type('#qChat', Q.lead || '', 2100);
        await c.sleep(220);
        await c.click(ASK);
        await c.until(() => c.$('#chatThread > li:last-child .chat__typing'));
        await c.scroll(0, 0);
        await c.sleep(1000);                                 // "Looking it up in the engine…"
        await c.until(() => { const d = c.w.doc && c.w.doc.contentDocument, g = d && d.querySelector('#chart'); return d && d.querySelector('.sheet') && (!g || g.childNodes.length); });
        const card = briefCard(c);
        if (!c.fast) card.host.style.animation = 'al-rise .55s cubic-bezier(.16, 1, .3, 1) both';
        flag('dm-brief', true);
        await c.sleep(650);
        card.host.style.animation = '';
      },
      /* 9 down to the end of the brief, then "Save as PDF" and the file */
      async c => {
        const card = c.frame._brief;
        if (!card) return;
        const b = band(c);
        await c.scroll(card.foot, 1100, { top: b[1] - card.foot.getBoundingClientRect().height - 16 });
        await c.click(card.btn, undefined, { fake: true });
        chip(c.box(card.btn));
        flag('dm-saved', true);
        await c.sleep(500);
      },
    ];
  }
  window.DEMO_VISIT = { WIN, visit, doc: () => R().brief || '', hold: /\/api\/ask\?q=Meeting ENGIE/i };

  Deck.register({
    id: 'demo', order: 3, title: 'The desk', tag: 'The desk', brand: false, steps: 10, time: [60, 146],
    notes: {
      title: 'The demo: one visit to the desk',
      script: 'This is our prototype, on real public data. The same alert arrives on the desk: Monday the seventh of December, five o\'clock, fourteen thousand four hundred euro per megawatt-hour.\n\n' +
        'One click on the alert writes the question.\n\n' +
        'One more, and the answer comes out: what happened, how big it was, a chart, the neighbours on a map. And one click shows how the desk got there, step by step.\n\n' +
        'Every number can be checked. Click one, and the desk shows where it comes from.\n\n' +
        'The same holds for every step it took, down to what it does not know.\n\n' +
        'Now a follow-up, in plain words: a chart of the reserves around the peak.\n\n' +
        'The desk answers below, in the same thread, from the same data.\n\n' +
        'Someone from account management takes over. One click, and the desk switches to their profile.\n\n' +
        'They ask for a one-page brief for tomorrow\'s ENGIE meeting. This is what we want it to give back.\n\n' +
        'And as a file. The brief and its PDF export come next.',
      notes: [
        'The window runs the real app: the page and code of the prototype, inside the slide. It works offline because the answers the app gave on this laptop were recorded (11 December) and are handed back to the page. Added by the slide: the pointer, the typing, the scrolling, and a soft rise when an answer appears.',
        'The desk is shown as it stood on the evening of Monday 7 December 2026: the app\'s own start data, built for that moment, so the alert list holds 7 December and 4 December, none after. The alert arriving is our motion; the app loads its alerts when the page opens.',
        '14,400.00 €/MWh at 17:00 on 7 December 2026 is the imbalance price from Elia Open Data (ods134). The headline 14,032.47 is that price minus the day-ahead price.',
        'The answer shows its headline block, a chart, the map of the neighbours and the hypothesis; the steps are folded under "How the desk got here", with the knowledge graph under its own button. The answers are worded by the language model ("AI-worded"); every number, date and source is filled in by the app. The panel that opens on click 4 is the app\'s own "Origin of a value" for the 14,032.47 EUR/MWh difference: what the value is (imbalance price minus day-ahead price), where it is computed, and a button for the rows behind it. Be ready for its last line: for this figure the app says "No source is recorded for this value" (the rows come from Elia ods134, but the panel does not show that yet). The rule in step 3, "the price lay above every Belgian bid, so it was set outside Belgium", opens the same panel with its two facts and the Elia dataset behind them.',
        'FACT-CHECK of 7 December (11 December, from what was published and from the cached Elia, ENTSO-E and EDF files). Published: Elia, through Belga on 7 December at 22:24, said demand was higher than expected, reserves were limited, it was colder than forecast and the situation was European; it called 14,400 the second-highest imbalance price ever and the cause "under investigation". From 8 December French and German trade press reported French consumption about 7 GW above the grid operator\'s day-ahead forecast; on 9 December Belgian press wrote that the strain was "mainly" a French misjudgement of demand. Neither Elia nor the French grid operator has confirmed that. Nothing published names ENGIE or Vilvoorde.',
        'What the data of the day itself shows: France\'s imbalance price was the first to go abnormal, from 10:15; the import from France into Belgium fell from about 700 MW to about zero around 14:00; EDF published a 202 MW forced outage at Revin at 16:47. In the afternoon Germany (14,483 at 15:15) and the Netherlands peaked highest, and at 17:00 France had the lowest price of the four. So say: "set outside Belgium, the region was tight, France moved first". Do not say France caused it as our finding, and do not say "record": in our data since May 2024 it is the highest, Elia says second-highest ever.',
        'What the app says and does not say: it names no country as the cause. One sentence of its first paragraph is left out of the replay ("the largest forecast miss among the neighbours was in Germany"): the app has forecast data for the Netherlands and Germany only, not for France. Its last step ("Not known") says it had no outage or border-flow data for the day: that is what its investigation used; the files exist in its cache.',
        'Vilvoorde GT (264 MW) was out from 06:15, not only from 16:19; Belgium was already short and expensive before 16:19, and 264 MW is under a third of the 923 MW shortage. It coincided; nothing shows it was the reason.',
        'Clicks 9 and 10: the brief is the team\'s example, placed in the thread by the slide; the app did not generate it. "Save as PDF" and the file chip are an illustration: the export is not built. The label above the window says so. Its headline and paragraph were rewritten on 11 December after the fact-check (the earlier headline tied the price to the Vilvoorde outage and called it the highest on record); its four figures and its chart were checked against the cached Elia data.',
        'The follow-up chart is the app\'s own answer to "Chart the reserves activated around the 17:00 peak." Do not present it as a forecast or as a cause. The phone notification on the earlier slides is still an illustration.',
      ],
    },
    html: `
      <h2 class="title dm-title" data-b="0" data-b-out="2">The same alert, on the desk.</h2>
      <h2 class="title dm-title" data-b="2" data-b-out="5" style="--delay:220ms">The answer, with its evidence.</h2>
      <h2 class="title dm-title" data-b="5" data-b-out="7" style="--delay:220ms">A follow-up, in plain words.</h2>
      <h2 class="title dm-title" data-b="7" style="--delay:220ms">Another colleague takes over.</h2>
      <p class="illus dm-illus">Illustration: example brief and PDF export, not built yet</p>
      <div class="dm-win"></div>
      <div class="dm-file">
        <svg class="dm-pdf" viewBox="0 0 34 40" width="34" height="40" aria-hidden="true"><path d="M3 2.500h19l9 9v26H3z" fill="#fff" stroke="#0c343d" stroke-width="2" stroke-linejoin="round"/><path d="M22 2.500v9h9" fill="none" stroke="#0c343d" stroke-width="2" stroke-linejoin="round"/><rect x="0" y="20" width="26" height="11" rx="2" fill="#b42318"/></svg>
        <span>ENGIE-brief-7-December.pdf</span>
        <svg class="dm-ok" viewBox="0 0 30 30" width="30" height="30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="#1b7f5c"/><path d="M8.500 15.500l4.300 4.200 8.700-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>`,
    mount(el) {
      const file = el.querySelector('.dm-file');
      const ui = {
        flag: (name, on) => el.classList.toggle(name, !!on),
        /* the file chip sits left of the real "Save as PDF" button, on its line */
        chip: b => { if (b) { file.style.right = (1920 - (WIN.x + b.x * WIN.s) + 16) + 'px'; file.style.top = (WIN.y + (b.y + b.h / 2) * WIN.s - 33) + 'px'; } },
      };
      el._win = AppLive.mount(el.querySelector('.dm-win'), Object.assign({ steps: visit(ui), doc: R().brief || '', hold: window.DEMO_VISIT.hold }, WIN));
    },
    /* left at its first picture (a step back to the slide before): the page goes back to "before the alert", ready to play again */
    leave(el) { if (el._win.aim <= 0) setTimeout(() => { if (!el.classList.contains('is-active')) el._win.reset(); }, 750); },
    step(el, k, dir) {
      const play = dir > 0 && !Deck.reduced;
      if (!play) { el.classList.toggle('dm-brief', k >= 8); el.classList.toggle('dm-saved', k >= 9); }
      el._win.go(k, play);
    },
  });
})();
