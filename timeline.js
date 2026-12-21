// Adapted from Xinrui Zhou, MIT. See REFERENCE-LICENSE.txt.
(()=>{
const OCCASION=null;
  const SITE = window.SITE || {};
  const USER = SITE.github || 'xinrui-z';
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const utc = iso => new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
  const el = (tag, attrs = {}, text) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };
  const svgEl = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };
  // Draw a tiny bitmap ("#" = ink) as a crisp SVG icon.
  function pixelIcon(rows) {
    let rects = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '#') rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }));
    return `<svg class="px" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  /* ───────── The timeline (home) ───────── */

  // 1-bit fills: [id, tile size, ink rects]. Mirrors .pat-0 … .pat-5 in styles.css.
  const PATTERNS = [
    ['tl-p0', 4, [[0, 0, 4, 4]]],
    ['tl-p1', 4, [[0, 0, 2, 2], [2, 2, 2, 2]]],
    ['tl-p2', 4, [[0, 0, 4, 2]]],
    ['tl-p3', 8, [[0, 0, 2, 2], [2, 2, 2, 2], [4, 4, 2, 2], [6, 6, 2, 2]]],
    ['tl-p4', 4, [[0, 0, 2, 2]]],
    ['tl-p5', 4, [[0, 0, 2, 4]]],
  ];
  // Past chapters in time order: checker, stripes, diagonal, sparse dots (the pause), then around again.
  // The open-ended chapter (now) is always solid.
  const CHAPTER_FILL = ['tl-p1', 'tl-p2', 'tl-p3', 'tl-p4', 'tl-p5'];
  const HABIT_DASH = '6 2';            // one dash for every habit, as in the legend
  const FADE_MS = 450;
  const SETTLE_MS = 120;               // a pointer merely passing over the chart does not send the walker anywhere

  // Drawn at the SVG's real width, so text is always its CSS size (no scaling).
  function geometry(width) {
    const W = Math.max(220, width);
    return W < 600
      ? { compact: true, W, X0: 21, X1: W - 18, TOP: 64, LANE: 52, AXIS_GAP: 46, V_GAP: 54, V_STEP: 30 }
      : { compact: false, W, X0: 204, X1: W - 34, TOP: 52, LANE: 46, AXIS_GAP: 34, V_GAP: 42, V_STEP: 26 };
  }

  /* The little me (SITE.walker) who walks the axis from the start of the timeline to "now" each time
   * it plays, then stands by the cursor. After that it walks over to whatever is being looked at, and
   * stays there. Drawn in 2 px pixels like the rest; the position snaps to them. The sprite faces
   * right, and is mirrored to walk left. With reduced motion it is simply standing where it should be.
   * Survives rebuilds: a resize mid-walk carries on.
   *
   * It has a little life of its own, too. It blinks (`eye`). It puts up an umbrella when it is raining
   * or snowing where I am (`umbrella`). And at night it dozes off once it has stood still for a while,
   * and wakes the moment it is sent somewhere. None of this needs anything from the visitor. */
  const WALK_PX = 2;
  const STEP_MS = 160;                 // one frame of the walk
  const BLINK_MS = 150;                // eyes shut for this long, every few seconds
  const DOZE_MS = 8000;                // at night: asleep after standing still this long
  const HEADROOM = 5;                  // rows kept clear above the head, for the "z" (and most umbrellas)
  const ZED = ['####', '..#.', '.#..', '####']; // "z", drawn above the head while asleep
  const ZED_AT = [8, -5];              // its top left, in the sprite's pixels (never mirrored: a z stays a z)
  // `hold` names one of the sprite's `props`, carried in front of it all day (see SITE.occasions).
  function createWalker(sprite, hold) {
    const frames = (sprite && Array.isArray(sprite.frames) ? sprite.frames : []).filter(f => Array.isArray(f) && f.length);
    const w = frames.length ? Math.max(...frames.flat().map(r => r.length)) * WALK_PX : 0;
    const h = frames.length ? Math.max(...frames.map(f => f.length)) * WALK_PX : 0;
    const eye = frames.length && Array.isArray(sprite.eye) && sprite.eye.every(Number.isFinite) ? sprite.eye : null;
    const cover = frames.length && sprite.umbrella && Array.isArray(sprite.umbrella.rows) && sprite.umbrella.rows.length ? sprite.umbrella : null;
    const coverAt = cover && Array.isArray(cover.at) && cover.at.every(Number.isFinite) ? cover.at : [0, -HEADROOM];
    const prop = frames.length && hold && sprite.props && sprite.props[hold];
    const carried = prop && Array.isArray(prop.rows) && prop.rows.length && Array.isArray(prop.at) && prop.at.every(Number.isFinite) ? prop : null;
    // How far a prop sticks out in front, so it stops short of the "now" cursor all the same.
    const reach = carried ? Math.max(0, (carried.at[0] + Math.max(...carried.rows.map(r => r.length))) * WALK_PX - w) : 0;
    const room = Math.max(eye ? HEADROOM : 0, cover ? -coverAt[1] : 0, carried ? -carried.at[1] : 0, 0) * WALK_PX;
    let node = null, poses = [], lid = null, brolly = null, zed = null, from = 0, to = 0, feet = 0;
    // `p` is where it stands and `goal` where it is headed, both as a share of the way from `from` to `to`.
    let shown = false, p = 1, goal = 1, facing = 1, walked = 0, ms = 0, raf = 0, last = 0;
    let wet = false, night = false, asleep = false, shut = false, dozeTimer = 0, blinkTimer = 0;

    // A bitmap as runs of ink ("#") and paper ("o") pixels, with its top left at (dx, dy) sprite pixels.
    function bitmap(rows, dx = 0, dy = 0) {
      const g = svgEl('g');
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const c = row[x];
          if (c !== '#' && c !== 'o') continue;
          let end = x;
          while (row[end + 1] === c) end++;
          g.append(svgEl('rect', { class: c === '#' ? 'tl-me-ink' : 'tl-me-paper', x: (x + dx) * WALK_PX, y: (y + dy) * WALK_PX, width: (end - x + 1) * WALK_PX, height: WALK_PX }));
          x = end;
        }
      });
      return g;
    }
    function place() {
      if (!node) return;
      const x = from + Math.round(p * Math.max(0, to - from) / WALK_PX) * WALK_PX;
      node.setAttribute('transform', facing < 0 ? `translate(${x + w} ${feet - h}) scale(-1 1)` : `translate(${x} ${feet - h})`);
      node.setAttribute('visibility', shown ? 'visible' : 'hidden');
      const f = p !== goal ? Math.floor(walked / STEP_MS) % poses.length : poses.length - 1;
      poses.forEach((g, i) => g.setAttribute('visibility', i === f ? 'inherit' : 'hidden'));
      if (lid) lid.setAttribute('visibility', shut || asleep ? 'inherit' : 'hidden');
      if (brolly) brolly.setAttribute('visibility', wet ? 'inherit' : 'hidden');
      // No "z" under an umbrella: there is no room, and closed eyes say enough.
      zed.setAttribute('transform', `translate(${x} ${feet - h})`);
      zed.setAttribute('visibility', shown && asleep && !(wet && brolly) ? 'visible' : 'hidden');
    }
    // Standing still: at night, start nodding off. By day, be awake.
    function rest() {
      clearTimeout(dozeTimer);
      dozeTimer = 0;
      if (!night) { if (asleep) { asleep = false; place(); } return; }
      if (eye && shown && !asleep && p === goal) dozeTimer = setTimeout(() => { dozeTimer = 0; asleep = true; place(); }, DOZE_MS);
    }
    function blinkSoon() {
      clearTimeout(blinkTimer);
      if (!eye) return;
      blinkTimer = setTimeout(() => {
        if (shown && !asleep && !shut && !reduceMotion.matches && !document.hidden) {
          shut = true;
          place();
          setTimeout(() => { shut = false; place(); }, BLINK_MS);
        }
        blinkSoon();
      }, 2500 + Math.random() * 3500);
    }
    function tick(now) {
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      walked += dt;
      const step = dt / ms, left = goal - p;
      p = Math.abs(left) <= step ? goal : p + Math.sign(left) * step;
      place();
      if (p !== goal) { raf = requestAnimationFrame(tick); return; }
      raf = 0;
      rest();
    }
    // Set off for `goal` from wherever it is standing (or walking: the stride carries on).
    function head() {
      const walking = raf !== 0;
      cancelAnimationFrame(raf);
      raf = 0;
      if (goal !== p) {
        facing = goal < p ? -1 : 1;
        clearTimeout(dozeTimer);
        dozeTimer = 0;
        asleep = false;
      }
      if (reduceMotion.matches || !(ms > 0)) p = goal;
      if (p === goal) { place(); rest(); return; }
      if (!walking) { walked = 0; last = 0; }
      place();
      raf = requestAnimationFrame(tick);
    }
    return {
      // How much room it needs above the axis, head to toe and whatever it may hold over its head.
      height: h ? h + room : 0,
      // Called by each build: where the axis runs and where its feet go, in the SVG's units.
      mount(layer, x0, x1, y) {
        if (!frames.length) return;
        from = x0; to = x1 - w - reach; feet = y;
        // The whole axis takes this long. Faster across a wide timeline, but never a sprint or a crawl.
        ms = clamp(Math.max(0, to - from) / 160, 2.5, 5) * 1000;
        node = svgEl('g', { class: 'tl-me', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' });
        poses = frames.map(rows => bitmap(rows));
        node.append(...poses);
        // A closed eye: paper over the top half of the eye's pixel, leaving a thin line.
        lid = eye ? svgEl('rect', { class: 'tl-me-paper', x: eye[0] * WALK_PX, y: eye[1] * WALK_PX, width: WALK_PX, height: WALK_PX / 2 }) : null;
        brolly = cover ? bitmap(cover.rows, coverAt[0], coverAt[1]) : null;
        if (lid) node.append(lid);
        if (carried) node.append(bitmap(carried.rows, carried.at[0], carried.at[1]));
        if (brolly) node.append(brolly);
        zed = bitmap(ZED, ZED_AT[0], ZED_AT[1]);
        zed.setAttribute('class', 'tl-me tl-me-zed');
        zed.setAttribute('aria-hidden', 'true');
        layer.append(node, zed);
        place();
      },
      // The opening walk: from the start of the axis to "now".
      walk() {
        if (!frames.length) return;
        if (!shown) blinkSoon();
        shown = true;
        p = 0; goal = 1;
        head();
      },
      // Walk over to stand at `x` on the axis (the SVG's units), at the same pace.
      go(x) {
        if (!frames.length || !shown || to <= from) return;
        goal = clamp((x - w / 2 - from) / (to - from), 0, 1);
        head();
      },
      // What it is like outside where I am: { wet, night }.
      weather(state) {
        if (!frames.length) return;
        const was = night;
        wet = !!(state && state.wet);
        night = !!(state && state.night);
        place();
        if (night !== was) rest();
      },
    };
  }

  function createTimeline(svg, lens) {
    let items = [];          // animated nodes: { node, key, delay }
    let started = null;      // when the first reveal began (performance.now())
    let wantShow = false;    // the home view is visible, so reveal as soon as there is something to show
    let life = null;
    let lastW = 0;
    let stripTimer = 0;
    let goTimer = 0;         // the walker sets off only once the pointer has settled on something
    const seen = new Set();  // keys already revealed once
    const walker = createWalker(SITE.walker, OCCASION && OCCASION.hold);

    const lensK = lens.querySelector('.lens-kicker');
    const lensT = lens.querySelector('.lens-title');
    const lensM = lens.querySelector('.lens-meta');
    const lensL = lens.querySelector('.lens-list');
    const lensMore = lens.querySelector('.lens-more');
    // The habits named under the chart, each one a way into the lens like the chart's own parts.
    const habits = svg.parentElement.querySelector('.tl-habits');
    // What the lens says. `list` is [when, text] rows; `when` may be empty.
    function setLens(info, on = true) {
      const { kicker = '', title = '', meta = '', list = [], more = null } = info;
      lensK.textContent = kicker; lensT.textContent = title; lensM.textContent = meta;
      lensL.replaceChildren(...list.map(([when, text]) => {
        const li = el('li');
        if (when) li.append(el('span', { class: 'when' }, when));
        li.append(el('span', {}, text));
        return li;
      }));
      lensL.hidden = !list.length;
      lensMore.hidden = !more;
      if (more) { lensMore.href = more; lensMore.textContent = life.link; }
      lens.classList.toggle('on', on);
    }
    // At rest, the lens shows the chapter I am in now, so there is something to read without touching anything.
    let restLens = null;
    function resetLens() {
      setLens(restLens || { kicker: 'Up close', title: 'Hover over or tap the timeline.' }, false);
    }
    function clear() {
      clearTimeout(goTimer);
      svg.classList.remove('dim');
      for (const n of [...svg.querySelectorAll('.on, .lit'), ...(habits ? habits.querySelectorAll('.on') : [])]) n.classList.remove('on', 'lit');
      resetLens();
    }
    // `at` is where on the axis this happened, if it has a place in time: the walker goes and stands there.
    function highlight(lit, on, info, at) {
      clear();
      if (lit.length) svg.classList.add('dim');
      for (const n of lit) n.classList.add('lit');
      on.classList.add('on');
      setLens(info);
      if (at != null) goTimer = setTimeout(() => walker.go(at), SETTLE_MS);
    }
    function examine(node, show, label) {
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button'); if (node.tagName !== 'BUTTON') node.addEventListener('keydown', e=>{ if([' ', 'Enter'].includes(e.key)){e.preventDefault();show()} });
      if (label) node.setAttribute('aria-label', label);
      node.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
      node.addEventListener('focus', show);
      node.addEventListener('blur', e => { if (keyboard && !lens.contains(e.relatedTarget)) clear(); });
      node.addEventListener('click', () => {
        show();
        if (matchMedia('(max-width:900px)').matches) {
          const edge = lens.getBoundingClientRect().top - 16;
          const bottom = node.getBoundingClientRect().bottom;
          if (bottom > edge) window.scrollBy(0, bottom - edge);
        }
      });
    }

    /* Reveal */
    function prep(list) {
      for (const { node } of list) { node.classList.remove('tl-in'); node.classList.add('tl-pre'); }
    }
    function run(list) {
      if (!list.length) return;
      if (reduceMotion.matches) { for (const { node } of list) node.classList.remove('tl-pre'); return; }
      void svg.getBoundingClientRect(); // commit the hidden state so the fade has a start
      let longest = 0;
      for (const { node, delay } of list) {
        node.style.setProperty('--d', `${Math.round(delay)}ms`);
        node.classList.add('tl-in');
        node.classList.remove('tl-pre');
        longest = Math.max(longest, delay);
      }
      clearTimeout(stripTimer);
      stripTimer = setTimeout(() => svg.querySelectorAll('.tl-in').forEach(n => n.classList.remove('tl-in')), longest + FADE_MS + 60);
    }
    function start() {
      started = performance.now();
      for (const it of items) seen.add(it.key);
      run(items);
      walker.walk();
    }

    function build(data) {
      life = data;
      const width = Math.round(svg.getBoundingClientRect().width);
      if (!width) return; // hidden; the resize observer builds it once it shows
      lastW = width;
      const G = geometry(width);
      const { X0, X1, TOP, LANE, W } = G;
      svg.replaceChildren();
      items = [];
      restLens = null;
      const tStart = utc(life.start || '2020-01-01').getTime();
      const tEnd = utc(life.end).getTime();
      const xOf = d => Math.round(X0 + clamp((d.getTime() - tStart) / (tEnd - tStart), 0, 1) * (X1 - X0));
      const track = (node, key, delay) => items.push({ node, key, delay });

      const chapters = (life.limbs || [])
        .map(l => ({ ...l, start: utc(l.start), end: l.end === 'now' ? null : utc(l.end) }))
        .sort((a, b) => a.start - b.start);
      const marks = life.marks || [];
      // A habit is a line only once it has a personal best to hold up: a bare line from edge to edge
      // says nothing the sentence under the chart doesn't. Adding a best to a habit gives it its line.
      const allVines = life.vines || [];
      const vines = allVines.filter(v => marks.some(m => m.vine === v.label));
      // Room above the axis for the walker: clear of the last bar, and on narrow screens of the names under it.
      const walkRoom = walker.height ? walker.height + 1 + (G.compact ? 30 : 10) : 0;
      const axisY = TOP + (chapters.length - 1) * LANE + 16 + Math.max(G.AXIS_GAP, walkRoom);
      const vTop = axisY + G.V_GAP;
      const height = vTop + Math.max(0, vines.length - 1) * G.V_STEP + 22;
      svg.setAttribute('viewBox', `0 0 ${W} ${height}`);

      // Pattern tiles
      const defs = svgEl('defs');
      for (const [id, size, rects] of PATTERNS) {
        const p = svgEl('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse' });
        p.append(svgEl('rect', { class: 'pp', width: size, height: size }));
        for (const [x, y, w, h] of rects) p.append(svgEl('rect', { class: 'pk', x, y, width: w, height: h }));
        defs.append(p);
      }
      svg.append(defs);

      const layers = {};
      for (const name of ['grid', 'rows', 'vines', 'marks', 'walker', 'now']) {
        layers[name] = svgEl('g', { class: `layer-${name}` });
        svg.append(layers[name]);
      }

      /* Year gridlines and labels. On narrow screens, every other year. */
      const lastYear = new Date(tEnd).getUTCFullYear();
      for (let yr = new Date(tStart).getUTCFullYear(); yr <= lastYear; yr++) {
        const d = new Date(Date.UTC(yr, 0, 1));
        if (d.getTime() < tStart) continue;
        const x = xOf(d);
        layers.grid.append(svgEl('line', { class: 'tl-grid', x1: x, y1: TOP - 26, x2: x, y2: axisY }));
        {
          layers.grid.append(svgEl('text', { class: 'tl-year', x, y: axisY + 22, 'text-anchor': 'middle' }, String(yr)));
        }
      }
      layers.grid.append(svgEl('line', { class: 'tl-axis', x1: X0, y1: axisY, x2: X1, y2: axisY }));

      /* Chapter rows */
      chapters.forEach((ch, i) => {
        const cy = TOP + i * LANE + 16;
        const xs = xOf(ch.start);
        const xe = ch.end ? xOf(ch.end) : X1;
        const leaves = ch.leaves || [];
        const span = ch.span || '';
        const g = svgEl('g', { class: ch.key==='baidu'?'ch resting':'ch' });
        if (G.compact) g.append(svgEl('rect',{class:'row-paper', x:0,y:cy+6,width:W,height:24,fill:'var(--paper)'}));
        g.append(svgEl('path',{class:'cursor', d:G.compact?`M7 ${cy+10}l6 5-6 5z`:`M12 ${cy-5}l6 5-6 5z`,fill:'currentColor'}));
        const [nameAt, spanAt] = G.compact
          ? [{ x: X0, y: cy + 21 }, { x: X1, y: cy + 21, 'text-anchor': 'end' }]
          : [{ x: X0 - 26, y: cy - 1, 'text-anchor': 'end' }, { x: X0 - 26, y: cy + 15, 'text-anchor': 'end' }];
        const fill = ch.end ? CHAPTER_FILL[i % CHAPTER_FILL.length] : 'tl-p0';
        g.append(
          svgEl('rect', { class: 'tl-hit', x: 0, y: cy - 20, width: W, height: G.compact ? 46 : 42 }),
          svgEl('text', { class: 'ch-name', ...nameAt }, ch.name),
          svgEl('text', { class: 'ch-span', ...spanAt }, span),
          svgEl('rect', { class: 'ch-bar', x: xs, y: cy - 4, width: Math.max(8, xe - xs), height: 8, fill: `url(#${fill})` }));
        layers.rows.append(g);
        track(g, `ch:${ch.key}`, 60 + i * 80);

        // The details are listed in the lens rather than drawn: they have no single day to sit on, and
        // a tick on a time axis would claim one. A detail's dates are left out when they are the chapter's own.
        const info = {
          kicker: ch.end ? `${document.documentElement.lang==='en'?'Internship':'实习'} · ${span}` : `Now · ${span}`, title: ch.title, meta: ch.blurb || '', more: ch.more,
          list: leaves.length > 1 ? leaves.map(l => [l.year && l.year !== span ? l.year : '', l.title]) : [],
        };
        if (ch.key === "baidu" || !restLens) restLens = info; // the open chapter, or else the latest
        examine(g, () => highlight([g], g, info, (xs + xe) / 2),
          `${ch.name}, ${span}. ${ch.blurb || ''}${leaves.length > 1 ? ` Includes ${leaves.map(l => l.title).join(', ')}.` : ''}`);
      });

      /* Habits with a personal best: dashed threads that started before the timeline does */
      const since = `since before ${new Date(tStart).getUTCFullYear()}`;
      const habitInfo = vine => ({ kicker: vine.label, title: vine.title, meta: vine.text || '', more: vine.more });
      const vineAt = {};
      vines.forEach((vine, i) => {
        const y = vTop + i * G.V_STEP;
        const g = svgEl('g', { class: 'tl-vine-g' });
        g.append(
          svgEl('rect', { class: 'tl-hit', x: 0, y: y - (G.compact ? 22 : 12), width: W, height: G.compact ? 28 : 24 }),
          svgEl('line', { class: 'tl-vine-line', x1: X0, y1: y, x2: X1, y2: y, 'stroke-dasharray': HABIT_DASH }),
          // A small arrowhead at the left: the habit runs back past 2020.
          svgEl('path', { class: 'tl-vine-tail', d: `M${X0 - 6} ${y}l5 -4v8z` }),
          svgEl('text', G.compact ? { class: 'tl-vine-label', x: X0, y: y - 8 }
            : { class: 'tl-vine-label', x: X0 - 26, y: y + 4, 'text-anchor': 'end' }, vine.label));
        layers.vines.append(g);
        vineAt[vine.label] = { y, g };
        track(g, `vine:${vine.label}`, 300 + i * 60);
        examine(g, () => highlight([g, ...(g._marks || [])], g, habitInfo(vine)), `${vine.title} · ${vine.text}`);
      });

      /* Personal bests, pinned to their habit on the day */
      marks.forEach((mark, i) => {
        const vine = vineAt[mark.vine];
        if (!vine) return;
        const date = utc(mark.date);
        const x = xOf(date), y = vine.y;
        const g = svgEl('g', { class: 'tl-mark-g' });
        g.append(
          svgEl('rect', { class: 'tl-hit', x: x - 12, y: y - 12, width: 24, height: 24 }),
          svgEl('rect', { class: 'tl-mark', x: x - 5, y: y - 5, width: 10, height: 10 }),
          svgEl('rect', { class: 'tl-mark-dot', x: x - 1, y: y - 1, width: 2, height: 2 }));
        layers.marks.append(g);
        (vine.g._marks ||= []).push(g);
        track(g, `mark:${mark.vine}:${mark.date}`, 520 + i * 60);
        const when = mark.label;
        const info = { kicker: mark.label, more: mark.more, title: mark.title, meta: mark.text || '' };
        examine(g, () => highlight([vine.g, g], g, info, x), `${when} · ${mark.title} · ${mark.text || ''}`);
      });

      /* Every habit, line or not, named in one sentence under the chart */
      if (habits) {
        habits.hidden = !allVines.length;
        const words = allVines.map(vine => {
          const info = habitInfo(vine);
          const b = el('button', { type: 'button', class: 'tl-habit' }, vine.label);
          const drawn = vineAt[vine.label];
          examine(b, () => {
            if (drawn) highlight([drawn.g, ...(drawn.g._marks || [])], drawn.g, info); else highlight([], b, info);
            b.classList.add('on');
          });
          return b;
        });
        // Each word keeps its comma, so a line never starts with one.
        habits.replaceChildren(life.prompt);
        words.forEach((b, i) => {
          const w = el('span', { class: 'nowrap' });
          w.append(b, i < words.length - 1 ? '  /' : '');
          habits.append(...(i ? [' ', w] : [w]));
        });
      }
      clear();

      /* "Now" at the end of the axis: a blinking cursor */
      const nowG = svgEl('g', { class: 'tl-now', 'aria-hidden': 'true' });
      nowG.append(
        svgEl('line', { class: 'tl-today-line', x1: X1, y1: TOP - 26, x2: X1, y2: axisY }),
        svgEl('rect', { class: 'tl-now-cur', x: X1 - 3, y: axisY - 12, width: 6, height: 11 }),
        svgEl('text', { class: 'tl-now-label', x: X1, y: TOP - 32, 'text-anchor': 'end' }, '2026.12'));
      layers.now.append(nowG);
      track(nowG, 'now', 600);

      // The walker's feet on the axis (2 px thick, centred on axisY); it stops a step short of the cursor.
      walker.mount(layers.walker, X0, X1 - 3 - 4, axisY - 1);

      // Before the first reveal everything waits hidden. After it, only what is new
      // (or still mid-fade) animates; a rebuild never replays what is already on screen.
      if (started === null) { prep(items); if (wantShow) start(); return; }
      const t = performance.now();
      const fresh = items
        .filter(it => !seen.has(it.key) || started + it.delay + FADE_MS > t)
        .map(it => ({ ...it, delay: Math.max(0, started + it.delay - t) }));
      for (const it of items) seen.add(it.key);
      prep(fresh);
      run(fresh);
    }

    /* Wiring that survives rebuilds */
    let keyboard = false;
    document.addEventListener('keydown', () => {keyboard=true},true);
    document.addEventListener('pointerdown',()=>{keyboard=false},true);
    const zone = [svg.parentElement];
    const offTimeline = n => !zone.some(z => z.contains(n));
    for (const z of zone) {
      z.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && offTimeline(e.relatedTarget)) clear(); });
    }
    lensMore.addEventListener('blur', e => { if (keyboard && offTimeline(e.relatedTarget)) clear(); });
    for (const z of [svg, habits].filter(Boolean)) {
      z.addEventListener('keydown', e => {
        if (e.key === 'Escape') { clear(); document.activeElement?.blur?.(); }
      });
    }
    lens.querySelector('.lens-close')?.addEventListener('click', clear);
    document.addEventListener('pointerdown', e => {
      if (lens.classList.contains('on') && offTimeline(e.target)) clear();
    });
    let pending = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        const w = Math.round(svg.getBoundingClientRect().width);
        if (life && w && Math.abs(w - lastW) >= 2) build(life);
      });
    }).observe(svg);

    return {
      build,
      reset: clear,
      show() {
        wantShow = true;
        if (started === null && items.length) start();
      },
      // What it is like outside where I am, for the walker: { wet, night }.
      weather(state) { walker.weather(state); },
    };
  }
  const ICONS = {
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
    x: '<span aria-hidden="true">𝕏</span>',
    email: pixelIcon([
      '##########',
      '##......##',
      '#.#....#.#',
      '#..#..#..#',
      '#...##...#',
      '#........#',
      '##########',
    ]),
    moon: pixelIcon([
      '..####..',
      '.##.....',
      '##......',
      '##......',
      '##......',
      '##.....#',
      '.##..##.',
      '..####..',
    ]),
    sun: pixelIcon([
      '....#....',
      '.#.....#.',
      '...###...',
      '..#####..',
      '#.#####.#',
      '..#####..',
      '...###...',
      '.#.....#.',
      '....#....',
    ]),
  };
window.icons=ICONS; window.createTimeline=createTimeline;})();