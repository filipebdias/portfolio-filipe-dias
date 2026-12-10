/* Portfólio Filipe Dias · v2
   - Boneco do hero: olhos seguem o cursor (ou o dedo), pisca, cochila parado e acorda.
   - Terminal que se apresenta digitando.
   - Roda de clientes que gira sozinha, gira com o arraste e deixa rastro de pixels.
   - Filtros por segmento (roda + cartões) e revelação ao rolar.
   Desempenho: cada animação só roda com a parte dela na tela; só transform/opacity;
   aparelho fraco, economia de dados ou movimento reduzido desligam os extras.
   Sem este arquivo o site aparece inteiro, só sem os efeitos. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var conn = navigator.connection || {};
  var weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2 || conn.saveData;
  var lite = reduce || weak; /* sem rastro de pixels e sem giro automático */

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function onView(el, cb, margin) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[es.length - 1].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
  }

  /* ---------- barra fixa depois do hero ---------- */
  var bar = $('[data-bar]'), hero = $('[data-hero]');
  if (bar && hero) onView(hero, function (v) { bar.classList.toggle('is-on', !v); }, '-60% 0px 0px 0px');

  /* ---------- relógio de Palmas ---------- */
  var clock = $('[data-clock]');
  if (clock) {
    var fmt = function () {
      try {
        clock.textContent = 'PMW ' + new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Araguaina', hour: '2-digit', minute: '2-digit' });
      } catch (e) { clock.textContent = 'PMW'; }
    };
    fmt(); setInterval(fmt, 20000);
  }

  /* ---------- boneco ---------- */
  var bon = $('[data-boneco]');
  var heroOn = true;
  var say = function () {};
  if (bon) {
    var pupils = $$('[data-pupil]', bon), head = $('[data-head]', bon);
    var tx = 0, ty = 0, raf = 0, idleT = 0, asleep = false;
    var target = { x: 0, y: 0 };

    function look() {
      raf = 0;
      var r = bon.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height * 0.46;
      var dx = target.x - cx, dy = target.y - cy;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = Math.min(1, d / 260);
      tx = dx / d * 7 * k; ty = dy / d * 5 * k;
      var t = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px)';
      for (var i = 0; i < pupils.length; i++) pupils[i].style.transform = t;
      if (!asleep && head) head.style.transform = 'rotate(' + (dx / window.innerWidth * 6).toFixed(2) + 'deg)';
    }
    function aim(x, y) {
      target.x = x; target.y = y;
      if (!raf && heroOn) raf = requestAnimationFrame(look);
      wake();
    }
    function sleep() {
      if (asleep || !heroOn) return;
      asleep = true; bon.classList.add('doze');
      if (head) head.style.transform = '';
      say(['zzz...', '(mexe o mouse que eu acordo)'], true);
    }
    function wake() {
      clearTimeout(idleT);
      idleT = setTimeout(sleep, fine ? 7000 : 9000);
      if (!asleep) return;
      asleep = false; bon.classList.remove('doze');
      bon.classList.add('surprise');
      setTimeout(function () { bon.classList.remove('surprise'); }, 700);
      say(['opa! tô acordado.', 'bora vender?'], true);
    }
    function blink() {
      if (heroOn && !asleep) {
        bon.classList.add('blink');
        setTimeout(function () { bon.classList.remove('blink'); }, 130);
      }
      setTimeout(blink, 2200 + Math.random() * 3200);
    }

    if (!reduce) {
      window.addEventListener('pointermove', function (e) { aim(e.clientX, e.clientY); }, { passive: true });
      window.addEventListener('pointerdown', function (e) { aim(e.clientX, e.clientY); }, { passive: true });
      window.addEventListener('scroll', function () { if (heroOn) wake(); }, { passive: true });
      setTimeout(blink, 1800);
      idleT = setTimeout(sleep, 9000);
    }
    bon.addEventListener('click', function () {
      bon.classList.add('surprise');
      setTimeout(function () { bon.classList.remove('surprise'); }, 700);
      say(['ei! isso faz cócegas.', 'me chama no whatsapp ;)'], true);
    });
    onView(hero, function (v) { heroOn = v; });
  }

  /* ---------- terminal que digita ---------- */
  var term = $('[data-term]');
  if (term && !reduce) {
    var base = [
      'oi! eu sou o filipe.',
      'gestor de tráfego em palmas/to.',
      'meta ads, google ads e páginas que vendem.',
      'role pra ver as marcas que eu atendo ↓'
    ];
    var queue = base.slice(), idx = 0, typing = 0, extra = null;
    function run(line, done) {
      var i = term.textContent.length;
      clearTimeout(typing);
      (function del() {
        if (i > 0) { term.textContent = term.textContent.slice(0, --i); typing = setTimeout(del, 18); return; }
        var j = 0;
        (function add() {
          if (j <= line.length) { term.textContent = line.slice(0, j++); typing = setTimeout(add, 42); return; }
          typing = setTimeout(done, 2100);
        })();
      })();
    }
    function next() {
      if (!heroOn) { typing = setTimeout(next, 800); return; }
      var line;
      if (extra && extra.length) line = extra.shift();
      else { extra = null; line = queue[idx++ % queue.length]; }
      run(line, next);
    }
    say = function (lines, now) { extra = lines.slice(); if (now) next(); };
    typing = setTimeout(next, 1900);
  }

  /* ---------- clientes: roda, filtros e rastro ---------- */
  var stage = $('[data-stage]'), orbit = $('[data-orbit]');
  var cards = $$('[data-clients] .client');
  var filterBtns = $$('[data-filter]');
  var count = $('[data-count]');
  var tiles = [];

  if (orbit && cards.length) {
    cards.forEach(function (card, i) {
      var src = card.querySelector('.plate img');
      if (!src) return;
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'tile'; t.tabIndex = -1;
      t.setAttribute('aria-hidden', 'true');
      var img = document.createElement('img');
      img.src = src.getAttribute('src'); img.alt = '';
      img.loading = 'lazy'; img.decoding = 'async';
      if (src.className) img.className = src.className;
      t.appendChild(img);
      t._card = card; t._cat = card.getAttribute('data-cat');
      orbit.appendChild(t);
      tiles.push(t);
    });
    if (count) count.textContent = String(cards.length);
  }

  /* contagem de cada filtro */
  filterBtns.forEach(function (b) {
    var f = b.getAttribute('data-filter');
    var n = f === 'todos' ? cards.length : cards.filter(function (c) { return c.getAttribute('data-cat') === f; }).length;
    var sup = b.querySelector('sup'); if (sup) sup.textContent = n;
  });

  var active = 'todos';
  filterBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      active = b.getAttribute('data-filter');
      filterBtns.forEach(function (o) {
        var on = o === b; o.classList.toggle('is-on', on); o.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var n = 0;
      cards.forEach(function (c) {
        var show = active === 'todos' || c.getAttribute('data-cat') === active;
        c.hidden = !show; if (show) { n++; c.classList.add('in'); }
      });
      if (count) count.textContent = String(n);
      paint();
    });
  });

  var angle = 0, vel = 0, AUTO = lite ? 0 : 0.00018; /* rad por ms */
  var drag = null, rx = 300, ry = 46, running = false, last = 0;

  function measure() {
    if (!orbit) return;
    var w = orbit.clientWidth, h = orbit.clientHeight;
    rx = w < 720 ? Math.max(120, w * 0.4) : Math.max(160, Math.min(w * 0.3, 440));
    ry = Math.max(24, Math.min(h * 0.16, 90));
  }

  function paint() {
    var n = tiles.length; if (!n) return;
    var step = Math.PI * 2 / n;
    for (var i = 0; i < n; i++) {
      var a = angle + i * step;
      var s = Math.sin(a), c = Math.cos(a);
      var depth = (c + 1) / 2;               /* 1 = na frente, 0 = atrás */
      var t = tiles[i];
      var match = active === 'todos' || t._cat === active;
      var sc = 0.5 + 0.5 * depth;
      var op = match ? 0.28 + 0.72 * depth : 0.08;
      t.style.transform = 'translate3d(' + (s * rx).toFixed(1) + 'px,' + (c * ry).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      t.style.opacity = op.toFixed(2);
      var z = depth > 0.5 ? 60 + Math.round(depth * 40) : Math.round(depth * 40);
      if (t._z !== z) { t.style.zIndex = z; t._z = z; }
    }
  }

  /* rastro de pixels */
  var cv = $('[data-trail]'), ctx = cv && !lite ? cv.getContext('2d') : null;
  var px = [], dpr = Math.min(window.devicePixelRatio || 1, 1.5), cw = 0, ch = 0, G = 14;
  function sizeCanvas() {
    if (!ctx) return;
    var r = stage.getBoundingClientRect();
    cw = r.width; ch = r.height;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn(x, y) {
    if (!ctx) return;
    var r = stage.getBoundingClientRect();
    var gx = Math.floor((x - r.left) / G) * G, gy = Math.floor((y - r.top) / G) * G;
    for (var k = 0; k < 2; k++) {
      px.push({ x: gx + (Math.random() * 3 - 1 | 0) * G, y: gy + (Math.random() * 3 - 1 | 0) * G, life: 1, red: Math.random() < 0.55 });
    }
    if (px.length > 140) px.splice(0, px.length - 140);
    kick();
  }
  function drawTrail(dt) {
    if (!ctx) return false;
    ctx.clearRect(0, 0, cw, ch);
    if (!px.length) return false;
    for (var i = px.length - 1; i >= 0; i--) {
      var p = px[i];
      p.life -= dt / 650;
      if (p.life <= 0) { px.splice(i, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.red ? '#e8231b' : '#ffffff';
      ctx.fillRect(p.x, p.y, G - 2, G - 2);
    }
    ctx.globalAlpha = 1;
    return px.length > 0;
  }

  /* laço único: só roda com o palco na tela */
  var stageOn = false, slowFrames = 0, frames = 0;
  function loop(t) {
    var dt = last ? Math.min(t - last, 64) : 16;
    last = t;
    frames++;
    if (frames < 120 && dt > 30) slowFrames++;
    if (frames === 120 && slowFrames > 40) { ctx = null; AUTO = AUTO * 0.6; } /* aparelho engasgando: tira o rastro */

    if (!drag) {
      vel += (AUTO - vel) * Math.min(1, dt / 900);
      angle += vel * dt;
    }
    paint();
    var trailAlive = drawTrail(dt);
    var moving = drag || AUTO > 0 || Math.abs(vel) > 0.000005 || trailAlive;
    if (stageOn && moving) requestAnimationFrame(loop);
    else { running = false; last = 0; }
  }
  function kick() {
    if (running || !stageOn) return;
    running = true; requestAnimationFrame(loop);
  }

  if (orbit && tiles.length) {
    measure(); paint();
    var rT;
    window.addEventListener('resize', function () {
      clearTimeout(rT);
      rT = setTimeout(function () { measure(); sizeCanvas(); paint(); }, 150);
    });
    onView(stage, function (v) {
      stageOn = v;
      if (v) { measure(); sizeCanvas(); kick(); }
    }, '100px');

    /* arrastar pra girar (vertical continua rolando a página no celular) */
    var moved = 0;
    orbit.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, t: performance.now(), v: 0 };
      moved = 0;
      orbit.classList.add('is-drag');
      kick();
    });
    window.addEventListener('pointermove', function (e) {
      if (stageOn && (fine || drag)) spawn(e.clientX, e.clientY);
      if (!drag) return;
      var now = performance.now();
      var dx = e.clientX - drag.x;
      moved += Math.abs(dx);
      var da = dx / rx;
      angle += da;
      drag.v = da / Math.max(1, now - drag.t);
      drag.x = e.clientX; drag.t = now;
    }, { passive: true });
    function release() {
      if (!drag) return;
      vel = Math.max(-0.006, Math.min(0.006, drag.v));
      drag = null;
      orbit.classList.remove('is-drag');
      kick();
    }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    /* clique num logo leva ao cartão */
    orbit.addEventListener('click', function (e) {
      if (moved > 6) return;
      var t = e.target.closest ? e.target.closest('.tile') : null;
      if (!t || !t._card) return;
      if (t._card.hidden) { var all = $('[data-filter="todos"]'); if (all) all.click(); }
      t._card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      t._card.classList.add('in', 'flash');
      setTimeout(function () { t._card.classList.remove('flash'); }, 1400);
    });
  }

  /* ---------- revelação ao rolar ---------- */
  var rev = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    rev.forEach(function (el) { io.observe(el); });
  } else {
    rev.forEach(function (el) { el.classList.add('in'); });
  }
  /* rede de segurança: nada fica invisível se algo falhar */
  setTimeout(function () { rev.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }); }, 2500);
})();
