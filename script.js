/* Portfólio Filipe Dias · v3 · referência: Luneta
   - Hero: o mouse (ou o dedo) espalha manchas de tinta que revelam a noite por baixo do dia.
     As manchas são curvas suaves num único clip-path; nada de canvas nem filtro pesado.
   - Régua com a lua andando conforme a rolagem.
   - Eclipse: o sol e a lua se encontram ao rolar e a página vira noite.
   - Lista de clientes: o logo aparece junto do cursor.
   - Constelação que se desenha quando entra na tela.
   Desempenho: cada efeito só roda com a sua parte na tela; aparelho fraco, economia de dados
   ou movimento reduzido desligam as ondulações. Sem este arquivo o site aparece inteiro. */
(function () {
  'use strict';

  // foto ao lado do nome: acompanha o lugar reservado no menu
  var avatar = document.querySelector('[data-avatar]'), mark = document.querySelector('[data-brand-mark]');
  function placeAvatar() {
    if (!avatar || !mark) return;
    var r = mark.getBoundingClientRect();
    avatar.style.left = r.left + 'px'; avatar.style.top = r.top + 'px';
  }
  placeAvatar(); window.addEventListener('resize', placeAvatar, { passive: true });
  window.addEventListener('load', placeAvatar);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var conn = navigator.connection || {};
  var weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2 || !!conn.saveData;
  var lite = reduce || weak;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function onView(el, cb, opts) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[es.length - 1].isIntersecting); }, opts || {}).observe(el);
  }

  /* =========================================================
     HERO · tinta que revela a noite
     ========================================================= */
  var hero = $('[data-hero]'), night = $('[data-night]'), hint = $('[data-hint]');
  var canClip = window.CSS && CSS.supports && CSS.supports('clip-path', 'path("M0 0L1 1L0 1Z")');

  if (hero && night && canClip) {
    var W = 0, H = 0, blobs = [], heroOn = true, running = false, t0 = performance.now(), lastFrame = 0;
    var MAX = 70, lastSpawn = null, touched = false;

    var BASE = [
      { x: .85, y: .2, r: .16 }, { x: .06, y: .4, r: .085 },
      { x: .1, y: 1.03, r: .21 }, { x: .97, y: .94, r: .17 }
    ];
    /* celular: manchas longe do título */
    var BASE_M = [{ x: .95, y: .07, r: .15 }, { x: .02, y: 1.0, r: .19 }, { x: 1.02, y: .96, r: .14 }];
    function size() {
      var r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      var unit = Math.max(W, H);
      var base = W < 720 ? BASE_M : BASE;
      blobs = blobs.filter(function (b) { return !b.base; });
      base.forEach(function (d, i) {
        blobs.unshift({ base: true, x: d.x * W, y: d.y * H, r: d.r * unit, target: d.r * unit, from: d.r * unit, born: 0, seed: i * 1.7, amp: .1, sp: .00035 + i * .00007 });
      });
    }

    function spawn(x, y, big, auto) {
      var s = W < 720 ? .75 : 1;
      var target = (big ? 120 : 46 + Math.random() * 64) * s;
      blobs.push({ x: x, y: y, r: 0, from: 0, target: target, born: performance.now(), seed: Math.random() * 10, amp: .14, sp: .0005 + Math.random() * .0004 });
      var cursor = blobs.filter(function (b) { return !b.base && b.target > 0; });
      if (cursor.length > MAX) { var old = cursor[0]; old.from = old.r; old.target = 0; old.born = performance.now(); }
      if (hint && !auto) { hint.classList.add('gone'); hint = null; }
      kick();
    }

    function blobPath(b, t) {
      var N = 12, pts = [], i;
      for (i = 0; i < N; i++) {
        var a = i / N * Math.PI * 2;
        var wob = lite ? 0 : b.amp * (Math.sin(3 * a + t * b.sp + b.seed) * .55 + Math.sin(5 * a - t * b.sp * .7 + b.seed * 2) * .3);
        var rr = b.r * (1 + wob);
        pts.push([b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr]);
      }
      var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (i = 0; i < N; i++) {
        var p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
        d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' +
             (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' +
             p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      }
      return d + 'Z';
    }

    function frame(now) {
      var growing = false;
      /* ondulação a ~30 qps; crescimento das manchas a 60 */
      blobs = blobs.filter(function (b) {
        if (b.r !== b.target) {
          var k = clamp((now - b.born) / 900, 0, 1);
          var e = 1 - Math.pow(1 - k, 3);
          b.r = b.from + (b.target - b.from) * e;
          if (k >= 1) b.r = b.target; else growing = true;
        }
        return !(b.target === 0 && b.r < .5);
      });
      if (growing || now - lastFrame > 33) {
        lastFrame = now;
        var d = '';
        for (var i = 0; i < blobs.length; i++) if (b = blobs[i], b.r > .5) d += blobPath(b, now - t0);
        night.style.clipPath = d ? 'path("' + d + '")' : 'circle(0 at 50% 50%)';
      }
      var b;
      if (heroOn && (growing || !lite)) requestAnimationFrame(frame);
      else running = false;
    }
    function kick() { if (!running && heroOn) { running = true; requestAnimationFrame(frame); } }

    size();
    kick();
    var rT;
    window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(function () { size(); kick(); }, 150); });
    onView(hero, function (v) { heroOn = v; if (v) kick(); });

    function at(x, y) {
      var r = hero.getBoundingClientRect();
      var lx = x - r.left, ly = y - r.top;
      if (ly < 0 || ly > r.height) return;
      if (lastSpawn) {
        var dx = lx - lastSpawn[0], dy = ly - lastSpawn[1];
        if (dx * dx + dy * dy < 34 * 34) return;
      }
      lastSpawn = [lx, ly];
      touched = true;
      spawn(lx, ly);
    }
    hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') at(e.clientX, e.clientY); }, { passive: true });
    /* no toque a tinta só cai onde a pessoa toca; arrastar o dedo é rolar a página */
    if (!fine && hint) hint.textContent = 'toque pra espalhar a noite';
    hero.addEventListener('pointerdown', function (e) {
      var r = hero.getBoundingClientRect(); touched = true; spawn(e.clientX - r.left, e.clientY - r.top, true);
    }, { passive: true });

    /* se ninguém mexer, a página mostra o efeito sozinha: um traço de tinta pelo meio */
    if (!reduce && fine) setTimeout(function () {
      if (touched) return;
      var n = 16, i = 0;
      (function step() {
        if (touched || i >= n) return;
        var t = i / (n - 1);
        spawn(W * (.18 + t * .64), H * (.62 - Math.sin(t * Math.PI) * .22) + Math.sin(t * 9) * 12, false, true);
        i++; setTimeout(step, 70);
      })();
    }, 2600);
  }

  /* =========================================================
     Rolagem: régua da lua + eclipse (um único laço por quadro)
     ========================================================= */
  var ruler = $('[data-ruler]'), rMoon = $('[data-ruler-moon]');
  var ecl = $('[data-eclipse]'), stage = ecl && $('.eclipse-stage', ecl);
  var rulerOn = false, eclOn = false, ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = window.innerHeight;
      if (rulerOn && rMoon) {
        var r = ruler.getBoundingClientRect();
        var p = clamp((vh - r.top) / (vh + r.height), 0, 1);
        var track = rMoon.parentNode.clientWidth - rMoon.clientWidth;
        rMoon.style.transform = 'translateX(' + (p * track).toFixed(1) + 'px)';
      }
      if (eclOn && stage) {
        var e = ecl.getBoundingClientRect();
        var prog = clamp(-e.top / (e.height - vh), 0, 1);
        var pp = clamp(prog / .42, 0, 1);
        pp = 1 - Math.pow(1 - pp, 2);
        var k = clamp((prog - .42) / .3, 0, 1);
        stage.style.setProperty('--p', pp.toFixed(3));
        stage.style.setProperty('--k', k.toFixed(3));
      }
    });
  }
  onView(ruler, function (v) { rulerOn = v; if (v) onScroll(); });
  onView(ecl, function (v) { eclOn = v; if (v) onScroll(); });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (reduce && stage) { stage.style.setProperty('--p', 1); stage.style.setProperty('--k', 1); }

  /* =========================================================
     Clientes: logo aparece junto do cursor
     ========================================================= */
  var peek = $('[data-peek]'), peekImg = $('[data-peek-img]'), rows = $$('.row');
  if (peek && fine && !reduce) {
    var px = 0, py = 0, pRaf = 0;
    function place() { pRaf = 0; peek.style.transform = 'translate(' + (px + 26) + 'px,' + (py - 70) + 'px)'; }
    rows.forEach(function (row) {
      row.addEventListener('mouseenter', function () {
        var src = row.getAttribute('data-logo');
        if (src && peekImg.getAttribute('src') !== src) peekImg.src = src;
        peek.classList.add('on');
      });
      row.addEventListener('mouseleave', function () { peek.classList.remove('on'); });
      row.addEventListener('mousemove', function (e) { px = e.clientX; py = e.clientY; if (!pRaf) pRaf = requestAnimationFrame(place); });
    });
  }

  /* =========================================================
     Constelação e revelação ao rolar
     ========================================================= */
  var constel = $('[data-constel]');
  $$('.constel-stars g').forEach(function (g, i) { g.style.setProperty('--i', i); });
  if (constel) {
    if (!('IntersectionObserver' in window) || reduce) constel.classList.add('in');
    else {
      var co = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { constel.classList.add('in'); co.disconnect(); }
      }, { threshold: .3 });
      co.observe(constel);
    }
  }

  var rev = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });
  setTimeout(function () { rev.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }); }, 2500);
})();
