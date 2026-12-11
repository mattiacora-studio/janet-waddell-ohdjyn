/* Janet Waddell concept · vanilla JS, no libraries. Every feature degrades to plain content. */
(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Loader: "the cut". Once per session, skippable, never blocks content for long. */
  var intro = document.querySelector('[data-intro]');
  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem('jw-intro') === '1'; } catch (e) {}
    if (seen) { intro.remove(); }
    else {
      try { sessionStorage.setItem('jw-intro', '1'); } catch (e) {}
      var timers = [];
      var finish = function () {
        timers.forEach(clearTimeout);
        intro.classList.add('is-cut', 'is-open', 'is-gone');
        setTimeout(function () { intro.remove(); }, reduce ? 450 : 950);
      };
      var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
      if (reduce) {
        intro.classList.add('is-cut', 'is-open');
        at(900, finish);
      } else {
        at(150, function () { intro.classList.add('is-cut'); });          /* the line draws slowly: 1100ms; the name fades in */
        at(850, function () { intro.classList.add('is-open'); });        /* the monogram opens from the line: 1200ms */
        at(2100, finish);                                                 /* a calm hold, then the panel dissolves: 1100ms */
      }
      intro.addEventListener('click', finish);
      document.addEventListener('keydown', function onKey() { finish(); document.removeEventListener('keydown', onKey); });
    }
  }

  /* Header hairline once scrolled */
  var header = document.querySelector('[data-header]');
  var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Phone menu: a dialog with focus kept inside, Escape to close */
  var mnav = document.getElementById('mnav');
  var opener = document.querySelector('[data-menu-open]');
  if (mnav && opener) {
    var closer = mnav.querySelector('[data-menu-close]');
    var open = function () {
      mnav.classList.add('is-open'); mnav.setAttribute('aria-hidden', 'false'); opener.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; setTimeout(function () { closer.focus(); }, 50);
    };
    var close = function () {
      mnav.classList.remove('is-open'); mnav.setAttribute('aria-hidden', 'true'); opener.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; opener.focus();
    };
    opener.addEventListener('click', open); closer.addEventListener('click', close);
    mnav.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        var f = mnav.querySelectorAll('a, button'); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    mnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { document.body.style.overflow = ''; }); });
  }

  /* Reveals */
  var els = document.querySelectorAll('.reveal, [data-inview]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('is-in'); }); }

  /* Today's hours (New York time), from the hours GlossGenius publishes */
  var HOURS = { 0: null, 1: null, 2: [12, 16], 3: [10, 18], 4: null, 5: [10, 18], 6: [10, 18] };
  var NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var fmt = function (h) { var s = h >= 12 ? 'PM' : 'AM'; var x = h % 12 || 12; return x + ' ' + s; };
  var ny;
  try { ny = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); } catch (e) { ny = new Date(); }
  var day = ny.getDay(), hr = ny.getHours() + ny.getMinutes() / 60;
  document.querySelectorAll('[data-day="' + day + '"]').forEach(function (tr) { tr.classList.add('is-today'); });
  document.querySelectorAll('[data-status]').forEach(function (el) {
    var h = HOURS[day], msg;
    if (h && hr >= h[0] && hr < h[1]) msg = 'Seeing clients today until ' + fmt(h[1]) + '. By appointment.';
    else {
      for (var i = (h && hr < h[0]) ? 0 : 1; i < 8; i++) {
        var d = (day + i) % 7;
        if (HOURS[d]) { msg = 'Next appointments: ' + (i === 0 ? 'today' : i === 1 ? 'tomorrow' : NAMES[d]) + ' from ' + fmt(HOURS[d][0]) + '.'; break; }
      }
    }
    if (msg) el.textContent = msg;
  });

  /* Toast */
  var toast = document.querySelector('.toast'); var tt;
  var say = function (t) { if (!toast) return; toast.textContent = t; toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('is-on'); }, 4200); };

  /* Forms never submit: this is a concept */
  document.querySelectorAll('form[data-concept]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      say('This is a concept, so nothing was sent. On the real site, this goes straight to Janet’s inbox.');
    });
  });

  /* Phone keyboard: keep the field and the Send button above the keyboard.
     Track the visual viewport, hide the fixed bottom bar while typing, scroll the field into view. */
  var vv = window.visualViewport;
  var setVV = function () { if (vv) root.style.setProperty('--vv-h', vv.height + 'px'); };
  if (vv) { vv.addEventListener('resize', setVV); vv.addEventListener('scroll', setVV); setVV(); }
  var typing = 'input:not([type=radio]):not([type=checkbox]), textarea, select';
  document.addEventListener('focusin', function (e) {
    if (!e.target.matches || !e.target.matches(typing)) return;
    root.classList.add('kb-open');
    var t = e.target;
    setTimeout(function () {
      /* Aim to show the field AND the Send button. If both can't fit, the field wins. */
      var r = t.getBoundingClientRect(); var vh = vv ? vv.height : window.innerHeight;
      var form = t.closest('form'); var send = form && form.querySelector('[type=submit]');
      var sb = send ? send.getBoundingClientRect().bottom : r.bottom;
      var top = 72, pad = 16, dy;
      if (r.top >= top && sb <= vh - pad) dy = 0;
      else if (sb - r.top <= vh - top - pad) dy = sb - (vh - pad);
      else dy = r.top - top;
      if (r.top - dy < top) dy = r.top - top;
      if (Math.abs(dy) > 4) window.scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
    }, 320);
  });
  document.addEventListener('focusout', function (e) {
    if (e.target.matches && e.target.matches(typing)) setTimeout(function () {
      if (!document.activeElement || !document.activeElement.matches || !document.activeElement.matches(typing)) root.classList.remove('kb-open');
    }, 120);
  });

  /* Finding suite 37: four steps linked to the plan. Plays through once when seen, then waits. */
  var route = document.querySelector('[data-route]');
  if (route) {
    var btns = route.querySelectorAll('[data-step]');
    var desk = route.querySelector('.route__grid') || route;
    var segs = desk.querySelectorAll('[data-seg]');
    var marker = desk.querySelector('[data-marker]');
    var shots = desk.querySelectorAll('[data-shot]');
    var empty = route.querySelector('[data-empty]');
    var playBtn = route.querySelector('[data-play]');
    var live = route.querySelector('[data-live]');
    var sr = route.querySelector('[data-sr]');
    var points = JSON.parse(route.getAttribute('data-points'));
    var cur = 0, timer = null, playing = false;
    var go = function (n, announce) {
      cur = n;
      btns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
      segs.forEach(function (s) { s.classList.toggle('is-lit', +s.getAttribute('data-seg') <= n); });
      if (marker) marker.setAttribute('transform', 'translate(' + points[n][0] + ' ' + points[n][1] + ')');
      var any = false;
      var cap = desk.querySelector('[data-cap]');
      shots.forEach(function (s) { var on = +s.getAttribute('data-shot') === n; s.classList.toggle('is-on', on); if (on) { any = true; if (cap && s.getAttribute('data-caption')) cap.textContent = s.getAttribute('data-caption'); } });
      if (empty) empty.classList.toggle('is-on', !any);
      var label = 'Step ' + (n + 1) + ' of ' + btns.length;
      if (live) live.textContent = label;
      if (sr && announce) sr.textContent = label;
    };
    var stop = function () { playing = false; clearInterval(timer); if (playBtn) playBtn.textContent = 'Play the route'; };
    var play = function () {
      if (reduce) return;
      playing = true; if (playBtn) playBtn.textContent = 'Pause';
      clearInterval(timer);
      timer = setInterval(function () { if (cur >= btns.length - 1) { stop(); return; } go(cur + 1); }, 6000);
    };
    btns.forEach(function (b, i) { b.addEventListener('click', function () { stop(); go(i, true); }); });
    if (playBtn) playBtn.addEventListener('click', function () { if (playing) stop(); else { if (cur >= btns.length - 1) go(0); play(); } });
    go(0);
    var grid = route.querySelector('.route__grid');
    var held = false;
    if (grid) {
      grid.addEventListener('mouseenter', function () { if (playing) { held = true; stop(); } });
      grid.addEventListener('mouseleave', function () { if (held) { held = false; play(); } });
      grid.addEventListener('focusin', function () { if (playing) stop(); });
    }
    var desktop = window.matchMedia('(min-width: 861px)');
    if ('IntersectionObserver' in window && !reduce) {
      var started = false;
      var ro = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting && !started && desktop.matches) { started = true; setTimeout(play, 900); }
          if (!x.isIntersecting && playing) stop();
        });
      }, { threshold: 0.5 });
      ro.observe(route.querySelector('.route__grid .plan') || route);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  }

  var y = document.querySelectorAll('[data-year]'); y.forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* One sticky phone action: Book, shown only when no Book button is on screen */
  (function () {
    var bar = document.querySelector('[data-mbar]'); if (!bar || !('IntersectionObserver' in window)) { if (bar) bar.classList.add('is-on'); return; }
    var seen = new Set();
    var targets = [].slice.call(document.querySelectorAll('main .btn, [data-hero], #enquire'));
    var update = function () { bar.classList.toggle('is-on', seen.size === 0 && window.scrollY > 120); };
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); update(); });
    targets.forEach(function (t) { io.observe(t); });
    window.addEventListener('scroll', update, { passive: true }); update();
  })();
})();
