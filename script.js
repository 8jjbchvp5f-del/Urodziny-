(function () {
  'use strict';

  var envelope = document.getElementById('envelope');
  var overlay = document.getElementById('overlay');
  var stage = document.getElementById('stage');
  var nextBtn = document.getElementById('nextBtn');
  var gift = document.getElementById('gift');
  var stub = document.getElementById('stub');
  var planBtn = document.getElementById('planBtn');
  var trip = document.getElementById('trip');
  var busy = false;

  /* ---------- Koperta -> list ---------- */
  function openEnvelope() {
    if (busy || envelope.classList.contains('open')) return;
    busy = true;
    envelope.classList.add('open');

    // po wysunięciu listu - powiększ go na cały ekran
    setTimeout(function () {
      stage.classList.add('dim');
      overlay.classList.add('show');
      overlay.setAttribute('aria-hidden', 'false');
    }, 1700);
  }

  envelope.addEventListener('click', openEnvelope);
  envelope.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); }
  });

  /* ---------- List -> prezent (bilet) ---------- */
  nextBtn.addEventListener('click', function () {
    overlay.classList.add('leave');
    overlay.setAttribute('aria-hidden', 'true');
    stage.classList.add('gone');

    setTimeout(function () {
      gift.scrollTop = 0;
      gift.classList.add('show');
      gift.setAttribute('aria-hidden', 'false');
    }, 500);
  });

  /* ---------- Odrywanie odcinka biletu ---------- */
  function tear() { stub.classList.add('torn'); }
  stub.addEventListener('click', tear);
  stub.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tear(); }
  });

  /* ---------- Przewijanie do planu ---------- */
  planBtn.addEventListener('click', function () {
    trip.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Pojawianie się elementów przy przewijaniu ---------- */
  var items = gift.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { root: gift, threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }
})();
