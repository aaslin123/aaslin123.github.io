(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  document.documentElement.classList.add('js');
  var vh = function () { return window.innerHeight; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* fade in on scroll */
  var fades = $$('.fade');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    fades.forEach(function (f) { io.observe(f); });
  } else fades.forEach(function (f) { f.classList.add('in'); });

  /* hero heading fits the screen width */
  var heroH = $('#heroH'), heroT = $('#heroT');
  function fit() {
    heroT.style.fontSize = '100px';
    var w = heroT.getBoundingClientRect().width;
    var target = heroH.clientWidth * 0.97;
    heroT.style.fontSize = (100 * target / w).toFixed(1) + 'px';
  }
  fit(); window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  /* portrait follows the mouse a little */
  var portrait = $('#portrait');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    document.addEventListener('mousemove', function (e) {
      var r = portrait.getBoundingClientRect(), pad = 150;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var near = Math.abs(dx) < r.width / 2 + pad && Math.abs(dy) < r.height / 2 + pad;
      portrait.style.transform = near ? 'translate3d(calc(-50% + ' + (dx / 3).toFixed(1) + 'px),' + (dy / 3).toFixed(1) + 'px,0)' : 'translateX(-50%)';
    });
  }

  /* menu: highlight section */
  var links = {}, secs = [];
  $$('#menu a').forEach(function (a) { var id = a.getAttribute('href').slice(1); links[id] = a; secs.push($('#' + id)); });
  function spy() {
    var y = vh() * 0.4, cur = 'home';
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) cur = s.id; });
    Object.keys(links).forEach(function (k) { links[k].classList.toggle('active', k === cur); links[k].setAttribute('aria-current', k === cur ? 'true' : 'false'); });
  }

  /* marquee rows: copy certificate pictures, then repeat each row 3 times */
  var cimgs = $$('.cimg img');
  $$('#marquee img[data-from]').forEach(function (im) { im.src = cimgs[+im.getAttribute('data-from')].src; });
  $$('.mrow').forEach(function (r) { var set = r.innerHTML; r.innerHTML = set + set + set; });
  /* marquee rows */
  var row1 = $('#row1'), row2 = $('#row2'), marq = $('#marquee');
  function marquee() {
    var top = marq.getBoundingClientRect().top + window.scrollY;
    var off = (window.scrollY - top + vh()) * 0.3;
    row1.style.transform = 'translate3d(' + (off - 200) + 'px,0,0)';
    row2.style.transform = 'translate3d(' + (-(off - 200)) + 'px,0,0)';
  }

  /* about text reveals letter by letter while scrolling */
  var at = $('#aboutText'), chars = [];
  (function () {
    var txt = at.textContent; at.textContent = ''; at.setAttribute('aria-label', txt);
    txt.split(' ').forEach(function (word, wi, arr) {
      var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
      word.split('').forEach(function (ch) { var c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); chars.push(c); });
      at.appendChild(w); if (wi < arr.length - 1) at.appendChild(document.createTextNode(' '));
    });
  })();
  function reveal() {
    var r = at.getBoundingClientRect(), n = chars.length, win = 8;
    var p = clamp((vh() * 0.8 - r.top) / (vh() * 0.6 + r.height), 0, 1) * (1 + win / n);
    for (var i = 0; i < n; i++) chars[i].style.opacity = (0.2 + 0.8 * clamp((p - i / n) * n / win, 0, 1)).toFixed(2);
  }

  /* certificate cards shrink as the next one comes up */
  var wraps = $$('.swrap'), cards = wraps.map(function (w) { return $('.scard', w); });
  wraps.forEach(function (w, i) { cards[i].style.top = (96 + i * 26) + 'px'; });
  function stack() {
    var h = vh();
    cards.forEach(function (c, i) {
      var s = 1;
      for (var j = i + 1; j < wraps.length; j++) s -= 0.04 * clamp((h - wraps[j].getBoundingClientRect().top) / (h * 0.85), 0, 1);
      c.style.transform = 'scale(' + s.toFixed(4) + ')';
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false; spy();
      if (!reduce) { marquee(); stack(); }
      reveal();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  spy(); marquee(); reveal(); stack();
  if (reduce) { chars.forEach(function (c) { c.style.opacity = 1; }); }

  /* copy buttons */
  function copyText(t, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); });
    else done(false);
  }
  $$('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-copy'), function (ok) { b.textContent = ok ? 'Copied' : 'Select it'; setTimeout(function () { b.textContent = 'Copy'; }, 1800); });
    });
  });
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('#fName').value.trim(), m = $('#fMsg').value.trim(), st = $('#status');
    if (!n || !m) { st.textContent = 'Please write your name and a message first.'; return; }
    copyText('From: ' + n + '\n\n' + m, function (ok) { st.textContent = ok ? 'Copied. Now paste it in an email to aaslin49@gmail.com' : 'Could not copy. Please select your message and copy it.'; });
  });
  $('#yr').textContent = new Date().getFullYear();

