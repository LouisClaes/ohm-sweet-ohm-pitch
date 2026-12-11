/* AppLive: the real Evidence Desk page, running inside one browser window on a slide.

   The app is a single HTML page that reads JSON from /api/... tools/app_capture/record.py saved that page and every
   answer it received (app_replay.js, window.APP_REPLAY). Here the same page runs in an <iframe>; its requests are
   answered from the recording, so it works offline and gives the same result every time. Nothing is a screenshot:
   the page scrolls, opens, types and re-draws itself with its own code. A slide only tells it what a visitor does.

     const win = AppLive.mount(host, { x: 224, y: 222, s: 1.15, steps: [async c => { ... }, ...], hold: /regex/ });
       more options: start: k (build the state after step k right away), bar: false (no browser bar), cursor: false
       (no pointer: a small window in a grid), doc: html (a second, static document), think: ms (how long an answer takes)
     win.go(k, play)     show the state after step k. play = true animates step k from the state after step k - 1;
                         otherwise the page is rebuilt behind the scenes (steps 0..k at once) and swapped in.
   A step is an async function of a context c (all sizes in app pixels, the page is 1280 x 720):
     c.$(sel)                         an element of the page on screen
     await c.point(target, ms, {at})  glide the pointer to an element (at = [fx, fy] inside it) or to [x, y]
     await c.click(target)            point at it, then really click it (the app's own handler runs)
     await c.type(sel, text, ms)      type into a field, key by key
     await c.scroll(target, ms, {top, band})   scroll the page: a number, or an element whose top lands `top` px from
                                      the view's top, or centred in band = [y0, y1]
     await c.sleep(ms) · await c.until(fn)     wait · wait until fn() is true (an answer has arrived)
     await c.show('doc' | 'app', ms)  switch to the second document (opt.doc: a static page) or back
   Every duration is 0 while a state is rebuilt or when the presenter clicks on before a step has finished, so the
   end state of a step is the same however it was reached. */
