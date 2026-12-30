/* My Rough Page: pictures of theory chapters (sitegen/short_theory.py), loaded before short.js on their short pages only.
   ShortTheory(el) takes a picture over when its type is known. Every sentence comes from the page (template.pv-lines, by key);
   this file only shows it. Without this file everything in a picture is open and readable. */
(function () {
  'use strict';
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }
  function show(el, yes) { if (el) { if (yes) el.removeAttribute('hidden'); else el.setAttribute('hidden', ''); } }
  function num(e) { return +e.getAttribute('data-n'); }
  var NS = 'http://www.w3.org/2000/svg';

  var TYPES = { diagram: diagram, chain: chain, sort: sort, timeline: openAny, bars: openAny, 'atom-count': atomCount, existing: existing };

  window.ShortTheory = function (el) {
    var type = el.getAttribute('data-pv'); if (!TYPES[type]) return false;
    var ctl = $('.pv-ctl', el); if (ctl) ctl.appendChild($('template', ctl).content.cloneNode(true));
    $$('[data-btn]', el).forEach(function (d) {              // a place of the still becomes a button only when it works
      var b = document.createElement('button');
      b.type = 'button'; b.className = d.className; b.innerHTML = d.innerHTML; b.setAttribute('data-btn', d.getAttribute('data-btn'));
      d.parentNode.replaceChild(b, d);
    });
    tall(el);
    el._pv = TYPES[type](el, JSON.parse(el.getAttribute('data-cfg')), talk(el));
    if (type !== 'existing') show($('.pv-nojs', el), false);
    return true;
  };

  /* ------------------------------------------------ a tall picture on a phone: closed until it is wanted (short-theory.css) */
  function tall(el) {
    var b = $('.dg-open', el); if (!b) return;
    function open(yes) {
      el.classList.toggle('is-shut', !yes); b.setAttribute('aria-expanded', yes ? 'true' : 'false');
      $('b', b).textContent = yes ? 'Close the picture' : 'See the picture';
      window.dispatchEvent(new Event('resize'));             // rings and trainers measure themselves
    }
    show(b, true);
    on(b, 'click', function () { open(el.classList.contains('is-shut')); });
    document.addEventListener('click', function (e) { if (e.target.closest('.sp-see')) open(true); }, true);   // before short.js scrolls to it
  }

  /* ------------------------------------------------ the state line and its spoken twin */
  function talk(el) {
    var lines = {}, box = $('.th-line', el), timer, live = $('.sl-sr[aria-live]', el), again = $('.pv-again', el);
    $$('p[data-k]', $('.pv-lines', el).content).forEach(function (p) { lines[p.getAttribute('data-k')] = p; });
    var msg = $('.pv-msg', el), word = $('.pv-word', el), more = $('.th-more', el);
    function say(k) { return lines[k].getAttribute('data-say'); }
    return {
      again: again,
      has: function (k) { return !!lines[k]; },
      /* keys: one or two lines; "found" is green with its word. The second line stands below the first */
      put: function (keys, quiet) {
        keys = [].concat(keys); var a = lines[keys[0]], b = keys[1] && lines[keys[1]], hit = keys.indexOf('found') >= 0;
        show(box, !!a);
        if (!a) { clearTimeout(timer); live.textContent = msg.innerHTML = more.innerHTML = ''; show(more, false); show(word, false); box.classList.remove('is-hit'); box.setAttribute('data-kind', ''); return; }
        msg.innerHTML = a.innerHTML; more.innerHTML = b ? b.innerHTML : ''; show(more, !!b);
        show(word, keys[0] === 'found'); box.classList.toggle('is-hit', hit);
        box.setAttribute('data-kind', hit ? 'hit' : a.getAttribute('data-kind') || '');
        clearTimeout(timer);
        if (!quiet) timer = setTimeout(function () { live.textContent = keys.map(say).join(' '); }, 500);
      },
      quiet: function () { clearTimeout(timer); live.textContent = ''; }
    };
  }
  function ring(items, n) { items.forEach(function (x) { x.classList.toggle('is-ring', num(x) === n); }); }

  /* ------------------------------------------------ diagram: rings round labels of the drawing */
  function diagram(el, cfg, t) {
    var svg = $('.dg-art svg', el), now = [], big = $('.dg-big', el), check = $('.dg-check', el);
    function make(tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); parent.appendChild(e); return e; }
    function box(e) {                                       // in units of the drawing, whatever groups e stands in
      var r = e.getBoundingClientRect(); if (!r.width && !r.height) return null;
      var m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint(), q = svg.createSVGPoint();
      p.x = r.left; p.y = r.top; q.x = r.right; q.y = r.bottom; p = p.matrixTransform(m); q = q.matrixTransform(m);
      return { x: p.x, y: p.y, r: q.x, b: q.y };
    }
    function inside(a, b) { return a.x >= b.x - 1 && a.r <= b.r + 1 && a.y >= b.y - 1 && a.b <= b.b + 1; }
    function around(texts) {
      var u = null, vb = svg.viewBox.baseVal, best = null;
      texts.map(box).forEach(function (b) { if (b) u = u ? { x: Math.min(u.x, b.x), y: Math.min(u.y, b.y), r: Math.max(u.r, b.r), b: Math.max(u.b, b.b) } : b; });
      if (!u) return null;
      $$('rect', svg).forEach(function (r) {                // the heading of a box: ring the whole box
        var b = box(r); if (!b || !inside(u, b)) return;
        var s = (b.r - b.x) * (b.b - b.y); if (s > vb.width * vb.height * 0.4 || best && best.s <= s) return;
        var first = $$('text', svg).map(function (e) { return { e: e, b: box(e) }; }).filter(function (x) { return x.b && inside(x.b, b); })
          .sort(function (x, y) { return x.b.y - y.b.y; })[0];
        best = { s: s, b: b, head: first && texts.indexOf(first.e) >= 0 };
      });
      if (best && best.head) return { x: best.b.x, y: best.b.y, r: best.b.r, b: best.b.b };
      var o = { x: u.x - 5, y: u.y - 2, r: u.r + 5, b: u.b + 2 }, h = box(texts.filter(box)[0]), lh = (h.b - h.y) * 0.2;
      $$('text', svg).forEach(function (e) {                // a line close above or below: the ring runs between the two lines
        var n = texts.indexOf(e) < 0 && !e.closest('.dg-rings') && box(e); if (!n || n.r < o.x || n.x > o.r) return;
        var nh = (n.b - n.y) * 0.2, mid = (n.y + n.b) / 2;
        if (mid < u.y + lh) o.y = Math.max(o.y, (n.b - nh + u.y + lh) / 2); else if (mid > u.b - lh) o.b = Math.min(o.b, (n.y + nh + u.b - lh) / 2);
      });
      return o;
    }
    function draw() {
      var g = $('.dg-rings', svg), vb = svg.viewBox.baseVal; if (g) g.remove();
      if (!now.length || !svg.getBoundingClientRect().width) return;
      g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'dg-rings');
      var words = $$('text', svg).map(box).filter(Boolean);
      var shapes = now.map(function (name) {
        var mine = $$('[data-lb~="' + name + '"]', svg), b = around(mine); if (!b) return null;
        b.dark = /on-dark/.test(mine[0].getAttribute('fill'));
        b.x = Math.max(vb.x + 1.5, b.x); b.y = Math.max(vb.y + 1.5, b.y); b.r = Math.min(vb.x + vb.width - 1.5, b.r); b.b = Math.min(vb.y + vb.height - 1.5, b.b);
        b.dots = $$('[data-ptr="' + name + '"]', svg).map(box).filter(Boolean); return b;
      });
      svg.appendChild(g);
      shapes.forEach(function (b, i) {
        if (!b) return;
        (b.dark ? ['dg-halo', 'dg-ring'] : ['dg-ring']).forEach(function (c) {
          make('rect', { 'class': c, x: b.x, y: b.y, width: b.r - b.x, height: b.b - b.y, rx: 8 }, g);
          b.dots.forEach(function (d) { make('circle', { 'class': c, cx: (d.x + d.r) / 2, cy: (d.y + d.b) / 2, r: 6 }, g); });
        });
        if (shapes.length > 1) {
          // the number sits on the corner that covers the fewest words, and inside the drawing
          var best = [[b.x - 3, b.y - 3], [b.r + 3, b.y - 3], [b.x - 3, b.b + 3], [b.r + 3, b.b + 3], [b.x - 8, (b.y + b.b) / 2], [b.r + 8, (b.y + b.b) / 2]].map(function (c, n) {
            var x = Math.max(vb.x + 9.5, Math.min(vb.x + vb.width - 9.5, c[0])), y = Math.max(vb.y + 9.5, Math.min(vb.y + vb.height - 9.5, c[1])), over = n / 10;
            words.forEach(function (w) { over += Math.max(0, Math.min(x + 9, w.r) - Math.max(x - 9, w.x)) * Math.max(0, Math.min(y + 8, w.b - 2) - Math.max(y - 8, w.y + 2)); });
            return { x: x, y: y, over: over };
          }).sort(function (p, q) { return p.over - q.over; })[0], x = best.x, y = best.y;
          make('circle', { 'class': 'dg-no', cx: x, cy: y, r: 9 }, g);
          make('text', { 'class': 'dg-nt', x: x, y: y + 4.4, 'text-anchor': 'middle' }, g).textContent = i + 1;
        }
      });
    }
    function put(key, names, quiet) { now = names; draw(); t.put(key, quiet); }
    function hide(quiet) {
      if (check) { check.setAttribute('aria-pressed', 'false'); $('span', check).textContent = 'Check'; }
      put('start', [], quiet);
    }
    on(check, 'click', function () {
      if (check.getAttribute('aria-pressed') === 'true') return hide(true);
      check.setAttribute('aria-pressed', 'true'); $('span', check).textContent = 'Hide'; put('found', cfg.show);
    });
    /* words too small to read: the same drawing, as large as is needed, in a box that scrolls */
    function smallest() {
      var k = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width, m = 99;
      $$('text', svg).forEach(function (e) { if (e.getBoundingClientRect().width && !e.closest('.dg-rings')) m = Math.min(m, parseFloat(getComputedStyle(e).fontSize)); });
      return { k: k, px: m * k, units: m };
    }
    function fit() { draw(); if (svg.getBoundingClientRect().width) show(big, smallest().px < 12.5); }
    on(big, 'click', function () {
      var d = document.createElement('dialog'), s = smallest();
      d.className = 'dg-dlg'; d.setAttribute('aria-label', 'Bigger picture');
      d.innerHTML = '<button type="button" class="btn btn--primary">Close</button><div class="dg-scroll" tabindex="0"></div>';
      var c = svg.cloneNode(true); c.style.width = Math.ceil(svg.viewBox.baseVal.width * Math.max(s.k, 17 / s.units)) + 'px';
      $$('[id]', c).forEach(function (e) { if (!e.closest('defs')) e.removeAttribute('id'); });
      $('.dg-scroll', d).appendChild(c); el.appendChild(d);
      on($('button', d), 'click', function () { d.close(); });
      on(d, 'close', function () { d.remove(); big.focus(); });
      d.showModal();
    });
    on(window, 'resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe($('.dg-art', el));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    hide(true);
    return {
      effect: function (f) { if (f === '-') put('start', []); else put(f, cfg.rings[f]); },
      answer: function () { put('found', []); },
      start: function () { hide(true); t.quiet(); }
    };
  }

  /* ------------------------------------------------ chain: the next link opens only after the one before it */
  function chain(el, cfg, t) {
    var li = $$('.ch-link', el), b = $$('.ch-head', el), k = 1;
    function line(n) { return n === cfg.n ? 'found' : '' + n; }
    function paint(keys, quiet) {
      li.forEach(function (x, i) {
        x.classList.toggle('is-open', i < k); x.classList.toggle('is-next', i === k);
        b[i].setAttribute('aria-expanded', i < k ? 'true' : 'false');
      });
      show(t.again, k > 1); t.put(keys || line(k), quiet);
    }
    b.forEach(function (x, i) {
      on(x, 'click', function () {
        ring(li, 0);
        if (i === k) { k++; paint(); } else if (i > k) t.put('l' + (k + 1));
      });
    });
    on(t.again, 'click', function () { ring(li, 0); k = 1; paint(null); b[1].focus({ preventScroll: true }); });
    paint(null, true);
    return {
      effect: function (f) { k = Math.max(k, +f); ring(li, +f); paint(); },
      start: function () { ring(li, 0); k = 1; paint(null, true); t.quiet(); }
    };
  }

  /* ------------------------------------------------ timeline and bars: open in any order */
  function openAny(el, cfg, t) {
    var li = $$('[data-n]', el), b = $$('[data-btn]', el), seen = {};
    function paint() {
      li.forEach(function (x, i) { x.classList.toggle('is-open', !!seen[i + 1]); b[i].setAttribute('aria-expanded', seen[i + 1] ? 'true' : 'false'); });
      show(t.again, Object.keys(seen).length > 0);
    }
    function open(n) { seen[n] = 1; paint(); t.put(Object.keys(seen).length === cfg.n ? ['' + n, 'found'] : '' + n); }
    function reset(quiet) { seen = {}; ring(li, 0); paint(); t.put('start', quiet); }
    b.forEach(function (x, i) { on(x, 'click', function () { ring(li, 0); open(i + 1); }); });
    on(t.again, 'click', function () { reset(); b[0].focus({ preventScroll: true }); });
    reset(true);
    return { effect: function (f) { ring(li, +f); open(+f); }, start: function () { reset(true); t.quiet(); } };
  }

  /* ------------------------------------------------ sort: one card at a time, one button for each group */
  function sort(el, cfg, t) {
    var li = $$('.so-in', el), desk = $('.so-desk', el), card = $('.so-card', el), count = $('.so-count', el), btn = $$('.so-btns button', el), boxes = $$('.so-box ul', el), left;
    function item(n) { return li.filter(function (x) { return num(x) === n; })[0]; }
    function paint() {
      li.forEach(function (x) { show(x, left.indexOf(num(x)) < 0); });
      $$('.so-box', el).forEach(function (x) { x.classList.toggle('is-empty', !$('.so-in:not([hidden])', x)); });
      show(desk, left.length > 0); show(t.again, left.length < cfg.cards.length);
      if (left.length) { card.textContent = cfg.cards[left[0] - 1][0]; count.textContent = 'Card ' + (cfg.cards.length - left.length + 1) + ' of ' + cfg.cards.length; }
    }
    function place(n) { left = left.filter(function (x) { return x !== n; }); boxes[cfg.cards[n - 1][1]].appendChild(item(n)); paint(); }
    function reset(quiet) { left = cfg.cards.map(function (c, i) { return i + 1; }); left.forEach(function (n) { boxes[cfg.cards[n - 1][1]].appendChild(item(n)); }); ring(li, 0); paint(); t.put('start', quiet); }
    btn.forEach(function (x) {
      on(x, 'click', function () {
        var n = left[0]; ring(li, 0);
        if (+x.getAttribute('data-g') !== cfg.cards[n - 1][1]) return t.put('w');
        place(n); t.put(left.length ? 'r' + n : ['r' + n, 'found']);
        if (!left.length) t.again.focus({ preventScroll: true });
      });
    });
    on(t.again, 'click', function () { reset(); btn[0].focus({ preventScroll: true }); });
    reset(true);
    return {
      effect: function (f) { var n = +f; if (left.indexOf(n) >= 0) place(n); ring(li, n); t.put(left.length ? 's' + n : ['s' + n, 'found']); },
      start: function () { reset(true); t.quiet(); }
    };
  }

  /* ------------------------------------------------ atom-count: numbers in front, counted at once in the table */
  function atomCount(el, cfg, t) {
    var box = $$('.ac-task', el), tabs = $$('.ac-tabs button', el), now = 0, ns, solved;
    function fresh() { ns = cfg.tasks.map(function (k) { return k.good.map(function () { return 1; }); }); solved = cfg.tasks.map(function () { return false; }); now = 0; }
    function sums(k) {
      var c = cfg.tasks[k], out = c.at[0].map(function () { return [0, 0]; });
      ns[k].forEach(function (n, i) { c.at[i].forEach(function (a, r) { out[r][i < c.cut ? 0 : 1] += n * a; }); });
      return out;
    }
    function same(k) { return ns[k].join() === cfg.tasks[k].good.join(); }
    function key(k) {
      var mask = 0; sums(k).forEach(function (s, r) { if (s[0] !== s[1]) mask |= 1 << r; });
      return mask ? 'n' + (k + 1) + '-' + mask : same(k) ? 't' + (k + 1) : 'm' + (k + 1);
    }
    function paint() {
      box.forEach(function (b, k) {
        show(b, k === now);
        $$('.ac-f', b).forEach(function (f, i) {
          var n = ns[k][i]; $('.ac-n', f).textContent = n; f.classList.toggle('is-one', n === 1);
          $$('.ac-b', f).forEach(function (x) { x.setAttribute('aria-disabled', (n === 1 && x.getAttribute('data-d') < 0) || (n === 9 && x.getAttribute('data-d') > 0) ? 'true' : 'false'); });
        });
        sums(k).forEach(function (s, r) {
          var tr = $('tr[data-r="' + r + '"]', b), eq = s[0] === s[1];
          $('.ac-l', tr).textContent = s[0]; $('.ac-r', tr).textContent = s[1]; tr.className = eq ? 'is-eq' : '';
          show($('.ac-yes', tr), eq); show($('.ac-no', tr), !eq);
        });
      });
      tabs.forEach(function (x, k) { x.setAttribute('aria-pressed', k === now ? 'true' : 'false'); show($('.ac-done', x), solved[k]); });
      show(t.again, solved.some(Boolean) || ns.some(function (a) { return a.join('').replace(/1/g, '') !== ''; }));
    }
    function say(quiet) {
      if (key(now)[0] === 't') solved[now] = true;
      paint();
      var all = solved.every(Boolean), k = key(now);
      t.put(k[0] === 't' && all ? (cfg.tasks.length > 1 ? [k, 'found'] : 'found') : k, quiet);
    }
    function reset(quiet) { fresh(); paint(); t.put('start', quiet); }
    $$('.ac-b', el).forEach(function (x) { show(x, true); });
    box.forEach(function (b, k) {
      $$('.ac-b', b).forEach(function (x) {
        on(x, 'click', function () {
          var i = +x.parentNode.getAttribute('data-i'), n = ns[k][i] + +x.getAttribute('data-d');
          if (n < 1 || n > 9) return;
          ns[k][i] = n; say();
        });
      });
    });
    tabs.forEach(function (x, k) { on(x, 'click', function () { now = k; say(); }); });
    on(t.again, 'click', function () { reset(); $('.ac-task:not([hidden]) .ac-b[data-d="1"]', el).focus({ preventScroll: true }); });
    reset(true);
    return {
      effect: function (f) { now = +f - 1; ns[now] = cfg.tasks[now].good.slice(); say(); },
      start: function () { reset(true); t.quiet(); }
    };
  }

  /* ------------------------------------------------ existing: site.js runs the piece; here only the mode it opens in */
  function existing(el, cfg) {
    if (cfg.mode) $$('.fig button', el).some(function (b) { if (b.textContent.trim().toLowerCase() !== cfg.mode.toLowerCase()) return false; if (b.getAttribute('aria-pressed') !== 'true' && b.getAttribute('aria-selected') !== 'true') b.click(); return true; });
    return { effect: function () { }, start: function () { } };
  }
})();