/* ---------- Intro animation ---------- */
  var intro = document.getElementById('intro');
  if (intro) {
    if (reduce) { intro.remove(); }
    else {
      var endIntro = function () {
        if (!intro.parentNode || intro.classList.contains('leaving')) return;
        intro.classList.add('leaving');
        try { sessionStorage.setItem('intro-seen', '1'); } catch (e) {}
        setTimeout(function () { if (intro.parentNode) intro.remove(); }, 500);
      };
      intro.addEventListener('click', endIntro);
      document.addEventListener('keydown', endIntro, { once: true });
      setTimeout(endIntro, 2900);
    }
  }

  /* ---------- Music toggle ---------- */
  var MUSIC_URL = ''; // EDIT: to play your own song, upload it next to index.html and write its name here, e.g. 'music.mp3'
  var mbtn = document.getElementById('music'), mlbl = document.getElementById('musicLbl');
  var mOn = false, ac = null, master, bus, mTimer, mStep = 0, mNext = 0, songEl = null;
  var chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function setupAudio() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; lp.Q.value = .6;
    var dl = ac.createDelay(1); dl.delayTime.value = .36;
    var fb = ac.createGain(); fb.gain.value = .38; var wet = ac.createGain(); wet.gain.value = .45;
    lp.connect(master); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master); master.connect(ac.destination);
    bus = lp; return true;
  }
  function tone(m, t, dur, type, vol) {
    var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .05);
  }
  function sched() {
    var beat = .17;
    while (mNext < ac.currentTime + .5) {
      var k = mStep % 16, ch = chords[Math.floor(mStep / 16) % 4];
      if (k === 0) { tone(ch[0] - 24, mNext, beat * 15, 'sine', .22); ch.forEach(function (m) { tone(m - 12, mNext, beat * 15, 'sawtooth', .035); }); }
      if (k % 2 === 0) tone(ch[(k / 2) % 3] + 12 + (k === 12 ? 12 : 0), mNext, beat * 2.2, 'triangle', .09);
      if (k === 6 || k === 14) tone(ch[2] + 24, mNext, beat * 1.6, 'sine', .045);
      mNext += beat; mStep++;
    }
  }
  function musicStart() {
    if (MUSIC_URL) {
      try { songEl = songEl || Object.assign(new Audio(MUSIC_URL), { loop: true, volume: .5 }); songEl.play(); } catch (e) {}
      return true;
    }
    if (!ac && !setupAudio()) return false;
    ac.resume(); mNext = ac.currentTime + .08;
    master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(master.gain.value, ac.currentTime); master.gain.linearRampToValueAtTime(.45, ac.currentTime + 1.2);
    clearInterval(mTimer); mTimer = setInterval(sched, 120); return true;
  }
  function musicStop() {
    if (MUSIC_URL) { if (songEl) songEl.pause(); return; }
    if (!ac) return;
    clearInterval(mTimer); master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(master.gain.value, ac.currentTime); master.gain.linearRampToValueAtTime(0, ac.currentTime + .4);
    setTimeout(function () { if (!mOn) ac.suspend(); }, 600);
  }
  mbtn.addEventListener('click', function () {
    var next = !mOn;
    if (next && !musicStart()) { mlbl.textContent = 'No audio'; return; }
    if (!next) musicStop();
    mOn = next;
    mbtn.classList.toggle('on', mOn); mbtn.setAttribute('aria-pressed', String(mOn));
    mbtn.setAttribute('aria-label', mOn ? 'Pause background music' : 'Play background music');
    mlbl.textContent = mOn ? 'Music on' : 'Music off';
  });
  document.addEventListener('visibilitychange', function () {
    if (!ac || MUSIC_URL) return;
    if (document.hidden) ac.suspend(); else if (mOn) ac.resume();
  });

  /* ---------- Custom cursor (mouse devices only) ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    var dot = document.getElementById('cDot'), ring = document.getElementById('cRing'), de = document.documentElement;
    var mx = -100, my = -100, rx = -100, ry = -100;
    de.classList.add('has-cursor');
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY; de.classList.add('cursor-on');
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.classList.toggle('hover', !!(e.target.closest && e.target.closest('a, button, input, textarea, .card')));
    });
    document.addEventListener('mousedown', function () { ring.classList.add('down'); });
    document.addEventListener('mouseup', function () { ring.classList.remove('down'); });
    document.addEventListener('mouseleave', function () { de.classList.remove('cursor-on'); });
    (function follow() { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)'; requestAnimationFrame(follow); })();
  }

  /* ---------- Secret screen ---------- */
  var egg = document.getElementById('egg'), rain = document.getElementById('rain'), eggRaf, eggT;
  function eggOpen() {
    if (!egg.hidden) return;
    egg.hidden = false;
    var x = rain.getContext('2d'), w = rain.width = innerWidth, h = rain.height = innerHeight, fs = 16, cols = Math.ceil(w / fs), drops = [], chars = '01<>/{}$#ASLIN'.split('');
    for (var i = 0; i < cols; i++) drops.push(Math.random() * -40);
    function frame() {
      x.fillStyle = 'rgba(5,5,5,.14)'; x.fillRect(0, 0, w, h); x.font = fs + 'px monospace';
      for (var i = 0; i < cols; i++) {
        x.fillStyle = i % 3 === 0 ? '#fff21a' : '#a66bff';
        x.fillText(chars[Math.floor(Math.random() * chars.length)], i * fs, drops[i] * fs);
        if (drops[i] * fs > h && Math.random() > .975) drops[i] = 0;
        drops[i]++;
      }
      eggRaf = requestAnimationFrame(frame);
    }
    if (!reduce) frame();
    eggT = setTimeout(eggClose, 9000);
  }
  function eggClose() { if (egg.hidden) return; cancelAnimationFrame(eggRaf); clearTimeout(eggT); egg.hidden = true; }
  egg.addEventListener('click', eggClose);
  var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], sp = 0;
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { eggClose(); return; }
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === seq[sp]) { sp++; if (sp === seq.length) { sp = 0; eggOpen(); } } else sp = k === seq[0] ? 1 : 0;
  });
  var taps = 0, tapT;
  document.querySelector('.brand').addEventListener('click', function () {
    taps++; clearTimeout(tapT); tapT = setTimeout(function () { taps = 0; }, 1800);
    if (taps >= 5) { taps = 0; eggOpen(); }
  });

  
})();
