/* My Rough Page: "Pick your look". Look, light/dark, text size and font, saved in this browser only
   (localStorage: mrp-look, mrp-theme, mrp-text, mrp-font; every access guarded, so blocked storage still works for the visit).
   The small script in <head> (LOOK_BOOT in ui.py) applies look, text and font before the first paint; site.js applies mrp-theme. */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var LOOKS = [['print', 'Print', 'Bold colours'], ['notebook', 'Notebook', 'Paper and pen'], ['magazine', 'Magazine', 'Calm and plain']];
  /* setting: [storage key, attribute, default]. A default is stored as nothing. */
  var SET = { look: ['mrp-look', 'data-look', 'print'], mode: ['mrp-theme', 'data-theme', 'device'], text: ['mrp-text', 'data-text', 'normal'], font: ['mrp-font', 'data-font', 'standard'] };
  var OK = { look: /^(print|notebook|magazine)$/, mode: /^(light|dark)$/, text: /^large$/, font: /^easy$/ };

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  function now(name) { return root.getAttribute(SET[name][1]) || SET[name][2]; }

  function syncDark() {
    var t = root.getAttribute('data-theme'), dark = t === 'dark' || (t !== 'light' && !!mq && mq.matches);
    root.classList.toggle('is-dark', dark);
    Array.prototype.forEach.call(document.querySelectorAll('.theme-btn'), function (b) { b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); });
  }
  function apply(name, v) {
    var s = SET[name];
    if (name !== 'look' && v === s[2]) root.removeAttribute(s[1]); else root.setAttribute(s[1], v);
    if (name === 'mode') syncDark();
  }

  /* Changing look or size changes the page's height: hold the line being read where it was. */
  function hold(fn) {
    var els = document.querySelectorAll('main [data-block-id], main h2, main section'), a = null, top = 0;
    for (var i = 0; i < els.length && window.pageYOffset > 0; i++) {
      top = els[i].getBoundingClientRect().top;
      if (top >= 0 && els[i].offsetParent) { a = els[i]; break; }
    }
    fn();
    function settle() {
      if (a) window.scrollBy(0, a.getBoundingClientRect().top - top);
      var e; try { e = new Event('resize'); } catch (x) { e = document.createEvent('Event'); e.initEvent('resize', true, false); }
      window.dispatchEvent(e);          /* the explorers and equation boxes measure themselves again */
    }
    settle();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  }
  function choose(name, v) { hold(function () { apply(name, v); }); put(SET[name][0], v === SET[name][2] ? null : v); }

  var dlg = null;
  function radio(name, v, inner, cls) {
    return '<label class="' + cls + '"><input type="radio" name="lk-' + name + '" data-set="' + name + '" value="' + v + '">' + inner + '</label>';
  }
  function seg(name, legend, opts) {
    return '<fieldset><legend>' + legend + '</legend><div class="lk-seg">' + opts.map(function (o) { return radio(name, o[0], '<span' + (o[2] || '') + '>' + o[1] + '</span>', ''); }).join('') + '</div></fieldset>';
  }
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'lk'; dlg.setAttribute('aria-labelledby', 'lk-h');
    dlg.innerHTML = '<h2 id="lk-h">Pick your look</h2><p class="lk-sub">Kept in this browser. The lessons stay the same.</p>'
      + '<fieldset><legend>Look</legend><div class="lk-looks">' + LOOKS.map(function (l) {
        return radio('look', l[0], '<span class="lk-mini lk-mini--' + l[0] + '" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="lk-name"><b>' + l[1] + '</b><small>' + l[2] + '</small></span>', 'lk-look');
      }).join('') + '</div></fieldset><div class="lk-row">'
      + seg('mode', 'Mode', [['light', 'Light'], ['device', 'Device'], ['dark', 'Dark']])
      + seg('text', 'Text', [['normal', 'Normal'], ['large', 'Large']])
      + seg('font', 'Font', [['standard', 'Standard'], ['easy', 'Easier reading', ' class="lk-easy"']])
      + '</div><div class="lk-acts"><button type="button" class="lk-reset">Reset</button><button type="button" class="lk-done">Done</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('change', function (e) { var n = e.target.getAttribute('data-set'); if (n) choose(n, e.target.value); });
    dlg.querySelector('.lk-reset').addEventListener('click', function () {
      hold(function () { for (var n in SET) { apply(n, SET[n][2]); put(SET[n][0], null); } });
      show();
    });
    dlg.querySelector('.lk-done').addEventListener('click', close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  }
  function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  function show() { if (dlg) for (var n in SET) { var r = dlg.querySelector('[data-set="' + n + '"][value="' + now(n) + '"]'); if (r) r.checked = true; } }
  function open() {
    if (!dlg) build();
    show();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var r = dlg.querySelector('[data-set="look"]:checked'); if (r) r.focus();
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.look-btn')) open(); });

  /* in step with the moon/sun button, other tabs, and pages the Back button brings back */
  if (window.MutationObserver) new MutationObserver(show).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  function reread() { for (var n in SET) { var v = get(SET[n][0]); apply(n, v && OK[n].test(v) ? v : SET[n][2]); } show(); }
  window.addEventListener('storage', function (e) { if (!e.key || /^mrp-/.test(e.key)) reread(); });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    try { localStorage.getItem('mrp-look'); } catch (x) { return; }
    reread();
  });

  /* Inline equations wider than their line scroll inside themselves, and a cut at a clean edge can read as a complete (wrong)
     equation. Print and Magazine show them smaller, down to 78%, and fade the edge if there is still more (looks.css). */
  function fit(el) {
    var box = el.parentElement.clientWidth, w;
    if (!el.clientWidth || (el.fitFor === box && seen(el) <= el.clientWidth + 1)) { if (el.clientWidth) edge.call(el); return; }
    el.fitFor = box; el.style.removeProperty('--fit'); w = seen(el);
    if (w > el.clientWidth + 1) el.style.setProperty('--fit', Math.max(.78, el.clientWidth / w * .985).toFixed(3));
    edge.call(el);
  }
  /* The width of what can be seen. A chemical formula ends in an invisible letter (mhchem, \\vphantom), which scrollWidth counts. */
  function seen(el) {
    if (el.scrollWidth <= el.clientWidth + 1) return el.clientWidth;
    var r = 0, l = el.getBoundingClientRect().left - el.scrollLeft;
    Array.prototype.forEach.call(el.querySelectorAll('.katex-html span'), function (x) {
      if (x.children.length && !x.querySelector('svg') || !(x.textContent.replace(/[\u200b\s]/g, '') || x.querySelector('svg')) || x.closest('[style*="transparent"], .vphantom')) return;
      r = Math.max(r, x.getBoundingClientRect().right - l);
    });
    return r ? Math.min(Math.ceil(r), el.scrollWidth) : el.scrollWidth;
  }
  function edge() { var w = seen(this); this.classList.toggle('is-whole', w <= this.clientWidth + 1); this.classList.toggle('is-cut', this.scrollLeft + this.clientWidth < w - 2); }
  function fitAll() {
    var els = document.querySelectorAll('.eqinline'), ro = window.ResizeObserver ? new ResizeObserver(function (list) { list.forEach(function (x) { fit(x.target); }); }) : null;
    if (!els.length) return;
    Array.prototype.forEach.call(els, function (el) { el.addEventListener('scroll', edge, { passive: true }); if (ro) ro.observe(el); else fit(el); });
    function again() { Array.prototype.forEach.call(els, function (el) { el.fitFor = 0; fit(el); }); }
    window.addEventListener('resize', again);
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(again);
      if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', again);   /* KaTeX fonts arrive when a closed solution is first opened */
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fitAll); else fitAll();

  /* paper: always the light colours */
  var was;
  window.addEventListener('beforeprint', function () { was = root.getAttribute('data-theme'); root.setAttribute('data-theme', 'light'); syncDark(); });
  window.addEventListener('afterprint', function () { if (was === undefined) return; if (was) root.setAttribute('data-theme', was); else root.removeAttribute('data-theme'); was = undefined; syncDark(); });
})();
