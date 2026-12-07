(function () {
  const KEY = 'fx-final-v4';
  const FX = window.FX;
  const Q = new URLSearchParams(location.search);
  const driven = Q.has('state');
  let mem = { rec: {}, done: {} };            // used when storage is blocked (private window, preview)
  const visit = {};                           // this visit's answers, stored or not (the bottom row reads it)

  function load() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.rec && v.done) return v; } catch (e) {}
    return mem;
  }
  function save(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  if (Q.has('fresh')) save({ rec: {}, done: {} });

  const order = FX.stations.map(s => s.id);
  // proof (steel bed) and glass (light table at night) are dark pages: the strip and the card take the night look there
  const DARK = { proof: true, glass: true };
  const cueOf = id => ({ paint: FX.paintCue, proof: FX.proofCue, sheet: FX.sheet.cue, glass: FX.glassCue })[id];
  const root = () => location.pathname.replace(/(paint|proof|sheet|glass|summary)\/(index\.html)?$/, '');

  function record(station, id, p, out, phrase) {
    const r = { st: station, id, p, out, phrase: out === 'self' ? phrase : null, t: Date.now() };
    visit[station + ':' + id] = r;
    if (row) row.paint();
    if (driven) return;
    const v = load();
    v.rec[station + ':' + id] = r;
    save(v);
  }

  function el(tag, cls, txt) { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }

  // small marks for the strip's two extra items (Home, Summary); on a phone they stand alone, without their words
  const ICON = {
    home: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 7.4 8 2.8l5.5 4.6M4.2 6.2V13h7.6V6.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    summary: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.2h10M3 8h10M3 11.8h6.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>'
  };
  function strip(station) {
    const s = el('nav', 'fxa-strip' + (DARK[station] ? ' dark' : ''));
    s.setAttribute('aria-label', 'Stations');
    const done = load().done;
    // Home, before the four parts (2026-12-07: "give option to come to the main home page from every single part")
    const home = el('a', 'fxa-st fxa-x fxa-home'); home.href = root(); home.setAttribute('aria-label', FX.app.home);
    home.innerHTML = ICON.home; home.appendChild(el('i', null, FX.app.home)); s.appendChild(home);
    FX.stations.forEach((st, i) => {
      const here = st.id === station;
      const a = el(here ? 'span' : 'a', 'fxa-st' + (here ? ' cur' : '') + (done[st.id] ? ' done' : ''));
      if (here) a.setAttribute('aria-current', 'page'); else a.href = root() + st.path;
      a.appendChild(el('b', null, String(i + 1)));
      a.appendChild(el('i', null, st.label));
      s.appendChild(a);
    });
    // Summary, after the four parts, on every part: the one growing summary of every answer so far, in a panel
    // over the page, so the student keeps their place (2026-12-07). Not on the summary page itself.
    if (station) {
      const sm = el('button', 'fxa-st fxa-x fxa-sum'); sm.type = 'button'; sm.setAttribute('aria-label', FX.app.summary);
      sm.innerHTML = ICON.summary; sm.appendChild(el('i', null, FX.app.summary));
      sm.addEventListener('click', () => openSummary(station));
      s.appendChild(sm);
    }
    return s;
  }

  // ---- the summary panel: the summary page itself (summary/?embed=1) in a panel over the part. It is loaded
  // fresh each time it opens, so it always shows every answer stored so far, from all four parts. ----
  let panel = null;
  function closeSummary() {
    if (!panel) return;
    const v = panel; panel = null;
    v.classList.remove('on');
    setTimeout(() => v.remove(), 600);
    document.removeEventListener('keydown', onKey);
    if (v._from) v._from.focus({ preventScroll: true });
  }
  function onKey(e) { if (e.key === 'Escape') closeSummary(); }
  function openSummary(station) {
    if (panel) return;
    const veil = el('div', 'fxa-veil fxa-sumveil' + (DARK[station] ? ' dark' : ''));
    veil._from = document.activeElement;
    const card = el('div', 'fxa-sumcard'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', FX.app.summary);
    const head = el('div', 'fxa-sumhead');
    head.appendChild(el('h2', 'fxa-sumtitle', FX.app.summary));
    const x = el('button', 'fxa-close', FX.app.close); x.type = 'button'; x.addEventListener('click', closeSummary);
    head.appendChild(x); card.appendChild(head);
    const fr = document.createElement('iframe'); fr.className = 'fxa-sumframe'; fr.title = FX.app.summary;
    fr.src = root() + 'summary/?embed=1';
    // the panel is as tall as the summary inside it (up to the window), and follows it when a type is opened
    fr.addEventListener('load', () => {
      try {
        // as tall as its content, but never taller than the window allows: beyond that the summary scrolls inside
        const d = fr.contentDocument, fit = () => {
          const room = innerHeight - (innerWidth <= 760 ? 16 : 32) - head.offsetHeight;
          fr.style.height = Math.min(d.documentElement.scrollHeight, room) + 'px';
        };
        fit(); new ResizeObserver(fit).observe(d.body); addEventListener('resize', fit);
      } catch (e) {}
    });
    card.appendChild(fr); veil.appendChild(card);
    veil.addEventListener('click', e => { if (e.target === veil) closeSummary(); });
    document.body.appendChild(veil); panel = veil;
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => requestAnimationFrame(() => { veil.classList.add('on'); x.focus({ preventScroll: true }); }));
  }

  // ---- the bottom row: one numbered square per item ----
  let row = null;
  const ROOM_GAP = 12;                        // clear space above the row, inside the room a station leaves
  function partsRoom() {
    if (!row) return 0;
    const cs = getComputedStyle(row.el);
    return Math.ceil(row.el.offsetHeight + parseFloat(cs.bottom) + ROOM_GAP);
  }
  function setRoom() { document.documentElement.style.setProperty('--fxa-parts-room', partsRoom() + 'px'); }

  function parts(station, items, onGo, opts) {
    opts = opts || {};
    const nav = el('nav', 'fxa-parts' + (DARK[station] ? ' dark' : ''));
    nav.setAttribute('aria-label', 'Questions');
    const tip = el('div', 'fxa-tip'); nav.appendChild(tip);
    const starts = new Set(); let k = 0; (opts.groups || []).forEach(n => { if (k) starts.add(k); k += n; });
    const btns = items.map((it, i) => {
      const b = el('button', 'fxa-pt' + (starts.has(i) ? ' gs' : ''), String(i + 1));
      b.type = 'button';
      const name = FX.problems[it.p] ? FX.problems[it.p].name : '';
      b.setAttribute('aria-label', (i + 1) + (name ? '. ' + name : ''));
      b.addEventListener('click', () => { if (i !== cur) onGo(i); });
      b.addEventListener('pointerenter', ev => {
        if (ev.pointerType !== 'mouse' || !name) return;
        tip.textContent = name; tip.classList.add('on');
        const nb = nav.getBoundingClientRect(), bb = b.getBoundingClientRect(), w = tip.offsetWidth;
        const cx = bb.left + bb.width / 2 - nb.left;
        tip.style.left = Math.max(w / 2 - (nb.left - 16), Math.min(cx, nb.width + (innerWidth - 16 - nb.right) - w / 2)) + 'px';
      });
      b.addEventListener('pointerleave', () => tip.classList.remove('on'));
      nav.appendChild(b);
      return b;
    });
    let cur = -1;
    const TONE = { right: 'r', near: 'n', wrong: 'w', self: 's' };
    function paint() {
      const stored = load().rec;
      items.forEach((it, i) => {
        const r = visit[station + ':' + it.id] || stored[station + ':' + it.id];
        const t = r ? TONE[r.out] : '';
        ['r', 'n', 'w', 's'].forEach(c => btns[i].classList.toggle(c, c === t));
        btns[i].classList.toggle('cur', i === cur);
        if (i === cur) btns[i].setAttribute('aria-current', 'step'); else btns[i].removeAttribute('aria-current');
      });
    }
    function set(i) { cur = i; paint(); }
    document.body.appendChild(nav);
    row = { el: nav, paint };
    paint(); setRoom();
    addEventListener('resize', setRoom);
    requestAnimationFrame(() => requestAnimationFrame(() => nav.classList.add('on')));
    return { el: nav, set };
  }

  function finish(station) {
    const v = load();
    if (!driven) { v.done[station] = true; save(v); }
    const i = order.indexOf(station), last = i === order.length - 1;
    const next = last ? null : FX.stations[i + 1];
    const veil = el('div', 'fxa-veil' + (DARK[station] ? ' dark' : ''));
    const card = el('div', 'fxa-card' + (last ? ' last' : ''));
    card.appendChild(el('div', 'fxa-eye', last ? FX.app.allDone : FX.app.next + ' · ' + (i + 2) + ' of ' + order.length));
    // the next part's name is the title (2026-12-07; it was the part's instruction); after the last part there is no title
    if (!last) card.appendChild(el('h2', 'fxa-h', next.label));
    const go = el('a', 'fxa-pill', last ? FX.app.toSummary : FX.app.nextStart);
    go.href = root() + (last ? 'summary/' : next.path);
    card.appendChild(go);
    veil.appendChild(card);
    document.body.appendChild(veil);
    requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add('on')));
    return veil;
  }

  window.FXApp = {
    record, finish, strip, parts, partsRoom, openSummary, closeSummary,
    results: () => load(),
    reset: () => save({ rec: {}, done: {} }),
    next: station => { const i = order.indexOf(station); return i < order.length - 1 ? FX.stations[i + 1] : null; },
    driven
  };
})();
