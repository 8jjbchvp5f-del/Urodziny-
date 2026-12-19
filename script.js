(function () {
  'use strict';

  var bg = document.getElementById('bg');
  var envelope = document.getElementById('envelope');
  var overlay = document.getElementById('overlay');
  var stage = document.getElementById('stage');
  var hint = document.getElementById('hint');
  var closeBtn = document.getElementById('closeBtn');

  var FLOWER_COLORS = ['#f48fb1', '#f8bbd0', '#ce93d8', '#ffab91', '#fff176', '#ffffff', '#ff80ab', '#b39ddb'];
  var CAT_COLORS = ['#f6b26b', '#b8b8c8', '#5d5560', '#fff3e0', '#d9a066', '#e8e0d5'];

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* ---------- Ozdoby dookoła strony ---------- */
  function buildDecorations() {
    bg.innerHTML = '';
    var w = window.innerWidth;
    var mobile = w < 700;
    var count = mobile ? 22 : 38;

    // Strefa środkowa, w której leży treść - tam nie stawiamy ozdób
    var zone = mobile
      ? { x1: 6, x2: 94, y1: 12, y2: 84 }
      : { x1: 24, x2: 76, y1: 8, y2: 92 };

    var placed = 0, tries = 0;
    while (placed < count && tries < 600) {
      tries++;
      var x = rand(-2, 96), y = rand(-2, 94);
      var inside = x > zone.x1 && x < zone.x2 && y > zone.y1 && y < zone.y2;
      if (inside) continue;

      var isCat = Math.random() < 0.22;
      var size = isCat ? rand(mobile ? 38 : 48, mobile ? 62 : 84) : rand(mobile ? 28 : 34, mobile ? 56 : 78);

      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'deco');
      svg.style.left = x + 'vw';
      svg.style.top = y + 'vh';
      svg.style.width = size + 'px';
      svg.style.height = size + 'px';
      svg.style.color = isCat ? pick(CAT_COLORS) : pick(FLOWER_COLORS);
      svg.style.setProperty('--rot', rand(-25, 25).toFixed(0) + 'deg');
      svg.style.setProperty('--dur', rand(5, 10).toFixed(1) + 's');
      svg.style.setProperty('--delay', (-rand(0, 8)).toFixed(1) + 's');

      var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', isCat ? '#cat' : '#flower');
      svg.appendChild(use);
      bg.appendChild(svg);
      placed++;
    }
  }

  /* ---------- Spadające płatki / serduszka / kotki ---------- */
  function rain(amount) {
    var items = ['🌸', '🌷', '🌼', '💖', '🐱', '🌺', '✨', '🐾'];
    for (var i = 0; i < amount; i++) {
      (function (i) {
        setTimeout(function () {
          var el = document.createElement('span');
          el.className = 'fall';
          el.textContent = pick(items);
          el.style.left = rand(0, 100) + 'vw';
          el.style.fontSize = rand(18, 36) + 'px';
          el.style.setProperty('--dx', rand(-80, 80) + 'px');
          el.style.setProperty('--r', rand(-540, 540) + 'deg');
          el.style.animationDuration = rand(3.5, 7) + 's';
          document.body.appendChild(el);
          setTimeout(function () { el.remove(); }, 8000);
        }, i * 90);
      })(i);
    }
  }

  /* ---------- Otwieranie koperty ---------- */
  var busy = false;

  function openEnvelope() {
    if (busy || envelope.classList.contains('open')) return;
    busy = true;
    envelope.classList.add('open');
    hint.style.visibility = 'hidden';

    // po wysunięciu listu - powiększ go na cały ekran
    setTimeout(function () {
      stage.classList.add('dim');
      overlay.classList.add('show');
      overlay.setAttribute('aria-hidden', 'false');
      rain(34);
      busy = false;
    }, 1700);
  }

  function closeLetter() {
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    stage.classList.remove('dim');
    envelope.classList.remove('open');
    hint.style.visibility = 'visible';
    hint.textContent = 'Kliknij jeszcze raz, żeby przeczytać ponownie 💌';
  }

  envelope.addEventListener('click', openEnvelope);
  envelope.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); }
  });
  closeBtn.addEventListener('click', closeLetter);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('show')) closeLetter();
  });

  /* ---------- Start ---------- */
  buildDecorations();
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildDecorations, 250);
  });
})();
