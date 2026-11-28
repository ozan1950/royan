(function () {
  'use strict';
  if (window.Ortak) return;

  var KEY_MUTE = 'royan_sessiz';
  var KEY_STARS = 'royan_yildiz';
  var muted = false;
  try { muted = localStorage.getItem(KEY_MUTE) === '1'; } catch (e) {}

  var ctxs = [];
  var medias = [];
  var masters = [];
  var script = document.currentScript;
  var noMuteBtn = !!(script && script.hasAttribute('data-no-mute-btn'));

  // Tüm AudioContext çıkışlarını tek bir ana ses düğümünden geçir
  var AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    var RoyanAC = class extends AC {
      constructor() {
        super(...arguments);
        var real = super.destination;
        var master = this.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(real);
        Object.defineProperty(this, 'destination', { value: master });
        masters.push(master);
        ctxs.push(this);
      }
    };
    window.AudioContext = RoyanAC;
    window.webkitAudioContext = RoyanAC;
  }

  if (window.HTMLMediaElement) {
    var origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (muted) { this.muted = true; this.__ortakMuted = true; }
      else if (this.__ortakMuted) { this.muted = false; this.__ortakMuted = false; }
      if (medias.indexOf(this) < 0) medias.push(this);
      return origPlay.apply(this, arguments);
    };
  }

  function applyMute() {
    masters.forEach(function (m) { m.gain.value = muted ? 0 : 1; });
    medias.forEach(function (a) {
      if (muted) { if (!a.muted) { a.muted = true; a.__ortakMuted = true; } }
      else if (a.__ortakMuted) { a.muted = false; a.__ortakMuted = false; }
    });
    if (muteBtn) {
      muteBtn.textContent = muted ? '🔇' : '🔊';
      muteBtn.setAttribute('aria-label', muted ? 'Sesi aç' : 'Sesi kapat');
    }
  }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(KEY_MUTE, muted ? '1' : '0'); } catch (e) {}
    applyMute();
  }

  // Sekme arka plana geçince sesi durdur
  function onHide() {
    ctxs.forEach(function (c) {
      if (c.state === 'running') { c.__ortakWasRunning = true; c.suspend().catch(function () {}); }
    });
    medias.forEach(function (a) { if (!a.paused) a.pause(); });
  }
  function onShow() {
    ctxs.forEach(function (c) {
      if (c.__ortakWasRunning) { c.__ortakWasRunning = false; c.resume().catch(function () {}); }
    });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) onHide(); else onShow();
  });
  window.addEventListener('pagehide', onHide);

  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // Dokunuş titreşimi (destekleyen cihazlarda)
  document.addEventListener('pointerdown', function (e) {
    if (muted || !navigator.vibrate || !e.target || !e.target.closest) return;
    if (e.target.closest('button, a, .btn, .key, .swatch')) navigator.vibrate(10);
  }, true);

  // Yıldız sistemi
  function getStars() {
    try { return parseInt(localStorage.getItem(KEY_STARS) || '0', 10) || 0; } catch (e) { return 0; }
  }
  var toast = null, toastTimer = 0;
  function star(n) {
    n = n || 1;
    var total = getStars() + n;
    try { localStorage.setItem(KEY_STARS, String(total)); } catch (e) {}
    if (!toast) {
      toast = document.createElement('div');
      toast.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:2147483001;' +
        'background:#ffd43b;color:#1f2937;font:900 22px system-ui,sans-serif;padding:8px 18px;border-radius:999px;' +
        'border:4px solid #fff;box-shadow:0 8px 20px rgba(0,0,0,.3);pointer-events:none;transition:opacity .4s';
      document.body.appendChild(toast);
    }
    toast.textContent = '⭐ +' + n + '  (' + total + ')';
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.style.opacity = '0'; }, 1400);
    return total;
  }

  // Grafik kalitesi: 0 düşük, 1 orta, 2 yüksek
  var QICON = ['🐢', '🚗', '🚀'];
  function getQuality() {
    var v = null;
    try { v = localStorage.getItem('royan_kalite'); } catch (e) {}
    if (v === '0' || v === '1' || v === '2') return +v;
    return (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) ? 1 : 2;
  }
  function setQuality(q) { try { localStorage.setItem('royan_kalite', String(q)); } catch (e) {} }
  function pixelRatio() {
    var d = window.devicePixelRatio || 1, q = getQuality();
    return q === 0 ? 1 : q === 1 ? Math.min(d, 1.5) : Math.min(d, 2.5);
  }

  // Yüzen düğmeler
  var muteBtn = null, fsBtn = null;
  function makeBtn(label, aria, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-label', aria);
    b.style.cssText = 'width:38px;height:38px;border-radius:50%;border:3px solid #fff;font-size:18px;line-height:1;' +
      'background:rgba(30,60,110,.55);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;' +
      'box-shadow:0 4px 10px rgba(0,0,0,.25);padding:0;pointer-events:auto;touch-action:manipulation';
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    return b;
  }

  function buildUI() {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;left:12px;top:calc(max(10px, env(safe-area-inset-top, 10px)) + 64px);' +
      'z-index:2147483000;display:flex;flex-direction:column;gap:8px;opacity:.8';
    if (!noMuteBtn) {
      muteBtn = makeBtn('🔊', 'Sesi kapat', function () { setMuted(!muted); });
      wrap.appendChild(muteBtn);
    }
    var standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    var fsOk = document.fullscreenEnabled || document.webkitFullscreenEnabled;
    if (fsOk && !standalone) {
      fsBtn = makeBtn('⛶', 'Tam ekran', function () {
        var d = document, el = d.documentElement;
        if (d.fullscreenElement || d.webkitFullscreenElement) {
          (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        } else {
          var p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
          if (p && p.catch) p.catch(function () {});
        }
      });
      wrap.appendChild(fsBtn);
    }
    if (window.THREE) {
      var qBtn = makeBtn('', 'Grafik kalitesi', function () {
        setQuality((getQuality() + 1) % 3);
        qBtn.textContent = QICON[getQuality()];
        window.dispatchEvent(new Event('resize'));
      });
      qBtn.textContent = QICON[getQuality()];
      wrap.appendChild(qBtn);
    }
    if (wrap.children.length) document.body.appendChild(wrap);
    applyMute();
  }

  if (document.body) buildUI(); else document.addEventListener('DOMContentLoaded', buildUI);

  window.Ortak = { pixelRatio: pixelRatio, star: star, stars: getStars, isMuted: function () { return muted; }, setMuted: setMuted };
})();