(function () {
  'use strict';
  const VW = 1280, VH = 720;
  const EASE = 'cubic-bezier(.45,0,.2,1)';
  const STOP = { stop: true };
  const GRID = 20;
  const CURSOR = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 2.500v17.200l4.300-4 2.700 6.300 2.900-1.200-2.700-6.200h6z" fill="#0b1016" stroke="#fff" stroke-width="1.400" stroke-linejoin="round"/></svg>';
  const FONTS = ['https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap',
    'https://fonts.googleapis.com/css2?family=Jura:wght@600&text=evidncsk%20&display=swap'];
  const wins = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
  const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const report = m => { if (window.Deck && Deck.report) Deck.report('AppLive: ' + m); };
  let fontState = '';                       // '' not tried yet · 'ok' · 'none' (offline: do not wait for them again)

  /* Runs inside the page before its own scripts. Recorded answers instead of the network, a private storage (so two
     windows never share a role or a history), and the page can neither scroll by itself nor take the keyboard:
     the slide moves the page, and the arrow keys stay with the deck. */
  function shim() {
    var P = window.parent, mem = { 'ed-test-theme': '"light"' };
    var store = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; },
      clear: function () { mem = {}; }, key: function (i) { return Object.keys(mem)[i] || null; },
    };
    try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return store; } }); } catch (e) { /* keep the browser's */ }
    window.fetch = function (url) { return P.AppLive.answer(window, String((url && url.url) || url)); };
    window.__al = { scrollTo: window.scrollTo.bind(window), fonts: 0 };
    window.scrollTo = window.scroll = function () {};
    Element.prototype.scrollIntoView = function () {};
    HTMLElement.prototype.focus = function () {};
    HTMLTextAreaElement.prototype.select = function () {};
    try { History.prototype.replaceState = History.prototype.pushState = function () {}; } catch (e) { /* none */ }
    window.confirm = function () { return true; };
    window.addEventListener('keydown', function (e) {
      e.preventDefault(); e.stopPropagation();
      P.document.dispatchEvent(new P.KeyboardEvent('keydown', { key: e.key, code: e.code, shiftKey: e.shiftKey, bubbles: true }));
    }, true);
  }
  const fontLinks = FONTS.map(h => `<link rel="stylesheet" href="${h}" media="print" onload="this.media='all';window.__al.fonts++" onerror="window.__al.fonts++">`).join('');
  /* added to the page: no scrollbar, and quiet motions of our own (an answer rises in; an opened section fades in; the
   origin panel slides in) */
  const STYLE = `<style id="al-style">
    html { scrollbar-width: none; } html::-webkit-scrollbar { display: none; }
    @keyframes al-rise { from { opacity: 0; transform: translateY(10px); } }
    @keyframes al-fade { from { opacity: 0; } }
    @keyframes al-flash { from { background: rgba(247, 154, 62, .30); } to { background: rgba(247, 154, 62, 0); } }
    details[open] > :not(summary) { animation: al-fade .45s ease both; }
    @keyframes al-slide { from { opacity: 0; transform: translateX(56px); } }
    .op:not([hidden]) .op__sheet { animation: al-slide .34s cubic-bezier(.16, 1, .3, 1) both; }
    .op:not([hidden]) .op__back { animation: al-fade .28s ease both; }
    .al-flash { animation: al-flash 1.8s ease-out both; border-radius: 0 10px 10px 0; }
    html.al-arm #chatThread > li:last-child article.st > *, html.al-arm #chatThread > li:last-child .chat__body > :not(.chat__typing):not(article) { animation: al-rise .55s cubic-bezier(.16, 1, .3, 1) both; }
    html.al-arm #chatThread > li:last-child article.st > :nth-child(2) { animation-delay: 80ms; } html.al-arm #chatThread > li:last-child article.st > :nth-child(n+3) { animation-delay: 160ms; }
  </style>`;
  const HEAD = `<script>(${shim.toString()})();<\/script>${fontLinks}${STYLE}`;
  const pageHTML = html => html.replace(/<link[^>]+fonts\.g(?:oogleapis|static)\.com[^>]*>\s*/gi, '').replace(/<head>/i, m => m + HEAD);

  /* the recorded answer for a URL the page asks */
  function answer(win, url) {
    const w = win.frameElement && win.frameElement.__al, R = window.APP_REPLAY || { api: {} };
    let u = null;
    try { u = new URL(url, 'http://app.invalid/'); } catch (e) { /* not a URL */ }
    const key = u ? u.pathname + u.search : String(url);
    let rec = R.api[key];
    if (!rec && u && u.pathname === '/api/ask') {          // the same question under another spelling of the URL
      const same = (a, b, n) => (a.searchParams.get(n) || '') === (b.searchParams.get(n) || '');
      for (const k in R.api) {
        if (k.indexOf('/api/ask') !== 0) continue;
        const v = new URL(k, 'http://app.invalid/');
        if (same(u, v, 'q') && same(u, v, 'role') && same(u, v, 'followup')) { rec = R.api[k]; break; }
      }
    }
    let plain = key; try { plain = decodeURIComponent(key); } catch (e) { /* keep it encoded */ }
    const held = !!(w && w.hold && w.hold.test(plain));
    if (!rec && !held) { report('no recorded answer for ' + key.slice(0, 140)); rec = { status: 404, body: { detail: 'This answer is not in the recording.' } }; }
    const think = w && u && u.pathname === '/api/ask' ? w.clock.sleep(w.think) : Promise.resolve();
    return new Promise(res => {
      if (held) return;                                    // this question stays "looking it up"
      think.then(() => {
        const text = JSON.stringify(rec.body);
        res({ ok: rec.status < 400, status: rec.status, json: () => Promise.resolve(JSON.parse(text)), text: () => Promise.resolve(text) });
      });
    });
  }

  /* waits that end at once when the window is told to hurry */
  function Clock() {
    let fast = false; const pend = new Set();
    return {
      get fast() { return fast; },
      set fast(v) { fast = !!v; if (fast) [...pend].forEach(f => f()); },
      ms(v) { return fast ? 0 : Math.max(0, v || 0); },
      sleep(ms) {
        if (fast || !(ms > 0)) return Promise.resolve();
        return new Promise(r => { const f = () => { clearTimeout(t); pend.delete(f); r(); }; const t = setTimeout(f, ms); pend.add(f); });
      },
    };
  }

  function mount(host, opt) {
    opt = opt || {};
    const s = opt.s || 1.15;
    host.classList.add('al');
    host.style.cssText += `;left:${opt.x || 0}px;top:${opt.y || 0}px;width:${VW * s}px;height:${VH * s}px`;
    host.classList.toggle('al--nocursor', opt.cursor === false);
    host.innerHTML = `${opt.bar === false ? '' : `<div class="al-bar" aria-hidden="true"><i></i><i></i><i></i><span class="al-url">${opt.url || 'evidence desk · local prototype'}</span></div>`}
      <div class="al-view"><div class="al-scale" style="transform:scale(${s})"><div class="al-cursor">${CURSOR}<i class="al-ring"></i></div></div></div>`;
    const scaleEl = host.querySelector('.al-scale'), cur = host.querySelector('.al-cursor');
    const w = { el: host, opt, steps: opt.steps || [], hold: opt.hold || null, think: opt.think === undefined ? 1300 : opt.think,
      clock: Clock(), frame: null, doc: null, at: -1, aim: -1, gen: 0, queued: 0, chain: Promise.resolve(),
      st: { page: 'app', cursor: null, target: null, deferred: false } };
    wins.push(w);

    /* the second document (a static page), loaded once and kept under the hood until a step shows it */
    if (opt.doc) {
      const d = w.doc = document.createElement('iframe');
      d.className = 'al-frame al-frame--doc'; d.tabIndex = -1; d.setAttribute('aria-hidden', 'true'); d.title = 'Example page';
      d.srcdoc = opt.doc.replace(/\sonclick="[^"]*"/gi, '').replace(/<html\b/i, '<html data-theme="light"').replace(/<link[^>]+fonts\.g(?:oogleapis|static)\.com[^>]*>\s*/gi, '')
        .replace(/<head>/i, m => m + '<script>window.__al={fonts:0}<\/script>' + fontLinks + '<style>html{scrollbar-width:none}html::-webkit-scrollbar{display:none}</style>');
      scaleEl.insertBefore(d, cur);
    }

    /* a fresh page of the app; resolves once it has drawn its first screen with its own fonts */
    async function boot() {
      const R = window.APP_REPLAY, f = document.createElement('iframe');
      f.className = 'al-frame'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = 'Evidence Desk';
      f.__al = w;
      scaleEl.insertBefore(f, scaleEl.firstChild);
      if (!R || !R.html) { report('app_replay.js is missing: run tools/app_capture/record.py'); return f; }
      f.srcdoc = pageHTML(R.html);
      const t0 = performance.now(), d = () => f.contentDocument, ready = () => d() && d().querySelector('ul.live > li') && !d().getElementById('boot');
      while (!ready() && performance.now() - t0 < 8000) await wait(4);
      if (!ready()) { report('the app did not start in the window'); return f; }
      void d().body.offsetHeight;
      if (fontState !== 'none') {                          // text is measured for scrolling: wait for the app's own fonts
        const win = f.contentWindow, lim = fontState === 'ok' ? 4000 : 2500, t1 = performance.now();
        while (win.__al.fonts < FONTS.length && performance.now() - t1 < lim) await wait(8);
        let got = [];
        try {
          got = await Promise.race([Promise.all(['400', '500', '600', '700'].map(x => d().fonts.load(`${x} 14px Montserrat`)).concat(d().fonts.load('600 20px Jura', 'evidence desk'))), wait(lim).then(() => [])]);
        } catch (e) { /* offline */ }
        fontState = got.length && got.some(x => x && x.length) ? 'ok' : (fontState || 'none');
        void d().body.offsetHeight;
      }
      return f;
    }

    function paintCursor(d) {
      const p = w.st.cursor;
      cur.style.transition = d ? `transform ${d}ms ${EASE}, opacity 220ms ease` : 'none';
      cur.style.opacity = p ? 1 : 0;
      if (p) cur.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
      if (!d) void cur.offsetWidth;
    }
    function paintPage(d) {
      if (!w.doc) return;
      w.doc.style.transition = d ? `opacity ${d}ms ease` : 'none';
      w.doc.classList.toggle('on', w.st.page === 'doc');
      if (!d) void w.doc.offsetWidth;
    }
    const settle = f => { try { f.contentDocument.getAnimations().forEach(a => { try { a.finish(); } catch (e) { /* endless ones keep running */ } }); } catch (e) { /* no page */ } };

    /* what a step can do, bound to one page (f) and one run (g) */
    function context(f, g, st) {
      const alive = () => { if (g !== w.gen) throw STOP; };
      const pg = () => (st.page === 'doc' && w.doc ? w.doc : f);
      const c = {
        w, frame: f,
        get fast() { return w.clock.fast; },
        get win() { return pg().contentWindow; },
        get doc() { return pg().contentDocument; },
        $: s => (typeof s === 'string' ? pg().contentDocument.querySelector(s) : s),
        $$: s => [...pg().contentDocument.querySelectorAll(s)],
        ms: v => w.clock.ms(v),
        async sleep(ms) { await w.clock.sleep(ms); alive(); },
        async until(fn, max) {
          const t0 = performance.now(); let v;
          while (!(v = fn())) {
            if (performance.now() - t0 > (max || 8000)) { report('waited too long for ' + String(fn).slice(0, 90)); break; }
            await wait(w.clock.fast ? 0 : 16); alive();
          }
          return v;
        },
        /* a position is read from the page at rest: while a state is rebuilt, a rise or fade still running would shift it */
        calm() { if (w.clock.fast || st.deferred) { settle(f); if (w.doc) settle(w.doc); } },
        box(t) { c.calm(); const e = c.$(t); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; },
        async point(t, ms, o) {
          o = o || {};
          let p;
          if (Array.isArray(t)) { p = t; if (o.el) st.target = o.el; }   // a point, and the element a click there lands on
          else {
            const b = c.box(t);
            if (!b) { report('nothing to point at: ' + t); return; }
            const at = o.at || [0.5, 0.5];
            p = [b.x + b.w * at[0], b.y + b.h * at[1]]; st.target = c.$(t);
          }
          p = [clamp(p[0], 2, VW - 10), clamp(p[1], 2, VH - 12)];
          if (!st.cursor && !w.clock.fast && !st.deferred) {   // the pointer comes into the window from somewhere sensible
            st.cursor = o.from || [clamp(p[0] + 240, 40, VW - 40), clamp(p[1] + 170, 90, VH - 60)];
            paintCursor(0);
          }
          const from = st.cursor || p, dist = Math.hypot(p[0] - from[0], p[1] - from[1]);
          const d = opt.cursor === false ? 0 : w.clock.ms(ms === undefined ? clamp(300 + dist * 0.85, 380, 950) : ms);
          st.cursor = p;
          if (!st.deferred) paintCursor(d);
          await c.sleep(d);
        },
        async click(t, ms, o) {
          if (t) await c.point(t, ms, o);
          const e = st.target;
          if (!w.clock.fast && !st.deferred && opt.cursor !== false) { cur.classList.remove('al-click'); void cur.offsetWidth; cur.classList.add('al-click'); await c.sleep(150); }
          if (o && o.fake) { /* the motion only: this control is not pressed for real (a print dialog, a download) */ }
          else if (e && e.isConnected) e.click(); else if (t) report('nothing to click: ' + t);
          await wait(0); alive();
        },
        async type(t, text, ms) {
          const e = c.$(t);
          if (!e) { report('no field to type in: ' + t); return; }
          const Ev = c.win.Event, set = n => { e.value = text.slice(0, n); e.dispatchEvent(new Ev('input', { bubbles: true })); };
          const d = w.clock.ms(ms === undefined ? clamp(text.length * 24, 500, 2600) : ms);
          if (d) {
            const t0 = performance.now(); let n = 0;
            while (n < text.length && !w.clock.fast) {
              await wait(16); alive();
              const m = Math.min(text.length, Math.floor((performance.now() - t0) / d * text.length));
              if (m > n) { n = m; set(n); }
            }
          }
          set(text.length);
        },
        async scroll(t, ms, o) {
          o = o || {};
          c.calm();
          const win = c.win, se = c.doc.scrollingElement || c.doc.documentElement;
          const go = y => (win.__al && win.__al.scrollTo ? win.__al.scrollTo(0, y) : win.scrollTo(0, y));
          let y;
          if (typeof t === 'number') y = t;
          else {
            const e = c.$(t);
            if (!e) { report('nothing to scroll to: ' + t); return; }
            const r = e.getBoundingClientRect();
            y = o.band ? se.scrollTop + r.top + r.height / 2 - (o.band[0] + o.band[1]) / 2 : se.scrollTop + r.top - (o.top || 0);
            if (o.band && r.height > o.band[1] - o.band[0]) y = se.scrollTop + r.top - o.band[0];   // too tall for the band: from its top
          }
          // a rest position on a 20 px grid: 20 app px are a whole number of stage px (x 1.15), so the app's sticky bars land on
          // the same pixel however the position was reached
          y = Math.floor(clamp(y, 0, se.scrollHeight - win.innerHeight) / GRID + 1e-6) * GRID;
          const y0 = se.scrollTop, dist = Math.abs(y - y0);
          const d = w.clock.ms(ms === undefined ? clamp(420 + dist * 0.6, 650, 1700) : ms);
          if (d && dist > 1 && !st.deferred) {
            const t0 = performance.now();
            for (;;) {
              await frame(); alive();
              const k = w.clock.fast ? 1 : Math.min(1, (performance.now() - t0) / d);
              go(y0 + (y - y0) * ease(k));
              if (k >= 1) break;
            }
          }
          go(y);
        },
        async show(page, ms) {
          st.page = page;
          const d = w.clock.ms(ms === undefined ? 320 : ms);
          if (!st.deferred) paintPage(d);
          await c.sleep(d);
        },
        /* while armed, the answer that arrives next rises in (our motion; the app shows an answer at once) */
        arm(on) { c.frame.contentDocument.documentElement.classList.toggle('al-arm', !!on && !w.clock.fast && !st.deferred); },
      };
      return c;
    }

    /* play step k on the page that is on screen */
    async function run(k, g) {
      w.queued = Math.max(0, w.queued - 1);
      if (g !== w.gen || !w.frame) return;
      w.clock.fast = w.queued > 0;                         // more clicks are waiting: do not make them wait
      try { await w.steps[k](w.ctx, k); } catch (e) { if (e === STOP) return; report(`step ${k}: ${e.message}`); }
      if (g !== w.gen) return;
      if (w.clock.fast) settle(w.frame);
      w.at = k;
    }
    /* build the state after step k on a fresh page behind the one on screen, then swap */
    async function rebuild(k, g, blank) {
      w.clock.fast = true;
      if (blank) { if (w.frame) w.frame.classList.remove('on'); if (w.doc) { w.doc.style.transition = 'none'; w.doc.classList.remove('on'); } cur.style.transition = 'none'; cur.style.opacity = 0; }
      const f = await boot();
      if (g !== w.gen) { f.remove(); return; }
      const st = { page: 'app', cursor: null, target: null, deferred: true }, c = context(f, g, st);
      try { for (let i = 0; i <= k; i++) await w.steps[i](c, i); } catch (e) { if (e === STOP) { f.remove(); return; } report(`step (rebuild to ${k}): ${e.message}`); }
      if (g !== w.gen) { f.remove(); return; }
      settle(f);
      if (w.doc && st.page !== 'doc') { try { w.doc.contentWindow.scrollTo(0, 0); } catch (e) { /* not loaded */ } }
      if (w.frame) w.frame.remove();
      st.deferred = false;
      w.frame = f; w.st = st; w.ctx = c; w.at = k;
      f.classList.add('on');
      paintCursor(0); paintPage(0);
    }
    function go(k, play) {
      k = clamp(k, 0, w.steps.length - 1);
      if (play && w.aim === k - 1 && w.frame) {            // the next step: finish what is still moving, then play it
        const g = w.gen;
        w.clock.fast = true; w.aim = k; w.queued++;
        w.chain = w.chain.then(() => run(k, g));
      } else if (play && k === 0) {                        // the first step again: from a fresh page, on a blank window
        const g = ++w.gen;
        w.clock.fast = true; w.aim = 0; w.queued = 1;
        w.chain = w.chain.then(() => rebuild(-1, g, true)).then(() => run(0, g));
      } else {                                             // a jump, a step back, or the first picture: rebuild
        const g = ++w.gen;
        w.clock.fast = true; w.aim = k; w.queued = 0;
        w.chain = w.chain.then(() => rebuild(k, g));
      }
      w.chain = w.chain.catch(e => { if (e !== STOP) report(e.message || String(e)); });
      return w.chain;
    }
    w.go = go;
    /* back to the page as the app opens it (before step 0), behind the scenes */
    w.reset = () => {
      const g = ++w.gen;
      w.clock.fast = true; w.aim = -1; w.queued = 0;
      w.chain = w.chain.then(() => rebuild(-1, g)).catch(e => { if (e !== STOP) report(e.message || String(e)); });
      return w.chain;
    };
    /* the page as the app opens it, before any step: ready behind the scenes when the deck loads */
    const g0 = ++w.gen;
    if (opt.start !== undefined) { w.aim = clamp(opt.start, -1, w.steps.length - 1); w.chain = w.chain.then(() => rebuild(w.aim, g0)).catch(e => { if (e !== STOP) report(e.message || String(e)); }); }
    else w.chain = w.chain.then(async () => {
      const f = await boot();
      if (g0 !== w.gen) { f.remove(); return; }
      w.frame = f; w.ctx = context(f, g0, w.st); f.classList.add('on');
    }).catch(e => report(e.message || String(e)));
    return w;
  }

  /* resolves when no window is still building or moving (the QA tools wait for this before a screenshot) */
  async function idle() {
    for (let i = 0; i < 50; i++) {
      const chains = wins.map(w => w.chain);
      await Promise.all(chains);
      if (wins.every((w, j) => w.chain === chains[j])) break;
    }
    await frame(); await frame();
    return 1;
  }
  window.AppLive = { mount, answer, idle, VW, VH };
})();
