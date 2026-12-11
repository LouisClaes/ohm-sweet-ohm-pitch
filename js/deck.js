/* deck.js: keynote-style HTML presentation engine (html-presentation skill).
   A fixed 1920 x 1080 stage scaled to any screen; slides register themselves; builds (click-by-click reveals) are
   declared with data attributes; numbers tick, SVG paths draw, lists stagger. Speaker notes, a presenter window, an
   overview grid, a pace bar, blackout and a visible failure state are built in. No dependencies; runs from file://.

   Slide API      Deck.register({ id, order, title, steps, time: [startS, endS], notes: {title, script, notes[]},
                                  html, mount(el, DATA, Deck), enter(el, dir), step(el, k, dir), leave(el),
                                  keys(e, el) -> true if handled, tag: false (no number tag), brand: false (hide logos) })
   Build attrs    data-b="K" visible from step K · data-b-out="K" hidden from step K · data-only="K" only at step K
                  data-stagger="120" children (or [data-stagger-item]) arrive one after another
                  data-tick="29" data-decimals data-prefix data-suffix data-delay: counts up when its build arrives
                  data-draw (on an SVG shape) data-draw-ms data-delay data-draw-ease: draws in when its build arrives
   Slide classes  .active/.is-active, .s1 ... .s12 (cumulative: .sK while step >= K), data-step="k", .back when going back
   URL            #3.2 = slide 3, step 2 · ?static = final states, no motion (screenshots) · ?motion = animate despite
                  OS reduced motion · ?presenter = presenter window · ?embed = no URL updates (previews)
   Keys           → Space PageDown Enter next · ← PageUp Backspace back · Home End · F full screen · N notes ·
                  P presenter window · O overview · T restart clock · B or . blackout · Esc close overlays */
