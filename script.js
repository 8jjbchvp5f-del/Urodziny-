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
     1. TORT: zdmuchnij albo stuknij świeczki
     ====================================================== */
  var candles = [$('c2'), $('c3')];
  var flames = candles.map(function (c) { return c.querySelector('.flame'); });
  var out = 0, cakeDone = false;

  // podpowiedź pojawia się po chwili
  setTimeout(function () { blowBtn.classList.add('show'); }, 4200);

  function snuff(c) {
    if (c.classList.contains('out')) return;
    c.classList.add('out');
    out++;
    if (out === candles.length) finishCake();
  }
  candles.forEach(function (c) { c.addEventListener('click', function () { snuff(c); }); });

  function lean(l) {
    flames.forEach(function (f, i) {
      if (candles[i].classList.contains('out')) return;
      f.style.transform = l > 0.02 ? 'skewX(' + (-l * 24).toFixed(1) + 'deg) scale(' + (1 - l * 0.28).toFixed(2) + ',' + (1 + l * 0.1).toFixed(2) + ')' : '';
    });
  }

  function blowOut() {
    stopMic();
    snuff(candles[0]);
    setTimeout(function () { snuff(candles[1]); }, 280);
  }

  function finishCake() {
    cakeDone = true;
    stopMic();
    vignette.classList.add('off');
    warm.classList.add('off');
    blowBtn.classList.add('gone');
    setTimeout(function () { scene.classList.add('cake-done'); }, 650);
    setTimeout(function () { scene.classList.add('swap'); }, 2500);
  }

  /* --- mikrofon: wykrywanie dmuchnięcia --- */
  var micStream = null, audioCtx = null, analyser = null, raf = 0, listening = false;

  function micFallback() {
    listening = false;
    blowBtn.classList.remove('listening');
    blowLabel.textContent = 'Stuknij płomienie';
  }

  function startMic() {
    if (listening || cakeDone) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micFallback(); return; }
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
        listening = true;
        blowBtn.classList.add('listening');
        blowLabel.textContent = 'Dmuchnij w telefon…';
        listen();
      })
      .catch(micFallback);
  }

  function listen() {
    var buf = new Float32Array(analyser.fftSize);
    var frames = 0, base = 0, above = 0, last = performance.now();

    (function frame() {
      if (!listening || cakeDone) return;
      raf = requestAnimationFrame(frame);
      analyser.getFloatTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      var rms = Math.sqrt(sum / buf.length);
      var now = performance.now(), dt = now - last;
      last = now;

      if (frames < 25) { base += rms / 25; frames++; return; }   // kalibracja ciszy

      var thr = Math.max(0.07, base * 3.2);
      lean(Math.min(1, Math.max(0, (rms - thr * 0.4) / (thr * 1.6))));
      if (rms > thr) above += dt; else above = Math.max(0, above - dt * 0.6);
      if (above > 420) blowOut();
    })();
  }

  function stopMic() {
    listening = false;
    cancelAnimationFrame(raf);
    lean(0);
    if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; }
    if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
  }

  blowBtn.addEventListener('click', startMic);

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

  /* ======================================================
     5. MAPA BUDAPESZTU
     ====================================================== */
  var COMMONS = 'https://commons.wikimedia.org/wiki/';
  function commonsImg(file) { return COMMONS + 'Special:FilePath/' + encodeURIComponent(file.replace(/ /g, '_')) + '?width=1000'; }
  function commonsPage(file) { return COMMONS + 'File:' + encodeURIComponent(file.replace(/ /g, '_')); }

  // x, y to współrzędne na mapie (viewBox 360 x 480); day: 0 = baza, 1 = piątek, 2 = sobota, 3 = niedziela
  var STOPS = [
    { id: 'hotel',  name: 'Hilton Budapest',            x: 136, y: 240, day: 0, type: 'hotel', local: 'hotel.jpg' },
    { id: 'bastion',name: 'Baszta Rybacka',             x: 160, y: 212, day: 1, file: "Fisherman's Bastion, Budapest, Hungary.jpg" },
    { id: 'cruise', name: 'Rejs po Dunaju',             x: 196, y: 140, day: 1, file: 'Hungarian Parliament Building, Budapest, Hungary-2548 - Start of the Night Cruise (7814823114).jpg' },
    { id: 'rink',   name: 'Lodowisko',                  x: 296, y: 130, day: 2, file: 'Ice skating in front of the castle of Vajdahunyad - Budapest.jpg' },
    { id: 'baths',  name: 'Termy Széchenyi',            x: 326, y: 96,  day: 2, file: "Budapest Termy Szechenyi'ego 1.jpg" },
    { id: 'parl',   name: 'Parlament',                  x: 230, y: 178, day: 3, file: '2016-10-14 Hungary, Budapest DSC 0047 DxO.jpg' },
    { id: 'chain',  name: 'Most Łańcuchowy',            x: 186, y: 262, day: 3, file: 'Budapest Chain Bridge nighttime.jpg' },
    { id: 'market', name: 'Hala Targowa',               x: 226, y: 372, day: 3, file: 'Great Market Hall Budapest.jpg' }
  ];
  STOPS.forEach(function (s) { s.src = s.local ? s.local : commonsImg(s.file); });

  var pinsEl = $('pins'), routeEl = $('route'), chips = $('chips');
  var photoBox = $('photo'), photoImg = $('photoImg');
  var placeName = $('placeName'), placeCount = $('placeCount');
  var prevBtn = $('prevBtn'), nextBtn = $('nextBtn'), infoBtn = $('infoBtn'), credits = $('credits'), creditList = $('creditList');
  var day = 0, cur = 0, pinEls = {}, preloaded = false;

  var PIN_PATH = 'M15 37 C15 37 2 22 2 14 A13 13 0 0 1 28 14 C28 22 15 37 15 37Z';
  STOPS.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pin' + (s.type === 'hotel' ? ' hotel' : '');
    b.style.left = (s.x / 360 * 100) + '%';
    b.style.top = (s.y / 480 * 100) + '%';
    b.style.setProperty('--d', (0.4 + i * 0.09) + 's');
    b.setAttribute('aria-label', s.name);
    var fill = s.type === 'hotel' ? 'url(#pgGold)' : 'url(#pgRose)';
    b.innerHTML =
      '<svg viewBox="0 0 30 38" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="pgRose' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4a3bb"/><stop offset="1" stop-color="#d4577d"/></linearGradient>' +
          '<linearGradient id="pgGold' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9cf9a"/><stop offset="1" stop-color="#b98a5e"/></linearGradient>' +
        '</defs>' +
        '<path d="' + PIN_PATH + '" fill="url(#' + (s.type === 'hotel' ? 'pgGold' : 'pgRose') + i + ')"/>' +
        '<circle cx="15" cy="14" r="8.2" fill="#fffdf8"/>' +
        (s.type === 'hotel' ? '<path d="M10 18v-6l5-3.6 5 3.6v6M13 18v-3.6h4V18" fill="none" stroke="#b98a5e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
      '</svg>' +
      '<span class="pin-n"></span>';
    b.addEventListener('click', function () { select(visible().indexOf(s)); });
    pinsEl.appendChild(b);
    pinEls[s.id] = b;
  });

  function visible() {
    if (day === 0) return STOPS.slice();
    return [STOPS[0]].concat(STOPS.filter(function (s) { return s.day === day; }));
  }

  function renderMap() {
    var list = visible(), n = 0;
    STOPS.forEach(function (s) {
      var el = pinEls[s.id];
      var inDay = day === 0 || s.day === day || s.type === 'hotel';
      el.classList.toggle('dim', !inDay);
      el.querySelector('.pin-n').textContent = (day !== 0 && s.type !== 'hotel' && inDay) ? ++n : '';
    });
    if (day === 0) { routeEl.classList.remove('show'); return; }
    var d = list.map(function (s, i) { return (i ? 'L' : 'M') + s.x + ' ' + (s.y - 2); }).join(' ');
    routeEl.setAttribute('d', d);
    routeEl.classList.remove('show');
    void routeEl.getBoundingClientRect();
    routeEl.classList.add('show');
  }

  var token = 0;
  function showPhoto(s) {
    var my = ++token;
    photoImg.classList.remove('in');
    photoBox.classList.remove('empty');
    photoBox.classList.add('loading');
    var im = new Image();
    im.onload = function () {
      if (my !== token) return;
      photoBox.classList.remove('loading');
      photoImg.src = s.src;
      photoImg.alt = s.name;
      void photoImg.offsetWidth;
      photoImg.classList.add('in');
    };
    im.onerror = function () {
      if (my !== token) return;
      photoBox.classList.remove('loading');
      photoImg.removeAttribute('src');
      photoBox.classList.add('empty');
    };
    im.src = s.src;
  }

  function select(i) {
    var list = visible();
    if (i < 0) i = 0;
    cur = (i + list.length) % list.length;
    var s = list[cur];
    STOPS.forEach(function (t) { pinEls[t.id].classList.toggle('on', t === s); });
    placeName.parentNode.classList.add('swap');
    setTimeout(function () {
      placeName.textContent = s.name;
      placeCount.textContent = (cur + 1) + ' / ' + list.length;
      placeName.parentNode.classList.remove('swap');
    }, 180);
    showPhoto(s);
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    day = parseInt(b.getAttribute('data-day'), 10);
    chips.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
    renderMap();
    select(day === 0 ? 0 : 1);
  });
  prevBtn.addEventListener('click', function () { select(cur - 1); });
  nextBtn.addEventListener('click', function () { select(cur + 1); });

  // przesunięcie palcem po karcie
  var tx = null;
  $('place').addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  $('place').addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) select(cur + (dx < 0 ? 1 : -1));
  });

  // źródła zdjęć
  STOPS.forEach(function (s) {
    if (!s.file) return;
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = commonsPage(s.file); a.target = '_blank'; a.rel = 'noopener';
    a.textContent = s.name;
    li.appendChild(a);
    creditList.appendChild(li);
  });
  infoBtn.addEventListener('click', function () { credits.hidden = !credits.hidden; });

  function preloadPhotos() {
    if (preloaded) return;
    preloaded = true;
    STOPS.forEach(function (s) { var im = new Image(); im.src = s.src; });
  }
  // zdjęcia zaczynają się ładować, gdy tylko pojawi się bilet
  new MutationObserver(function () { if (gift.classList.contains('show')) preloadPhotos(); })
    .observe(gift, { attributes: true, attributeFilter: ['class'] });

  renderMap();
  select(0);
})();
