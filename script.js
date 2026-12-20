(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function onAct(el, fn) {
    el.addEventListener('click', fn);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); }
    });
  }

  var stage = $('stage'), scene = $('scene'), vignette = $('vignette'), warm = $('warm');
  var blowBtn = $('blowBtn'), blowLabel = $('blowLabel');
  var envelope = $('envelope'), overlay = $('overlay'), closeBtn = $('closeBtn');
  var giftWrap = $('giftWrap'), giftBox = $('giftBox'), cat = $('cat');
  var gift = $('gift'), stub = $('stub'), planBtn = $('planBtn'), trip = $('trip'), glow = $('glow');

  /* ---------- Tytuł litera po literze ---------- */
  document.querySelectorAll('[data-split]').forEach(function (el, row) {
    var txt = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < txt.length; i++) {
      var s = document.createElement('span');
      s.className = 'l';
      s.textContent = txt.charAt(i);
      s.style.animationDelay = (0.2 + row * 0.75 + i * 0.075) + 's';
      el.appendChild(s);
    }
  });

  /* ======================================================
     1. TORT: świeczki gasną tylko od dmuchnięcia w mikrofon
     ====================================================== */
  var candles = [$('c2'), $('c3')];
  var flames = candles.map(function (c) { return c.querySelector('.flame'); });
  var out = 0, cakeDone = false;
  var skipBtn = $('skipBtn');

  setTimeout(function () { blowBtn.classList.add('show'); }, 3000);
  // awaryjnie, gdyby mikrofon nie działał: dyskretny przycisk po ok. 20 s
  setTimeout(function () { if (!cakeDone) skipBtn.classList.add('show'); }, 23000);

  function snuff(c) {
    if (c.classList.contains('out')) return;
    c.classList.add('out');
    out++;
    if (out === candles.length) finishCake();
  }

  function lean(l) {
    flames.forEach(function (f, i) {
      if (candles[i].classList.contains('out')) return;
      f.style.transform = l > 0.02 ? 'skewX(' + (-l * 24).toFixed(1) + 'deg) scale(' + (1 - l * 0.28).toFixed(2) + ',' + (1 + l * 0.1).toFixed(2) + ')' : '';
    });
  }

  function blowOut() {
    stopMic();
    snuff(candles[0]);
    setTimeout(function () { snuff(candles[1]); }, 300);
  }

  function finishCake() {
    cakeDone = true;
    stopMic();
    vignette.classList.add('off');
    warm.classList.add('off');
    blowBtn.classList.add('gone');
    skipBtn.classList.add('gone');
    setTimeout(function () { scene.classList.add('cake-done'); }, 650);
    setTimeout(function () { scene.classList.add('swap'); }, 2600);
  }

  /* --- mikrofon: wykrywanie dmuchnięcia --- */
  var micStream = null, audioCtx = null, analyser = null, raf = 0, listening = false, starting = false;

  function labelNeedMic() {
    listening = false; starting = false;
    blowBtn.classList.remove('listening');
    blowLabel.textContent = 'Włącz mikrofon i dmuchnij';
  }

  function startMic() {
    if (listening || starting || cakeDone) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { labelNeedMic(); return; }
    starting = true;
    blowLabel.textContent = 'Pozwól na mikrofon…';
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      .then(function (stream) {
        micStream = stream;
        var AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        audioCtx.createMediaStreamSource(stream).connect(analyser);
        listening = true; starting = false;
        blowBtn.classList.add('listening');
        blowLabel.textContent = audioCtx.state === 'running' ? 'Dmuchnij w telefon…' : 'Stuknij ekran i dmuchnij';
        listen();
      })
      .catch(labelNeedMic);
  }

  // niektóre telefony wznawiają dźwięk dopiero po dotknięciu ekranu
  document.addEventListener('pointerdown', function () {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  });

  function listen() {
    var buf = new Float32Array(analyser.fftSize);
    var frames = 0, base = 0, above = 0, last = performance.now();

    (function frame() {
      if (!listening || cakeDone) return;
      raf = requestAnimationFrame(frame);
      if (audioCtx.state !== 'running') return;
      if (blowLabel.textContent === 'Stuknij ekran i dmuchnij') blowLabel.textContent = 'Dmuchnij w telefon…';

      analyser.getFloatTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      var rms = Math.sqrt(sum / buf.length);
      var now = performance.now(), dt = now - last;
      last = now;

      if (frames < 25) { base += rms / 25; frames++; return; }   // kalibracja ciszy

      var thr = Math.max(0.06, base * 3.2);
      lean(Math.min(1, Math.max(0, (rms - thr * 0.4) / (thr * 1.6))));
      if (rms > thr) above += dt; else above = Math.max(0, above - dt * 0.6);
      if (above > 380) blowOut();
    })();
  }

  function stopMic() {
    listening = false; starting = false;
    cancelAnimationFrame(raf);
    lean(0);
    if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; }
    if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
  }

  blowBtn.addEventListener('click', startMic);
  skipBtn.addEventListener('click', blowOut);
  setTimeout(startMic, 2400);      // prośba o mikrofon pojawia się sama

  /* ======================================================
     2. STÓŁ: koperta z życzeniami
     ====================================================== */
  var busy = false, read = false;

  function showLetter() {
    stage.classList.add('dim');
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
  }

  function openEnvelope() {
    if (busy || !scene.classList.contains('swap')) return;
    busy = true;
    envelope.classList.add('open');
    setTimeout(showLetter, 1500);
  }

  function closeLetter() {
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    stage.classList.remove('dim');
    setTimeout(function () { envelope.classList.remove('open'); busy = false; }, 600);
    if (!read) {
      read = true;
      scene.classList.add('read');
      setTimeout(function () { giftWrap.classList.add('unlocked'); }, 1100);
    }
  }

  onAct(envelope, openEnvelope);
  closeBtn.addEventListener('click', closeLetter);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('show')) closeLetter();
  });

  /* ======================================================
     3. PREZENT: rozwiązanie kokardy i rozbłysk
     ====================================================== */
  var opened = false;

  function openGift() {
    if (opened || !scene.classList.contains('swap')) return;

    if (!read) {                         // jeszcze zamknięty - najpierw list
      giftWrap.classList.add('nope');
      setTimeout(function () { giftWrap.classList.remove('nope'); }, 650);
      return;
    }
    opened = true;
    giftWrap.classList.add('opening');

    setTimeout(function () {
      var r = giftBox.getBoundingClientRect();
      glow.style.left = (r.left + r.width / 2) + 'px';
      glow.style.top = (r.top + r.height * 0.25) + 'px';
      glow.classList.add('go');
    }, 1900);

    setTimeout(function () {
      stage.classList.add('gone');
      gift.scrollTop = 0;
      gift.classList.add('show');
      gift.setAttribute('aria-hidden', 'false');
    }, 2750);

    setTimeout(function () { glow.classList.add('fade'); }, 2850);
  }
  onAct(giftBox, openGift);

  /* ---------- Kotek: stuknij, a zamrucz ---------- */
  function heart() {
    var h = document.createElement('span');
    h.className = 'heart';
    h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z"/></svg>';
    h.style.left = (58 + Math.random() * 34) + '%';
    h.style.top = '-8%';
    h.style.setProperty('--hx', (Math.random() * 30 - 15).toFixed(0) + 'px');
    giftWrap.appendChild(h);
    setTimeout(function () { h.remove(); }, 1800);
  }
  cat.addEventListener('click', function (e) {
    e.stopPropagation();
    cat.classList.add('purr');
    setTimeout(function () { cat.classList.remove('purr'); }, 1400);
    for (var i = 0; i < 3; i++) setTimeout(heart, i * 260);
  });

  /* ======================================================
     4. BILET i PLAN WYJAZDU
     ====================================================== */
  function tear() { stub.classList.add('torn'); }
  onAct(stub, tear);

  planBtn.addEventListener('click', function () {
    trip.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  var items = gift.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { root: gift, threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Kafelki: po stuknięciu ikona ożywa ---------- */
  gift.querySelectorAll('.act').forEach(function (t) {
    t.addEventListener('click', function () {
      t.classList.remove('go');
      void t.offsetWidth;
      t.classList.add('go');
      setTimeout(function () { t.classList.remove('go'); }, 2400);
    });
  });

  /* ---------- Licznik dni do wyjazdu ---------- */
  (function () {
    var el = $('daysLeft'), lab = $('daysLabel');
    var target = new Date(2027, 0, 14).getTime();
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var d = Math.round((target - now.getTime()) / 86400000);
    if (d <= 0) { el.textContent = '✈'; lab.textContent = d === 0 ? 'wyjazd jest dziś' : 'wyjazd trwa'; return; }
    el.textContent = d;
    lab.textContent = d === 1 ? 'dzień do wyjazdu' : 'dni do wyjazdu';
  })();
})();