(function () {
  'use strict';
  const CFG = Object.assign({
    title: document.title, minutes: 0, numbering: true, logos: [], clickToAdvance: false, lang: 'en-GB',
    qa: {},
  }, window.DECK_CONFIG || {});
  const DATA = window.DECK_DATA || {};
  const INLINE = window.DECK_INLINE || {};                 // single-file build: { '<asset path>': 'data:...' }
  const params = new URLSearchParams(location.search);
  const STATIC = params.has('static');
  const PRESENTER = params.has('presenter');
  const EMBED = params.has('embed');
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => STATIC || (motionQuery.matches && !params.has('motion'));
  const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const DRAW_EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';   // draws: steady in-out (EASE front-loads a draw into a fade)
  const TOTAL_S = (CFG.minutes || 0) * 60;
  const MAX_STEP_CLASS = 12;

  const defs = [];
  let slides = [], cur = 0, step = 0, stage, deckEl, notesEl, presenterEl, overview = false;
  let startedAt = null, clockTimer = null, presenterWin = null, applyingRemote = false;
  const timers = new Set();

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (n, d = 0) => Number(n).toLocaleString(CFG.lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  // asset(path) (Deck.asset): the path itself, or its data URI in the single-file build. A path that the
  // single-file build did not include is reported (it would be broken offline).
  const asset = p => {
    if (INLINE[p]) return INLINE[p];
    if (window.DECK_INLINE && typeof p === 'string' && /^(\.\/)?assets\//.test(p)) report('asset not in the single-file build: ' + p);
    return p;
  };

  function register(def) { defs.push(def); }

  /* ------------------------------------------------------------------ failure state: never a silent blank slide */
  const problems = [];
  function report(msg) {
    problems.push(msg);
    console.error('[deck] ' + msg);
    const st = document.getElementById('stage');
    if (!st) return;
    let box = st.querySelector('.deck-problems');
    if (!box) { box = document.createElement('div'); box.className = 'deck-problems'; box.setAttribute('role', 'alert'); st.appendChild(box); }
    box.textContent = problems.join('  |  ');
  }
  addEventListener('error', e => {
    const t = e.target;
    if (t && t !== window && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) report('failed to load ' + (t.src || t.href).split('/').slice(-2).join('/'));
  }, true);
  const safe = (fn, ...a) => { if (!fn) return; try { fn(...a); } catch (e) { report(`slide ${slides[cur] ? slides[cur].d.id : '?'}: ${e.message}`); } };

  /* ------------------------------------------------------------------ motion helpers */
  /* later(): a timeout that is cancelled when the step or slide changes, and runs at once in static/reduced mode. */
  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); fn(); }, reduced() ? 0 : ms);
    timers.add(id);
    return id;
  }
  function clearLater() { timers.forEach(clearTimeout); timers.clear(); }

  /* tick(): count a number from `from` (default 0) to `to` with easeOutExpo. Tabular figures keep the width steady. */
  function tick(el, to, opt = {}) {
    if (!el) return;
    const ds = el.dataset || {};
    const d = opt.decimals ?? +(ds.decimals || 0), prefix = opt.prefix ?? (ds.prefix || ''), suffix = opt.suffix ?? (ds.suffix || '');
    const dur = opt.duration ?? +(ds.tickMs || 1100), from = opt.from ?? 0, delay = opt.delay ?? +(ds.delay || 0);
    cancelAnimationFrame(el._raf);
    clearTimeout(el._tickT);
    const paint = v => { el.textContent = prefix + fmt(v, d) + suffix; };
    if (reduced() || !dur) { paint(to); return; }
    paint(from);
    el._tickT = setTimeout(() => {
      const t0 = performance.now();
      const frame = now => {
        const t = clamp((now - t0) / dur, 0, 1);
        paint(t >= 1 ? to : from + (to - from) * (1 - Math.pow(2, -10 * t)));
        if (t < 1) el._raf = requestAnimationFrame(frame);
      };
      el._raf = requestAnimationFrame(frame);
    }, delay);
  }

  /* draw(): stroke-dashoffset drawing of an SVG shape. show:false erases; instant:true jumps to the end state. */
  function draw(path, opt = {}) {
    if (!path || !path.getTotalLength) return;
    const len = path.getTotalLength(), show = opt.show !== false;
    path.style.strokeDasharray = `${len} ${len}`;
    path.style.transition = 'none';
    if (reduced() || opt.instant) { path.style.strokeDashoffset = show ? 0 : len; return; }
    path.style.strokeDashoffset = show ? len : 0;
    path.getBoundingClientRect();
    const dur = opt.duration ?? +(path.dataset.drawMs || 1400), delay = opt.delay ?? +(path.dataset.delay || 0);
    path.style.transition = `stroke-dashoffset ${dur}ms ${path.dataset.drawEase || DRAW_EASE} ${delay}ms`;
    path.style.strokeDashoffset = show ? 0 : len;
  }

  /* ------------------------------------------------------------------ builds */
  function windowOf(n) {
    const only = n.getAttribute('data-only');
    if (only !== null) return [+only, +only + 1];
    const b = n.getAttribute('data-b'), o = n.getAttribute('data-b-out');
    return [b === null ? 0 : +b, o === null ? Infinity : +o];
  }
  /* A primitive (tick/draw) is on screen when every build window from it up to the slide contains the step. */
  function effWindow(n, slideEl) {
    let a = 0, z = Infinity;
    for (let x = n; x && x !== slideEl; x = x.parentElement) {
      if (x.hasAttribute('data-b') || x.hasAttribute('data-b-out') || x.hasAttribute('data-only')) {
        const [a2, z2] = windowOf(x); a = Math.max(a, a2); z = Math.min(z, z2);
      }
    }
    return [a, z];
  }

  function prepare(S) {
    const el = S.el;
    const isBuild = n => n.hasAttribute('data-b') || n.hasAttribute('data-b-out') || n.hasAttribute('data-only');
    S.builds = [...el.querySelectorAll('[data-b], [data-b-out], [data-only], [data-stagger]')];
    S.builds.forEach(n => { n._win = isBuild(n) ? windowOf(n) : effWindow(n, el); });   // stagger boxes get .on too
    el.querySelectorAll('[data-stagger]').forEach(box => {
      const ms = +box.getAttribute('data-stagger') || 120, start = +(box.getAttribute('data-stagger-delay') || 0);
      let items = [...box.querySelectorAll('[data-stagger-item]')];
      if (!items.length) items = [...box.children];
      items.forEach((it, i) => { it.style.setProperty('--d', `${start + Math.min(i * ms, 1600)}ms`); it.classList.add('stg'); });
    });
    S.ticks = [...el.querySelectorAll('[data-tick]')].map(n => ({ n, win: effWindow(n, el), to: +n.getAttribute('data-tick') }));
    S.draws = [...el.querySelectorAll('[data-draw]')].map(n => ({ n, win: effWindow(n, el) }));
    S.ticks.forEach(t => tick(t.n, t.to, { duration: 0 }));
  }

  function applyBuilds(S, k, dir, entering) {
    const inWin = (w, s) => s >= w[0] && s < w[1];
    const prevK = entering ? -1 : S.k;
    if (entering && dir > 0 && !reduced()) {           // a forward entry always starts clean, even on a revisit
      S.el.classList.add('replay');
      S.builds.forEach(n => n.classList.remove('on', 'gone'));
      void S.el.offsetWidth;
      S.el.classList.remove('replay');
    }
    S.builds.forEach(n => {
      n.classList.toggle('on', inWin(n._win, k));
      n.classList.toggle('gone', k >= n._win[1]);
    });
    const fwd = dir > 0 && !reduced();
    S.ticks.forEach(t => {
      const now = inWin(t.win, k), was = prevK >= 0 && inWin(t.win, prevK);
      if (now && !was && fwd) tick(t.n, t.to);
      else tick(t.n, now ? t.to : 0, { duration: 0 });
    });
    S.draws.forEach(t => {
      const now = inWin(t.win, k), was = prevK >= 0 && inWin(t.win, prevK);
      if (now && !was && fwd) draw(t.n, { show: true });
      else draw(t.n, { show: now, instant: true });
    });
    S.k = k;
  }

  /* ------------------------------------------------------------------ stage */
  function fit() {
    if (!stage) return;
    let w, h;
    if (PRESENTER) { const r = document.getElementById('viewport').getBoundingClientRect(); w = r.width; h = r.height; }
    else { const vv = window.visualViewport; w = (vv && vv.width) || innerWidth; h = (vv && vv.height) || innerHeight; }
    const s = Math.max(0.05, Math.min(w / 1920, h / 1080));
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }

  function go(s, k, dir = 0, instant = false) {
    if (!slides.length) return;
    if (overview) setOverview(false);
    s = clamp(s, 0, slides.length - 1);
    const S = slides[s];
    k = clamp(k, 0, S.steps - 1);
    const P = slides[cur];
    const entering = s !== cur || !S.entered;
    if (instant || reduced()) {
      stage.classList.add('instant');
      requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('instant')));
    }
    clearLater();
    if (entering) {
      if (P && P !== S) {
        P.el.classList.remove('active', 'is-active');
        P.el.classList.add('leaving');
        clearTimeout(P.leaveT);
        P.leaveT = setTimeout(() => P.el.classList.remove('leaving'), 700);
        P.el.inert = true;
        P.entered = false;
        safe(P.d.leave, P.el);
      }
      S.el.classList.remove('leaving');
      S.el.classList.add('active', 'is-active');
      S.el.inert = false;
      S.entered = true;
      stage.classList.toggle('no-brand', S.d.brand === false);
      safe(S.d.enter, S.el, dir);
      logNotes(s);
    }
    cur = s; step = k;
    S.el.classList.toggle('back', dir < 0);
    for (let i = 1; i <= MAX_STEP_CLASS; i++) S.el.classList.toggle('s' + i, i <= k);
    S.el.dataset.step = k;
    applyBuilds(S, k, dir, entering);
    safe(S.d.step, S.el, k, dir);
    stage.dataset.slide = S.d.id;
    if (!EMBED) history.replaceState(null, '', `${location.search}#${s + 1}.${k}`);
    pace();
    renderNotes();
    sync();
  }

  let backTo = [0, 0];
  function next() {
    startClock();
    const S = slides[cur];
    if (step < S.steps - 1) go(cur, step + 1, 1);
    else if (cur < slides.length - 1 && (!slides[cur + 1].d.hidden || S.d.hidden)) go(cur + 1, 0, 1);   // next never enters the hidden slides from the talk; once in them (H), it walks on through them
  }
  function prev() {
    if (step > 0) go(cur, step - 1, -1);
    else if (cur > 0) go(cur - 1, slides[cur - 1].steps - 1, -1);
  }

  /* ------------------------------------------------------------------ clock and pace bar */
  const elapsed = () => (startedAt === null ? 0 : (Date.now() - startedAt) / 1000);
  function startClock(at) {
    if (startedAt !== null && at === undefined) return;
    startedAt = at ?? Date.now();
    clearInterval(clockTimer);
    clockTimer = setInterval(() => { pace(); if (PRESENTER || (notesEl && !notesEl.hidden)) renderNotes(); }, 500);
  }
  function pace() {
    if (!TOTAL_S || !stage) return;
    const t = elapsed(), fill = stage.querySelector('.pace-fill');
    if (fill) fill.style.transform = `scaleX(${Math.min(1, t / TOTAL_S)})`;
    const end = (slides[cur] && slides[cur].d.time && slides[cur].d.time[1]) || TOTAL_S;
    stage.classList.toggle('behind', startedAt !== null && t > end + 5);
  }
  function buildPace() {
    const bar = document.getElementById('pace');
    if (!bar) return;
    if (!TOTAL_S) { bar.remove(); return; }
    bar.innerHTML = '<div class="pace-fill"></div><div class="pace-ticks"></div>';
    const host = bar.querySelector('.pace-ticks');
    slides.slice(0, -1).forEach(S => {
      if (!S.d.time) return;
      const i = document.createElement('i');
      i.style.left = (100 * S.d.time[1] / TOTAL_S) + '%';
      host.appendChild(i);
    });
  }

  /* ------------------------------------------------------------------ notes (html-slides format) */
  function noteObj(d) {
    const n = d.notes;
    if (n && typeof n === 'object') return { title: n.title || d.title || d.id, script: n.script || '', notes: n.notes || [] };
    const tmp = document.createElement('div');
    tmp.innerHTML = n || '';
    return { title: d.title || d.id, script: tmp.textContent.replace(/\s+/g, ' ').trim(), notes: [] };
  }
  function notesHTML(i) {
    const S = slides[i], d = S.d, n = noteObj(d), w = d.time ? `${mmss(d.time[0])}-${mmss(d.time[1])}` : '';
    const nextUp = i < slides.length - 1 ? slides[i + 1].d.title || slides[i + 1].d.id : 'end';
    return `<div class="notes-head"><b>${i + 1}/${slides.length} · ${esc(n.title)}</b><span>build ${step + 1}/${S.steps}</span>` +
      (w ? `<span>window ${w}</span>` : '') + `<span>next: ${esc(nextUp)}</span>` +
      `<span class="notes-clock">${mmss(elapsed())}${TOTAL_S ? ' / ' + mmss(TOTAL_S) : ''}</span></div>` +
      `<div class="notes-body"><p>${esc(n.script)}</p>${n.notes.length ? '<ul>' + n.notes.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : ''}</div>`;
  }
  function renderNotes() {
    if (!slides[cur]) return;
    if (notesEl && !notesEl.hidden) notesEl.innerHTML = notesHTML(cur);
    if (presenterEl) presenterEl.querySelector('.pr-notes').innerHTML = notesHTML(cur);
    if (presenterEl) {
      const f = presenterEl.querySelector('iframe'), S = slides[cur];
      const nx = step < S.steps - 1 ? [cur, step + 1] : cur < slides.length - 1 ? [cur + 1, 0] : null;
      const label = presenterEl.querySelector('.pr-next-label');
      if (nx) { const h = `#${nx[0] + 1}.${nx[1]}`; if (f.dataset.h !== h) { f.dataset.h = h; f.src = f.src.split('#')[0] + h; } label.textContent = 'Next build'; f.style.visibility = ''; }
      else { label.textContent = 'End of deck'; f.style.visibility = 'hidden'; }
    }
  }
  /* Presenter fallback without a second window: open DevTools (F12), detach it, read the notes in the console. */
  function logNotes(i) {
    if (EMBED) return;
    const d = slides[i].d, n = noteObj(d), w = d.time ? ` · ${mmss(d.time[0])}-${mmss(d.time[1])}` : '';
    console.log(`%c${i + 1}/${slides.length} · ${n.title}${w}\n\n%c${n.script}${n.notes.length ? '\n\n• ' + n.notes.join('\n• ') : ''}`,
      'font: 700 15px system-ui', 'font: 400 14px/1.5 system-ui');
  }

  /* ------------------------------------------------------------------ presenter window (P), synced both ways */
  const urlWith = (add, drop) => {
    const u = new URL(location.href);
    u.hash = '';
    drop.forEach(p => u.searchParams.delete(p));
    add.forEach(p => u.searchParams.set(p, ''));
    return u.href.replace(/=(&|$)/g, '$1');
  };
  function openPresenter() {
    presenterWin = window.open(urlWith(['presenter'], ['static', 'embed']) + location.hash, 'deck-presenter', 'width=1400,height=860');
    setTimeout(sync, 600);
  }
  function sync() {
    if (applyingRemote) return;
    const msg = { deck: 'go', s: cur, k: step, startedAt };
    if (presenterWin && !presenterWin.closed) presenterWin.postMessage(msg, '*');
    if (PRESENTER && window.opener && !window.opener.closed) window.opener.postMessage(msg, '*');
  }
  addEventListener('message', e => {
    const m = e.data;
    if (!m || m.deck !== 'go' || !slides.length) return;
    if (m.startedAt && m.startedAt !== startedAt) startClock(m.startedAt);
    if (m.s === cur && m.k === step) return;
    applyingRemote = true;
    const dir = m.s > cur || (m.s === cur && m.k > step) ? 1 : -1;
    go(m.s, m.k, dir);
    applyingRemote = false;
  });
  function buildPresenter() {
    document.documentElement.classList.add('presenter');
    presenterEl = document.createElement('aside');
    presenterEl.id = 'presenter';
    presenterEl.innerHTML = `<div class="pr-next"><p class="pr-next-label">Next build</p>` +
      `<div class="pr-frame"><iframe title="next build" src="${esc(urlWith(['static', 'embed'], ['presenter', 'motion']))}#1.0" tabindex="-1"></iframe></div></div>` +
      `<div class="pr-notes"></div><p class="pr-help">→ next · ← back · T restart clock · this window drives the audience window</p>`;
    document.body.appendChild(presenterEl);
    const fitFrame = () => {
      const box = presenterEl.querySelector('.pr-frame'), f = presenterEl.querySelector('iframe');
      f.style.transform = `scale(${box.clientWidth / 1920})`;
    };
    addEventListener('resize', fitFrame);
    setTimeout(fitFrame, 0);
  }

  /* ------------------------------------------------------------------ overview grid (O): click a slide to jump */
  function setOverview(on) {
    overview = on;
    stage.classList.toggle('overview', on);
    const n = slides.length, cols = Math.ceil(Math.sqrt(n * 1.25)), rows = Math.ceil(n / cols);
    const gap = 36, pad = 72, sc = Math.min((1920 - 2 * pad - (cols - 1) * gap) / cols / 1920, (1080 - 2 * pad - (rows - 1) * gap) / rows / 1080);
    const x0 = (1920 - (cols * 1920 * sc + (cols - 1) * gap)) / 2, y0 = (1080 - (rows * 1080 * sc + (rows - 1) * gap)) / 2;
    slides.forEach((S, i) => {
      if (on) {
        const r = Math.floor(i / cols), c = i % cols;
        S.el.style.setProperty('--ov', `translate(${x0 + c * (1920 * sc + gap)}px, ${y0 + r * (1080 * sc + gap)}px) scale(${sc})`);
        S.el.inert = false;
        S.el.classList.add('is-active');                     // slide CSS keys "on screen" visuals to .is-active
        if (i !== cur) { for (let j = 1; j <= MAX_STEP_CLASS; j++) S.el.classList.toggle('s' + j, j <= S.steps - 1); S.el.dataset.step = S.steps - 1; applyBuilds(S, S.steps - 1, 0, true); }
      } else {
        S.el.style.removeProperty('--ov');
        S.el.inert = i !== cur;
        if (i !== cur) { S.el.classList.remove('is-active', 'active'); S.entered = false; }
      }
    });
  }

  /* ------------------------------------------------------------------ blackout */
  let blackEl = null;
  const isBlack = () => !!blackEl && blackEl.classList.contains('on');
  function blackout(on) {
    if (!blackEl) { blackEl = document.createElement('div'); blackEl.id = 'blackout'; document.body.appendChild(blackEl); }
    blackEl.classList.toggle('on', on === undefined ? !isBlack() : on);
  }

  /* ------------------------------------------------------------------ input */
  const NAV = [' ', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'PageDown', 'PageUp', 'Enter', 'Backspace', 'Home', 'End'];
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || !slides.length) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(range|button|checkbox|radio)$/.test(e.target.type))) return;
    const nav = NAV.includes(e.key);
    if (isBlack() && (nav || e.key === 'Escape')) { e.preventDefault(); blackout(false); return; }   // first press restores the picture
    const S = slides[cur];
    if (S.d.keys) { let handled = false; safe(() => { handled = S.d.keys(e, S.el) === true; }); if (handled) { e.preventDefault(); return; } }
    if (nav) {
      e.preventDefault();
      if (e.target && e.target !== document.body && e.target.blur) e.target.blur();   // focus never stays on a control
      if (e.repeat && (e.key === ' ' || e.key === 'Enter')) return;
      startClock();
    }
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case ' ': case 'PageDown': case 'Enter': next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': prev(); break;
      case 'Home': go(0, 0, -1); break;
      case 'End': { const v = slides.filter(x => !x.d.hidden).length; go(v - 1, 0, 1); break; }
      case 'h': case 'H': {                                  // H: open the hidden backup slide for Q&A, H again returns
        const h = slides.findIndex(x => x.d.hidden);
        if (h < 0) break;
        if (slides[cur].d.hidden) go(backTo[0], backTo[1], 0, true); else { backTo = [cur, step]; go(h, 0, 1); }
        break;
      }
      case '.': case 'b': case 'B': e.preventDefault(); blackout(); break;
      case 'Escape': if (notesEl) notesEl.hidden = true; if (overview) { setOverview(false); go(cur, step, 0, true); } break;
      case 'f': case 'F': if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); break;
      case 'n': case 'N': if (notesEl) { notesEl.hidden = !notesEl.hidden; renderNotes(); } break;
      case 'p': case 'P': if (!PRESENTER) openPresenter(); break;
      case 'o': case 'O': if (overview) { setOverview(false); go(cur, step, 0, true); } else setOverview(true); break;
      case 't': case 'T': startClock(Date.now()); pace(); sync(); break;
    }
  }
  function onPointer() {
    let x0 = null, y0 = null;
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
    stage.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (overview) {
        const el = e.target.closest && e.target.closest('.slide');
        if (el) { const i = +el.dataset.slide; setOverview(false); go(i, 0, 0, true); }
        return;
      }
      const interactive = e.target.closest && e.target.closest('a, button, input, select, textarea, label, [data-interactive]');
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { startClock(); dx < 0 ? next() : prev(); return; }   // swipe
      if (CFG.clickToAdvance && !interactive && Math.abs(dx) < 8 && Math.abs(dy) < 8) { startClock(); next(); }
    });
    // a mouse click must not leave focus on a control: the keys keep driving the deck
    document.addEventListener('pointerup', () => setTimeout(() => { const a = document.activeElement; if (a && a.matches && a.matches('input[type=range],button')) a.blur(); }, 0));
  }

  /* ------------------------------------------------------------------ chrome: logos and number tags */
  function buildBrand() {
    const host = stage.querySelector('.brand');
    if (!host) return;
    (CFG.logos || []).forEach(l => {
      const img = new Image();
      img.alt = l.alt || '';
      if (l.height) img.style.height = l.height + 'px';
      if (l.blend) img.style.mixBlendMode = l.blend;
      img.onerror = () => report('logo not found: ' + l.src);
      img.src = asset(l.src);
      host.appendChild(img);
    });
    if (!host.children.length) host.remove();
  }

  function parseHash() {
    const m = /^#(\d+)(?:\.(\d+))?/.exec(location.hash);
    return m ? [parseInt(m[1], 10) - 1, parseInt(m[2] || '0', 10)] : [0, 0];
  }

  /* ------------------------------------------------------------------ start */
  function start() {
    stage = document.getElementById('stage');
    deckEl = document.getElementById('deck');
    notesEl = document.getElementById('notes');
    if (STATIC) document.documentElement.classList.add('static');
    if (EMBED) document.documentElement.classList.add('embed');
    if (params.has('motion')) document.documentElement.classList.add('motion');
    if (PRESENTER) buildPresenter();
    if (CFG.title && !document.title) document.title = CFG.title;
    fit();
    addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', () => { fit(); setTimeout(fit, 150); });
    if (window.visualViewport) visualViewport.addEventListener('resize', fit);
    if (!defs.length) { report('no slides registered: check the <script src="slides/..."> tags in index.html'); return; }
    defs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const ids = new Set();
    slides = defs.map((d, i) => {
      if (ids.has(d.id)) report('duplicate slide id ' + d.id);
      ids.add(d.id);
      const el = document.createElement('div');                 // html-slides layer: div.slide[data-slide], notes JSON last
      el.className = 'slide';
      el.id = d.id;
      el.dataset.slide = i;
      if (d.hidden) el.dataset.hidden = '1';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-roledescription', 'slide');
      el.setAttribute('aria-label', `${i + 1} of ${defs.length}: ${d.title || d.id}`);
      el.innerHTML = d.html || '';
      deckEl.appendChild(el);
      const S = { d, el, steps: Math.max(1, d.steps || 1), k: -1, entered: false };
      try { d.mount && d.mount(el, DATA, Deck); } catch (e) { report(`slide ${d.id} failed to mount: ${e.message}`); }
      if (CFG.numbering && d.tag !== false) {
        const no = document.createElement('div');
        no.className = 'slide-no';
        no.setAttribute('aria-hidden', 'true');
        no.innerHTML = `<b>${String(defs.slice(0, i + 1).filter(x => x.tag !== false).length).padStart(2, '0')}</b><span>${esc(d.tag || d.title || d.id)}</span>`;
        el.appendChild(no);
      }
      const notes = document.createElement('script');
      notes.type = 'application/json';
      notes.className = 'slide-notes';
      notes.textContent = JSON.stringify(noteObj(d)).replace(/</g, '\\u003c');
      el.appendChild(notes);
      el.inert = true;
      prepare(S);
      return S;
    });
    buildBrand();
    buildPace();
    const [s, k] = parseHash();
    cur = clamp(s, 0, slides.length - 1);
    go(s, k, 0, true);
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }, true);
    onPointer();
    addEventListener('scroll', () => { scrollTo(0, 0); document.querySelectorAll('#viewport,#stage,#deck,.slide').forEach(n => { n.scrollTop = 0; n.scrollLeft = 0; }); }, true);
    addEventListener('focus', () => { pace(); renderNotes(); });
    document.addEventListener('visibilitychange', () => { pace(); renderNotes(); });
    addEventListener('hashchange', () => { const [s2, k2] = parseHash(); if (s2 !== cur || k2 !== step) go(s2, k2, 0, true); });
    motionQuery.addEventListener && motionQuery.addEventListener('change', () => go(cur, step, 0, true));
    if (PRESENTER) { startClock(); renderNotes(); }
    document.documentElement.classList.add('deck-ready');
  }

  /* html-slides globals (0-based), so its tooling and presenter app can drive this deck */
  window.goTo = i => go(i, 0, i >= cur ? 1 : -1);
  window.next = () => next();
  window.prev = () => prev();

  window.Deck = {
    register, start, next, prev,
    go: (s, k = 0, instant = false, dir = 0) => go(s - 1, k, dir, instant),   // 1-based slide number; dir 1 plays the entrance
    states: () => slides.map((S, i) => ({ slide: i + 1, id: S.d.id, title: S.d.title || S.d.id, steps: S.steps, time: S.d.time || null, notes: noteObj(S.d) })),
    tick, draw, later, fmt, esc, asset, report, EASE,
    get reduced() { return reduced(); },
    get config() { return CFG; },
    get data() { return DATA; },
    get current() { return { slide: cur + 1, step, id: slides[cur] && slides[cur].d.id }; },
    get problems() { return problems.slice(); },
  };
})();
