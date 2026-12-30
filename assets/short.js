/* My Rough Page: the short layer (sitegen/short.py). Loaded in <head> on topic pages with a short lesson and on question
   pages, after site.js. Nothing is stored. Without this file both layers, every step and a still of each picture show. */
(function () {
  'use strict';
  var root = document.documentElement;
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }
  function show(el, yes) { if (el) { if (yes) el.removeAttribute('hidden'); else el.setAttribute('hidden', ''); } }
  function still() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function goTo(el, block) { if (el) el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: block || 'start' }); }
  function hash() { return decodeURIComponent(location.hash.slice(1)); }

  /* ------------------------------------------------ which layer: a plain address opens the short lesson,
     an anchor of the full lesson opens the full one. Decided before the first paint. */
  function wanted() { var h = hash(); return !h || h === 'main' || h === 'pic' || /^(short|sl-)/.test(h) ? 'short' : 'full'; }
  root.classList.add('js-short');
  root.setAttribute('data-layer', wanted());

  function initLayers() {
    var sw = $('.sl-switch'); if (!sw) return;
    var links = $$('a', sw);
    var slots = $$('.sl-slot[data-card]').map(function (s) {
      var card = document.getElementById(s.getAttribute('data-card')), home = document.createComment('quick check');
      card.parentNode.insertBefore(home, card);
      return { slot: s, card: card, home: home };
    });
    function set(l) {
      root.setAttribute('data-layer', l);
      links.forEach(function (a) { if (a.getAttribute('data-layer') === l) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      // one ID, one element: the check itself moves to the layer that is open, with the answer given so far
      slots.forEach(function (s) {
        if (l === 'short') s.slot.appendChild(s.card); else s.home.parentNode.insertBefore(s.card, s.home);
      });
      window.dispatchEvent(new Event('resize'));       // boxes and drawings that measure themselves
    }
    links.forEach(function (a) {
      on(a, 'click', function (e) {
        var l = a.getAttribute('data-layer');
        e.preventDefault(); set(l);
        try { history.replaceState(null, '', l === 'full' ? '#full' : location.pathname + location.search); } catch (x) { /* file: in some browsers */ }
      });
    });
    on(window, 'hashchange', function () {
      var l = wanted(), h = hash(), t = h && document.getElementById(h);
      if (h && !t) return;
      if (l !== root.getAttribute('data-layer')) { set(l); if (t) t.scrollIntoView(); }
    });
    if (hash() && !document.getElementById(hash())) root.setAttribute('data-layer', 'short');
    set(root.getAttribute('data-layer'));
  }

  /* ------------------------------------------------ idea cards: a strip that is swiped or stepped */
  function initIdeas() {
    $$('.ics').forEach(function (l) {
      var items = $$('.ic', l), nav = $('.ic-nav', l.parentNode), pos = $('.ic-pos', nav), b = $$('.ic-b', nav), cur = 0, t;
      show(nav, true);
      l.setAttribute('tabindex', '0');
      function left(i) { return items[i].offsetLeft - items[0].offsetLeft; }
      function paint() {
        pos.textContent = (cur + 1) + ' of ' + items.length;
        b[0].disabled = cur === 0; b[1].disabled = cur === items.length - 1;
      }
      function go(i) { cur = Math.max(0, Math.min(items.length - 1, i)); paint(); l.scrollTo({ left: left(cur), behavior: still() ? 'auto' : 'smooth' }); }
      b.forEach(function (x) { on(x, 'click', function () { go(cur + (+x.getAttribute('data-d'))); }); });
      on(l, 'keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); go(cur + d); }
      });
      on(l, 'scroll', function () {
        clearTimeout(t); t = setTimeout(function () {
          var best = 0, x = l.scrollLeft, end = l.scrollWidth - l.clientWidth;
          items.forEach(function (it, i) { if (Math.abs(left(i) - x) < Math.abs(left(best) - x)) best = i; });
          if (end > 4 && x >= end - 2) best = items.length - 1;
          if (best !== cur) { cur = best; paint(); }
        }, 120);
      });
      paint();
    });
  }

  /* ------------------------------------------------ pictures */
  function Pic(el) {
    var type = el.getAttribute('data-pv'), cfg = JSON.parse(el.getAttribute('data-cfg'));
    var msg = $('.pv-msg', el), word = $('.pv-word', el), line = $('.pv-line', el), live = $('.sl-sr[aria-live]', el), timer;
    var ctl = $('.pv-ctl', el); ctl.appendChild($('template', ctl).content.cloneNode(true));
    var stops = $$('p', $('.pv-lines', el).content), vals = $$('i', $('.pv-lines', el).content);
    function flag(n) { el.classList.add('s-' + n); }
    function put(html, say, hit, quiet) {
      msg.innerHTML = html; show(word, hit); line.classList.toggle('is-hit', !!hit);
      clearTimeout(timer);
      if (!quiet) timer = setTimeout(function () { live.textContent = (hit ? word.textContent.trim() + '. ' : '') + say; }, 500);
    }
    var api = { flag: flag, put: put, quiet: function () { clearTimeout(timer); live.textContent = ''; } };
    function glide(fn) {                                  // moves made by a step take at most 0.4 s
      if (still()) return fn();
      el.classList.add('is-auto'); fn(); setTimeout(function () { el.classList.remove('is-auto'); }, 420);
    }

    /* ---- what a state shows: the marks are listed in short_base.py (class Pic) */
    var parts = {}, keys = cfg.k || [], sets = {};
    function each(name, fn) {                             // elements with data-<name>="1 4 7", read once
      (sets[name] = sets[name] || $$('[data-' + name + ']', el).map(function (e) { return { el: e, on: e.getAttribute('data-' + name).split(' ') }; })).forEach(function (x) { fn(x.el, x.on); });
    }
    function has(o, k) { return k.charAt(0) === '!' ? !o[k.slice(1)] : !!o[k]; }        // "!2" = not yet 2
    function mx(t) {                                      // small maths, as mx() in short_base.py
      return ('' + t).replace(/-/g, '−').replace(/[a-z]/g, '<span class="katex"><span class="mathnormal">$&</span></span>').replace('²', '<sup>2</sup>').replace('³', '<sup>3</sup>');
    }
    keys.forEach(function (k) {
      var d = k.split('.');
      parts[k] = k.charAt(1) === ':' ? $('[data-' + k.charAt(0) + '="' + k.slice(2) + '"]', el) : $('[data-g="' + d[0] + '"]', el);
    });
    function view(i, prev) {
      keys.forEach(function (k, n) {
        var v = cfg.f[i][n];
        if (k.charAt(1) !== ':') parts[k].setAttribute(k.split('.')[1], v);
        else if (k.charAt(0) === 'h') parts[k].innerHTML = mx(v); else parts[k].textContent = v;
      });
      each('s', function (e, on) { show(e, on.indexOf('' + i) >= 0); });
      each('p', function (e, on) { show(e, prev !== null && prev !== i && on.indexOf('' + prev) >= 0); });
    }

    /* ---- one slider or two (then a stop is first * number of stops + second) */
    function slider(rules) {
      var rs = $$('input[type=range]', ctl), outs = $$('.pv-val', ctl), step = $$('.pv-step', ctl), svg = $('.pv-art > svg', el);
      var dims = rs.map(function (r) { return +r.max + 1; }), cur = cfg.start, seen = {}, more = $('.pv-more', el);
      function real(i) { return cfg.alias && cfg.alias[i] !== undefined ? cfg.alias[i] : i; }       // a state that only a step shows stands at one of the stops
      function at(i, j) { i = real(i); return dims.length < 2 ? i : j ? i % dims[1] : Math.floor(i / dims[1]); }
      function visits(i, quiet) {                         // the found sentence comes below once enough different stops were seen
        if (real(i) === i) seen[i] = 1;
        each('v', function (e, on) { show(e, has(seen, on[0])); });
        if (!more) return '';
        var done = cfg.must ? cfg.must.every(function (k) { return seen[k]; }) : Object.keys(seen).filter(function (k) { return k !== 'said'; }).length >= cfg.visit, first = done && !seen.said;
        if (done) seen.said = 1;
        each('done', function (e) { show(e, done); });
        show(more, done);
        return first ? ' ' + $('.pv-word', more).textContent.trim() + '. ' + el._found : '';
      }
      function draw(i, prev, quiet) {
        cur = i; view(i, prev);
        rs.forEach(function (r, j) {
          var n = at(i, j); r.value = n;
          outs[j].innerHTML = cfg.lab ? cfg.lab[n] : vals[i].innerHTML;
          r.setAttribute('aria-valuetext', cfg.lab ? cfg.lab[n].replace('−', 'minus ') : stops[i].getAttribute('data-vt'));
          step[2 * j].disabled = n === 0; step[2 * j + 1].disabled = n === dims[j] - 1;
        });
        var s = rules(i, prev, seen);
        if (cfg.all) {                                    // several places, in any order: once all were seen, each of them says the found sentence
          seen[i] = 1; var full = cfg.all.every(function (k) { return seen[k]; });
          each('done', function (e) { show(e, full); });
          if (full && cfg.all.indexOf(i) >= 0) s = foundLine();
        }
        put(s.html, s.say + visits(i), s.hit, quiet);
      }
      function move(i, j) {
        i = Math.max(0, Math.min(dims[j || 0] - 1, i));
        if (dims.length > 1) i = j ? cur - at(cur, 1) + i : i * dims[1] + at(cur, 1);
        if (i !== cur) draw(i, cur);
      }
      rs.forEach(function (r, j) {
        on(r, 'input', function () { move(+r.value, j); });
        [step[2 * j], step[2 * j + 1]].forEach(function (b) {
          on(b, 'click', function () { move(at(cur, j) + (+b.getAttribute('data-d')), j); if (b.disabled) r.focus(); });
        });
      });
      if (cfg.drag && svg) {                              // an extra: drag in the picture
        var follow = function (e) {
          var q = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / q.width, x = (e.clientX - q.left) * k, best = 0;
          if (!held) scale = cfg.drag2 && (e.clientY - q.top) * k > cfg.dragy ? cfg.drag2 : cfg.drag;    // the graph has its own scale
          scale.forEach(function (d, i) { if (Math.abs(d - x) < Math.abs(scale[best] - x)) best = i; });
          move(best);
        }, held = false, scale;
        svg.classList.add('is-drag');
        on(svg, 'pointerdown', function (e) { follow(e); held = true; try { svg.setPointerCapture(e.pointerId); } catch (x) { } });
        on(svg, 'pointermove', function (e) { if (held) follow(e); });
        ['pointerup', 'pointercancel'].forEach(function (n) { on(svg, n, function () { held = false; }); });
      }
      api.go = function (i) {
        if (i === 'here') { draw(cur, cur, true); var f = foundLine(); put(f.html, f.say, true, true); return; }
        var how = ('' + i).split(',');                    // "4,all": the places of cfg.must count as visited; "4,every": all stops
        if (how[1]) { (how[1] === 'all' ? cfg.must : stops.map(function (s, k) { return k; })).forEach(function (k) { if (real(k) === k) seen[k] = 1; }); i = how[0]; }
        if (i === 'all') { stops.forEach(function (s, k) { seen[k] = 1; }); i = cur; }
        draw(+i, cur, true);
      };
      api.reset = function () { seen = {}; draw(cfg.start, null, true); };
      draw(cfg.start, null, true);
    }

    /* ---- taps: buttons (data-i) of the control, and the same places in the drawing */
    function taps(pick, reset) {
      $$('.pv-art span[data-i]', el).forEach(function (s) {        // a cell of the drawing is a button only when it works
        var b = document.createElement('button');
        b.type = 'button'; b.className = s.className; b.innerHTML = s.innerHTML; b.style.cssText = s.style.cssText;
        if (s.hasAttribute('data-press')) b.setAttribute('aria-pressed', 'false');
        b.setAttribute('data-i', s.getAttribute('data-i')); b.setAttribute('aria-label', s.getAttribute('data-say'));
        s.parentNode.replaceChild(b, s);
      });
      var all = $$('[data-i]', el), b = all.filter(function (x) { return x.tagName === 'BUTTON'; }), again = $('.pv-again', el);
      all.forEach(function (x) { on(x, 'click', function () { if (x.getAttribute('aria-disabled') !== 'true') pick(+x.getAttribute('data-i')); }); });
      on(again, 'click', function () { reset(); put(msg.innerHTML, plain(0).say, false); if (b[0]) b[0].focus({ preventScroll: true }); });
      return function (i, off, start, gone) {                      // pressed button, buttons that are off, is this the start?, buttons that are not there
        b.forEach(function (x) {
          var n = +x.getAttribute('data-i');
          if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', n === i ? 'true' : 'false');
          if (gone) show(x, !gone(n));
          if (off(n)) x.setAttribute('aria-disabled', 'true'); else x.removeAttribute('aria-disabled');
        });
        if (again) show(again, !start);
      };
    }

    /* ---- tap: from state to state. cfg.go[state][button] = [next state, line] or 0; one row serves all states when it is the only one */
    function tapPic() {
      var at = 0, paint = taps(function (i) { var g = row()[i]; if (g) draw(g[0], g[1]); }, function () { api.reset(); });
      function row() { return cfg.go[cfg.go.length > 1 ? at : 0]; }
      function draw(s, l, quiet) {
        var before = at; at = s; view(s, before);
        paint(cfg.press ? cfg.press[s] : -1, function (i) { return !row()[i]; }, !s && !l);
        var p = plain(l); put(p.html, p.say, p.hit, quiet);
      }
      api.go = function (to) { to = to.split(','); draw(+to[0], +to[1], true); };
      api.reset = function () { at = 0; draw(0, 0, true); };
      api.reset();
    }

    /* ---- collect: a button gives a line and perhaps a place; a goal is complete when all its places are taken.
       cfg.act[goal][button] = [line, right?] or 0 (no such button there); cfg.col[button] = place; cfg.lock: a place that is taken
       no longer reacts; cfg.share: places that count for every goal; cfg.pre[button] = [place that must come first, line until then or -1];
       cfg.cur: the button pressed last is lit (data-cur); cfg.init: places taken at the start; cfg.sum: only their number counts (a line for each);
       cfg.also[button]: one more place that it takes; cfg.alt[button] = [place, line once this place is taken];
       cfg.after: the button that must come first (once): before it the others say their line, but do not count. data-lit of the picture = cur */
    function collect() {
      var goal, got, cur, said, sw = $$('[data-goal]', el), more = $('.pv-more', el), paint = taps(function (i) {
        var a = cfg.act[goal][i], c = cfg.col[i], w = cfg.pre && cfg.pre[i];
        if (w && !got[0][w[0]]) { draw(w[1]); return; }
        var counts = cfg.after === undefined || i === cfg.after || got[0][cfg.after];
        if (a[1] && counts) (cfg.share && cfg.share.indexOf(c) >= 0 ? got : [got[goal]]).forEach(function (g) { g[c] = 1; });
        if (cfg.also && cfg.also[i] !== undefined) got[goal][cfg.also[i]] = 1;
        if (cfg.alt && cfg.alt[i] && got[0][cfg.alt[i][0]]) a = [cfg.alt[i][1], a[1]];
        cur = key(i);
        if (cfg.sum) { draw(cfg.sum[Object.keys(got[0]).length]); return; }
        draw(more || !a[1] || !full(goal) || cfg.need[goal].indexOf(c) < 0 ? a[0] : all() ? cfg.hit : cfg.full ? cfg.full[goal] : a[0]);
      }, function () { api.reset(); });
      function key(i) { return (cfg.need.length > 1 ? goal + ':' : '') + i; }
      function full(g) { return cfg.need[g].every(function (c) { return got[g][c]; }); }
      function all() { return cfg.need.every(function (n, g) { return full(g); }); }
      function draw(l, quiet) {
        var p = plain(l), done = all(), add = '';
        each('got', function (e, on) { show(e, on.some(function (q) { var k = q.replace('!', '').split(':'); return !got[k[0]][k[1]] === (q.charAt(0) === '!'); })); });
        each('full', function (e, on) { show(e, full(on[0])); });
        each('cur', function (e, on) { show(e, on.indexOf(cur) >= 0); });
        each('at', function (e, on) { show(e, +on[0] === goal); });
        each('yes', function (e) { show(e, p.hit || more && done); });
        each('count', function (e) { e.textContent = cfg.count.filter(function (c) { return got[0][c]; }).length; });
        el.setAttribute('data-now', goal); el.setAttribute('data-lit', cur);
        sw.forEach(function (b) { var y = +b.getAttribute('data-goal') === goal; b.classList.toggle('is-on', y); b.setAttribute('aria-pressed', y ? 'true' : 'false'); });
        paint(cfg.cur ? +cur.split(':').pop() : -1, function (i) {
          var w = cfg.pre && cfg.pre[i]; return cfg.lock && got[goal][cfg.col[i]] || i === cfg.after && got[0][i] || w && w[1] < 0 && !got[0][w[0]];
        }, l === cfg.goal[0] && cur === '-' && !got.some(function (g) { return Object.keys(g).length > (cfg.init || []).length; }), function (i) { return !cfg.act[goal][i]; });
        if (more) { show(more, done); if (done && !said) { said = 1; add = ' ' + $('.pv-word', more).textContent.trim() + '. ' + el._found; } }
        put(p.html, p.say + add, p.hit, quiet);
      }
      sw.forEach(function (b) { on(b, 'click', function () { goal = +b.getAttribute('data-goal'); cur = '-'; draw(all() && !more ? cfg.hit : full(goal) && cfg.full ? cfg.full[goal] : cfg.goal[goal]); }); });
      api.go = function (to) {                              // "goal;places of goal 0;places of goal 1;line@lit part"; "+…" keeps what the student has already found
        var c = to.replace('+', '').split('@'), old = to.charAt(0) === '+' && got; to = c[0].split(';'); goal = +to[0]; cur = c[1] || '-';
        got = cfg.need.map(function (n, g) { var o = {}; to[g + 1].split(',').forEach(function (c) { if (c) o[c] = 1; }); if (old) for (c in old[g]) o[c] = 1; return o; });
        draw(old && all() && !more ? cfg.hit : +to[to.length - 1], true);
      };
      api.reset = function () { goal = 0; cur = '-'; said = 0; got = cfg.need.map(function () { var o = {}; (cfg.init || []).forEach(function (c) { o[c] = 1; }); return o; }); draw(cfg.goal[0], true); };
      api.reset();
    }

    /* ---- grid: one row of buttons (data-i), perhaps a second one (data-o). State 0 = nothing chosen, 1 + i * options + o, and behind
       them "i chosen, no option yet". The found sentence comes below after cfg.visit different i (one of them cfg.goal, with option cfg.right) */
    function grid() {
      var no = cfg.opts, i, o, seen, more = $('.pv-more', el), b = $$('.pv-ctl [data-i]', el), c = $$('.pv-ctl [data-o]', el), again = $('.pv-again', el);
      function draw(quiet) {
        var st = i < 0 ? 0 : o < 0 ? 1 + b.length * no + i : 1 + i * no + o, p = plain(cfg.line[st]), add = '';
        view(st, null);
        b.forEach(function (x, k) { x.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
        c.forEach(function (x, k) { x.setAttribute('aria-pressed', k === o ? 'true' : 'false'); });
        if (i >= 0) seen[i] = 1;
        var done = Object.keys(seen).length - (seen.said ? 1 : 0) >= cfg.visit && (cfg.goal < 0 || seen[cfg.goal]) && (cfg.right < 0 || o === cfg.right);
        if (done && !seen.said) { seen.said = 1; add = ' ' + $('.pv-word', more).textContent.trim() + '. ' + el._found; }
        show(more, !!seen.said); show(again, i !== cfg.start || o !== (no > 1 ? -1 : 0) || !!seen.said);
        put(p.html, p.say + add, false, quiet);
      }
      b.forEach(function (x, k) { on(x, 'click', function () { i = k; draw(); }); });
      c.forEach(function (x, k) { on(x, 'click', function () { o = k; if (i < 0) i = 0; draw(); }); });
      on(again, 'click', function () { api.reset(); b[0].focus({ preventScroll: true }); });
      api.go = function () { b.forEach(function (x, k) { seen[k] = 1; }); i = cfg.goal >= 0 ? cfg.goal : Math.max(i, 0); if (cfg.right >= 0) o = cfg.right; draw(true); };
      api.reset = function () { i = cfg.start; o = no > 1 ? -1 : 0; seen = {}; draw(true); };
      api.reset();
    }
    function plain(i) { var s = stops[i]; return { html: s.innerHTML, say: s.getAttribute('data-say'), hit: s.hasAttribute('data-hit') }; }
    function foundLine() { var p = $('.pv-nojs p', el); return { html: p.innerHTML, say: el._found, hit: true }; }

    /* ---- x moves along the curve: `found` when both roots were visited, or both were jumped over, or there is none and all was seen */
    function rulesX(i, prev, seen) {
      var sg = cfg.sg, n = sg.length, zeros = [], gaps = [], j, jump = false, out = plain(i), wd = cfg.word || 'root';
      for (j = 0; j < n; j++) { if (!sg[j]) zeros.push(j); if (j && sg[j] * sg[j - 1] < 0) gaps.push(j); }
      if (prev !== null) for (j = Math.min(prev, i); j <= Math.max(prev, i); j++) seen['a' + j] = 1;
      if (!sg[i]) seen['z' + i] = 1;
      if (prev !== null && !zeros.length && sg[prev] * sg[i] < 0) {
        gaps.forEach(function (g) { if (g > Math.min(prev, i) && g <= Math.max(prev, i)) seen['g' + g] = 1; });
        if (Math.abs(prev - i) === 1) {
        var a = Math.min(prev, i), b = Math.max(prev, i);
        out = { html: 'You jumped over the axis. A ' + wd + ' is between ' + vals[a].innerHTML + ' and ' + vals[b].innerHTML + '.',
          say: 'You jumped over the axis. A ' + wd + ' is between ' + stops[a].getAttribute('data-vt').replace(/^\w+ is /, '') + ' and ' + stops[b].getAttribute('data-vt').replace(/^\w+ is /, '') + '.', hit: false };
        }
        jump = true;
      }
      if (zeros.length) { if (!sg[i] && zeros.every(function (z) { return seen['z' + z]; })) return foundLine(); }
      else if (gaps.length) { if (jump && gaps.every(function (g) { return seen['g' + g]; })) return foundLine(); }
      else { for (j = 0; j < n; j++) if (!seen['a' + j]) return out; return foundLine(); }
      return out;
    }

    /* ---- the curve itself changes (k, or a choice of equations) */
    function kindRules(i, prev, seen) {
      var K = cfg.kinds, zero = [], out = plain(i);
      if (prev !== null || cfg.move === 'k') { seen[i] = 1; seen[K[i]] = 1; }     // the equation open at the start counts when it is tapped
      K.forEach(function (k, j) { if (k === 'one' || k === 'flat') zero.push(j); });
      var d = stops[i].getAttribute('data-d'); if (d && el.classList.contains('s-D')) out.say = d + out.say;
      // presets: all tapped. k: every stop with D = 0 or a = 0 seen; with only one such stop, also one on each side of it
      var preset = cfg.move === 'preset';
      var done = preset ? K.every(function (k, j) { return seen[j]; }) :
        zero.every(function (z) { return seen[z]; }) && (zero.length > 1 || (seen.two && seen.none));
      if (done && (!seen.said || (!preset && zero.indexOf(i) >= 0))) { seen.said = 1; return foundLine(); }
      return out;
    }

    function choices(pick) {
      var b = $$('.pv-choice', ctl);
      b.forEach(function (x) { on(x, 'click', function () { pick(+x.getAttribute('data-i')); }); });
      return function (i) { b.forEach(function (x) { x.setAttribute('aria-pressed', +x.getAttribute('data-i') === i ? 'true' : 'false'); }); };
    }

    var found = $('.pv-nojs p', el); el._found = el.getAttribute('data-found') || '';
    show(found.parentNode, false);

    if (cfg.e === 'tap') tapPic(); else if (cfg.e === 'collect') collect(); else if (cfg.e === 'grid') grid();
    else if (type === 'parabola' && cfg.move === 'preset') {
      var seenP = {}, curP = cfg.start;
      var drawP = function (i, prev, quiet) { curP = i; press(i); view(i, prev); var s = kindRules(i, prev, seenP); put(s.html, s.say, s.hit, quiet); };
      var press = choices(function (i) { drawP(i, curP); });
      api.go = function (i) { drawP(i, curP, true); };
      api.reset = function () { seenP = {}; drawP(cfg.start, null, true); };
      drawP(cfg.start, null, true);
    } else if (type === 'parabola') {
      slider(cfg.move === 'x' ? rulesX : kindRules);
    } else if (type === 'split-box') {
      splitBox();
    } else if (type === 'power-balance') {
      balance();
    } else {
      slider(plain);
    }

    /* ---- split-box: line 0 = nothing tapped (also said while a step has chosen the pair but not yet filled the box), then one line for each pair */
    function splitBox() {
      var cur = -1, own = false;
      var press2 = choices(function (i) { own = true; pick(i); });
      function pick(i, quiet) {
        cur = i; press2(i);
        $$('.pv-tests [data-s]', el).forEach(function (d) { show(d, +d.getAttribute('data-s') === i); });
        var ok = i === cfg.correct, full = ok && (own || el.classList.contains('s-top'));
        ['cells', 'side', 'top'].forEach(function (n) { el.classList.toggle('b-' + n, ok && (full || el.classList.contains('s-' + n))); });
        var s = plain(i < 0 || ok && !full ? 0 : i + 1);
        put(s.html, s.say, s.hit, quiet);
      }
      api.go = function () { own = own && cur === cfg.correct; pick(cfg.correct, true); };
      api.reset = function () { own = false; pick(-1, true); };
      pick(-1, true);
    }

    /* ---- power-balance: whole numbers only */
    function balance() {
      var NAME = ['x cubed', 'x squared', 'x', ''], X = '<span class="katex"><span class="mathnormal">x</span></span>';
      var POW = [X + '<sup>3</sup>', X + '<sup>2</sup>', X, ''];
      var shut, taken, note, ring = false, box = $('.pb-btns', ctl), pans = $$('.pb-pan', el), closed = $$('.pb-chips', el).map(function (c) { return c.innerHTML; });
      var keepLeft = cfg.keep === 'left', src = keepLeft ? cfg.right : cfg.left, dst = keepLeft ? cfg.left : cfg.right;
      function num(n) { return n < 0 ? '−' + (-n) : '' + n; }
      function coef(n, p) { var a = Math.abs(n); return (a === 1 && p < 3 ? '' : a) + POW[p]; }
      function sayTerm(n, p) { var a = Math.abs(n); return (n < 0 ? 'minus ' : '') + (a === 1 && p < 3 ? '' : a + ' ') + NAME[p]; }
      function coefs(left) { var keep = left === keepLeft; return [0, 1, 2, 3].map(function (p) { return taken[p] ? (keep ? dst[p] - src[p] : 0) : (left ? cfg.left : cfg.right)[p]; }); }
      function terms(c, wrap) {
        var out = '', any = false;
        c.forEach(function (n, p) {
          if (!n) return;
          var t = (n < 0 ? (any ? ' − ' : '−') : any ? ' + ' : '') + coef(n, p);
          out += wrap ? '<span class="pb-chip' + (ring && p === ring.p ? ' is-ring' : '') + '">' + t.trim() + '</span>' : t; any = true;
        });
        return any ? out : (wrap ? '<span class="pb-chip">0</span>' : '0');
      }
      function sayTerms(c) { var o = c.map(function (n, p) { return n ? sayTerm(n, p) : ''; }).filter(Boolean); return o.length ? o.join(', plus ').replace(/plus minus/g, 'minus') : '0'; }
      function both() { var t = 'Both sides are open. Now clear the ' + (keepLeft ? 'right' : 'left') + ' side.'; return [t, t]; }
      function taken1(p) {
        var n = dst[p], m = src[p], d = n - m, name = p < 3 ? NAME[p] : 'number';
        var l = num(n) + ' − ' + (m < 0 ? '(' + num(m) + ')' : m) + ' = ' + num(d);
        var v = l.replace(/ − /, ' take away ').replace(/[()]/g, '').replace(/−/g, 'minus ').replace('=', 'equals');
        if (!d) return [l + '. No ' + (POW[p] || 'number') + ' is left.', v + '. No ' + name + ' is left.'];
        return [l + ', so ' + (d < 0 ? '−' : '') + coef(d, p) + ' is left.', v + ', so ' + sayTerm(d, p) + ' is left.'];
      }
      function done() { return [0, 1, 2, 3].every(function (p) { return taken[p] || !src[p]; }); }
      function paint(quiet, focus) {
        var open = !shut[0] && !shut[1], l = coefs(true), r = coefs(false), h = '';
        [l, r].forEach(function (c, i) { $('.pb-chips', pans[i]).innerHTML = shut[i] ? closed[i] : terms(c, true); pans[i].classList.toggle('is-shut', !!shut[i]); });
        ['left', 'right'].forEach(function (n, i) { if (shut[i]) h += '<button type="button" class="pv-choice" data-o="' + i + '">Open ' + n + ' side</button>'; });
        if (open) src.forEach(function (n, p) {
          if (n && !taken[p]) h += '<button type="button" class="pv-choice" data-p="' + p + '"><span>' + (n > 0 ? 'Take ' : 'Add ') + coef(n, p) + ' <small>' + (n > 0 ? 'from' : 'to') + ' both sides</small></span></button>';
        });
        box.innerHTML = h; show(box, !!h);
        var s;
        if (!open) { s = shut[0] && shut[1] ? 'Open both sides first.' : 'Now open the other side.'; put(s, s, false, quiet); }
        else if (done()) {
          var f = foundLine(), hp = keepLeft ? l : r, top = 3 - hp.findIndex(function (n) { return n; });
          put(f.html + '<b class="pb-last">' + terms(l) + ' = ' + terms(r) + '. Highest power: ' + top + '.</b>',
            f.say + ' ' + sayTerms(l) + ' equals ' + sayTerms(r) + '. Highest power: ' + top + '.', true, quiet);
        } else { s = note || both(); put(s[0], s[1], false, quiet); }
        if (focus) { var b = $('button', box); if (b) b.focus(); else { line.setAttribute('tabindex', '-1'); line.focus({ preventScroll: true }); } }
      }
      function take(p) { shut = [0, 0]; if (!taken[p] && src[p]) { taken[p] = 1; note = taken1(p); } }
      on(box, 'click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        ring = false;
        if (b.hasAttribute('data-o')) { shut[+b.getAttribute('data-o')] = 0; note = null; } else take(+b.getAttribute('data-p'));
        paint(false, true);
      });
      api.reset = function () { shut = cfg.shut.slice(); taken = {}; note = null; ring = false; paint(true); };
      api.power = function (name) {
        var m = /^(take|compare)-(\d)$/.exec(name); ring = false;
        if (name === 'open-left') shut[0] = 0; else if (name === 'open-right') shut[1] = 0;
        else if (name === 'all-right') { shut = [0, 0]; src.forEach(function (n, p) { take(p); }); }
        else if (m && m[1] === 'take') take(3 - m[2]); else if (m) { shut = [0, 0]; ring = { p: 3 - m[2] }; }
        paint(true);
      };
      api.reset();
    }

    /* ---- what a step of the solution shows: "word" or "word:where to go" */
    function mark(name) {
      if (name) el.setAttribute('data-last', name); else el.removeAttribute('data-last');
      each('ring', function (e, on) { e.classList.toggle('is-ring', on.indexOf(name) >= 0); if (!e.getAttribute('class')) e.removeAttribute('class'); });
      each('on', function (e, on) { show(e, on.some(function (n) { return el.classList.contains('s-' + n); })); });
    }
    api.effect = function (f) {
      var name = f.split(':')[0], to = f.slice(name.length + 1);
      glide(function () {
        if (type !== 'power-balance') flag(name);
        mark(name);                                       // the part this step rings
        if (type === 'power-balance') api.power(name);
        else if (to) api.go(to); else if (type === 'split-box' || name === 'found') api.go(cfg.found);
      });
    };
    api.start = function () {
      el.className = el.className.replace(/ s-\S+/g, '');
      (el._keep || []).forEach(function (c) { el.classList.add(c); });
      mark(''); api.reset(); api.quiet();
    };
    el._keep = el.className.split(' ').filter(function (c) { return /^s-/.test(c); });
    el._pv = api;
  }

  /* ------------------------------------------------ steps, one at a time */
  function initSteps() {
    $$('[data-sp]').forEach(function (w) {
      var steps = $$('.sp-step', w), ctl = $('.sp-ctl', w), end = $('.sp-end', w), count = $('.sp-count', w), st = $('[role=status]', w);
      var next = $('[data-act=next]', ctl), all = $('[data-act=all]', ctl), again = $('[data-act=again]', ctl);
      var pic = w.classList.contains('qp-sol') ? $('.pv') : null, shown = 0;
      var name = w.getAttribute('data-word'), one = name || 'step', open = !name;      // point cards: the answer has its own press
      function fx(i) { var f = steps[i].getAttribute('data-fx'); if (f && pic) pic._pv.effect(f); }
      function paint() {
        var full = shown === steps.length && open;
        steps.forEach(function (s, i) { show(s, i < shown); s.classList.toggle('is-now', i === shown - 1 && !full); s.classList.toggle('is-last', i === shown - 1); });
        show(end, full); show(next, !full); show(all, !full && shown < steps.length); show(again, shown > 0);
        next.textContent = shown === steps.length ? 'Show the answer' : shown ? 'Next ' + one : 'Show ' + one + ' 1';
        count.textContent = shown ? one.charAt(0).toUpperCase() + one.slice(1) + ' ' + shown + ' of ' + steps.length : steps.length + ' ' + one + (steps.length > 1 ? 's' : '');
        if (full && pic && pic._pv.answer) pic._pv.answer();
        show(count, !full); window.dispatchEvent(new Event('resize'));
      }
      on(next, 'click', function () {
        if (shown === steps.length) {
          open = true; paint(); var a = end.firstElementChild; a.setAttribute('tabindex', '-1'); a.focus({ preventScroll: true }); return goTo(a, 'center');
        }
        shown++; fx(shown - 1); paint(); st.textContent = '';
        var s = steps[shown - 1]; s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true });
        goTo(s, 'center');
      });
      on(all, 'click', function () {
        for (var i = shown; i < steps.length; i++) fx(i);
        shown = steps.length; open = true; paint(); again.focus({ preventScroll: true });
        st.textContent = steps.length > 1 ? 'All ' + steps.length + ' ' + one + 's are open. The answer is after them.' : 'All of it is open. The answer is after it.';
      });
      on(again, 'click', function () {
        shown = 0; open = !name; if (pic) pic._pv.start(); paint(); next.focus({ preventScroll: true });
        st.textContent = 'The ' + one + 's are closed again.'; goTo(w, 'start');
      });
      $$('.sp-see', w).forEach(function (a) {
        show(a, true);
        on(a, 'click', function (e) {
          e.preventDefault(); var b = $('.pv-back') || document.createElement('a');
          b.className = 'pv-back'; b.href = '#'; b.textContent = 'Back to ' + $('.sp-t .sl-sr', a.closest('.sp-step')).textContent.replace(': ', '').toLowerCase();
          b.onclick = function (x) { x.preventDefault(); var li = a.closest('.sp-step'); li.setAttribute('tabindex', '-1'); li.focus({ preventScroll: true }); goTo(li, 'center'); b.remove(); };
          pic.appendChild(b); goTo(pic, 'start'); b.focus({ preventScroll: true });
        });
      });
      show(ctl, true); paint();
    });
  }

  /* ------------------------------------------------ Short solution / Understand in depth (kept by a #depth in the links) */
  function initDepth() {
    var seg = $('.qp-seg'); if (!seg) return;
    var b = $$('.seg-btn', seg);
    function set(deep) {
      root.classList.toggle('is-deep', deep);
      b.forEach(function (x) { var y = (x.getAttribute('data-deep') === '1') === deep; x.classList.toggle('is-on', y); x.setAttribute('aria-pressed', y ? 'true' : 'false'); });
      $$('a[data-keep]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').split('#')[0] + (deep ? '#depth' : '')); });
      try { history.replaceState(null, '', deep ? '#depth' : location.pathname + location.search); } catch (x) { }
    }
    b.forEach(function (x) { on(x, 'click', function () { set(x.getAttribute('data-deep') === '1'); }); });
    show(seg, true); if (hash() === 'depth') set(true);
  }

  function init() {
    initLayers(); initIdeas();
    $$('.pv').forEach(function (el) { if (!(window.ShortTheory && window.ShortTheory(el))) Pic(el); });     // short-theory.js: pictures of theory chapters
    initSteps(); initDepth();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
