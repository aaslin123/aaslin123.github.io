(function () {
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('yr').textContent = new Date().getFullYear();

  /* Mobile menu */
  var menu = document.getElementById('menu');

  /* Scroll progress + active link */
  var prog = document.getElementById('progress');
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.setProperty('--p', h > 0 ? Math.min(1, window.scrollY / h) : 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var links = {};
  [].forEach.call(menu.querySelectorAll('a'), function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); links[k].removeAttribute('aria-current'); });
          var a = links[e.target.id]; if (a) { a.classList.add('active'); a.setAttribute('aria-current', 'true'); }
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    [].forEach.call(document.querySelectorAll('main section'), function (s) { spy.observe(s); });

    /* Entrance + skill bars */
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    [].forEach.call(document.querySelectorAll('.rise'), function (el) { io.observe(el); });

    var bars = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { fill(e.target); bars.unobserve(e.target); } });
    }, { threshold: 0.4 });
    [].forEach.call(document.querySelectorAll('.bar > i'), function (b) { bars.observe(b); });
  } else {
    [].forEach.call(document.querySelectorAll('.rise'), function (el) { el.classList.add('in'); });
    [].forEach.call(document.querySelectorAll('.bar > i'), fill);
  }
  function fill(bar) {
    bar.style.width = (+bar.dataset.level) + '%';
  }

  /* Copy email */
  var copyBtn = document.getElementById('copyEmail'), emailEl = document.getElementById('email');
  function selectEmail() { var r = document.createRange(); r.selectNodeContents(emailEl); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  copyBtn.addEventListener('click', function () {
    var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(emailEl.textContent.trim()).then(done, selectEmail);
    } else selectEmail();
  });

  var copyPhone = document.getElementById('copyPhone'), phoneEl = document.getElementById('phone');
  copyPhone.addEventListener('click', function () {
    var done = function () { copyPhone.textContent = 'Copied'; setTimeout(function () { copyPhone.textContent = 'Copy'; }, 1600); };
    var sel = function () { var r = document.createRange(); r.selectNodeContents(phoneEl); var g = getSelection(); g.removeAllRanges(); g.addRange(r); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(phoneEl.textContent.trim()).then(done, sel);
    } else sel();
  });

  /* Contact form: there is no server here, so the message is copied for pasting into an email.
     EDIT: to send for real, replace this handler with a fetch() to a form service (Formspree, Web3Forms...). */
  var form = document.getElementById('form'), status = document.getElementById('status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = form.name.value.trim(), m = form.email.value.trim(), msg = form.message.value.trim();
    status.className = 'status-msg';
    if (!n || !msg || !/^\S+@\S+\.\S+$/.test(m)) {
      status.classList.add('err');
      status.textContent = 'Please fill in your name, a valid email and a message.';
      return;
    }
    var text = 'From: ' + n + ' <' + m + '>\n\n' + msg;
    var note = 'Message copied. Paste it into an email to ' + emailEl.textContent.trim() + '.';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { status.textContent = note; }, function () { status.textContent = 'Could not copy automatically. Please email ' + emailEl.textContent.trim() + ' directly.'; });
    } else status.textContent = 'Please email ' + emailEl.textContent.trim() + ' directly.';
  });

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

  /* Pages: every menu item opens its own page (hash routes #about, #skills ...) */
  var pages = [].slice.call(document.querySelectorAll('.page'));
  function show(id) {
    pages.forEach(function (p) { p.classList.toggle('active', p.id === id); });
    Object.keys(links).forEach(function (k) {
      var on = k === id; links[k].classList.toggle('active', on);
      if (on) links[k].setAttribute('aria-current', 'page'); else links[k].removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
    var act = links[id];
    if (act && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = act.offsetLeft - (menu.clientWidth - act.offsetWidth) / 2;
    onScroll();
  }
  function route() {
    var id = decodeURIComponent(location.hash.slice(1)) || 'home';
    if (pages.some(function (p) { return p.id === id; })) show(id);
  }
  window.addEventListener('hashchange', route);
  route();
})();
