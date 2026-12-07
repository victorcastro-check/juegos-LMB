/* =========================================================
   Del dicho al hecho · sonido.js
   Efectos sintetizados con Web Audio (sin archivos externos).
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var ctx = null;

  function contexto() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tono(frec, dur, tipo, vol, retraso, frecFinal) {
    var c = contexto(); if (!c) return;
    var t0 = c.currentTime + (retraso || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = tipo || "triangle";
    o.frequency.setValueAtTime(frec, t0);
    if (frecFinal) o.frequency.exponentialRampToValueAtTime(frecFinal, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function ruido(dur, vol, desde, hasta, retraso) {
    var c = contexto(); if (!c) return;
    var t0 = c.currentTime + (retraso || 0);
    var n = Math.floor(c.sampleRate * dur);
    var b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(); s.buffer = b;
    var f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(desde, t0);
    f.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
    var g = c.createGain(); g.gain.value = vol || 0.25;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t0);
  }

  var efectos = {
    clic:     function () { tono(660, 0.07, "square", 0.07); tono(990, 0.05, "triangle", 0.06, 0.03); },
    pagina:   function () { ruido(0.38, 0.35, 600, 3800); ruido(0.18, 0.15, 3000, 900, 0.25); },
    moneda:   function () { tono(988, 0.09, "square", 0.08); tono(1319, 0.28, "square", 0.08, 0.08); },
    vida:     function () { tono(392, 0.16, "sawtooth", 0.08, 0, 300); tono(294, 0.32, "sawtooth", 0.08, 0.15, 180); },
    ayuda:    function () { [523, 659, 784].forEach(function (f, i) { tono(f, 0.14, "triangle", 0.12, i * 0.07); }); },
    boing:    function () { tono(180, 0.35, "sine", 0.22, 0, 520); },
    exito:    function () { [523, 659, 784, 1047].forEach(function (f, i) { tono(f, 0.2, "triangle", 0.13, i * 0.09); }); },
    error:    function () { tono(220, 0.18, "square", 0.08, 0, 160); tono(160, 0.25, "square", 0.08, 0.14, 110); },
    plop:     function () { tono(500, 0.12, "sine", 0.22, 0, 120); },
    sorpresa: function () { tono(300, 0.25, "triangle", 0.15, 0, 900); },
    risa:     function () { [0, 0.13, 0.26].forEach(function (r) { tono(620, 0.09, "triangle", 0.1, r, 480); }); },
    carta:    function () { ruido(0.09, 0.28, 2400, 900); tono(260, 0.05, "triangle", 0.05, 0.02, 180); },
    papel:    function () { ruido(0.16, 0.18, 3200, 1400); },
    barajar:  function () { for (var i = 0; i < 8; i++) ruido(0.05, 0.2, 2600 + Math.random() * 1200, 1200, i * 0.07); },
    sello:    function () { tono(120, 0.16, "sine", 0.35, 0, 60); ruido(0.08, 0.3, 900, 300); },
    sello_mal:function () { tono(150, 0.18, "square", 0.08, 0, 90); ruido(0.07, 0.25, 700, 250); },
    tecla:    function () { tono(1400 + Math.random() * 300, 0.025, "square", 0.025); }
  };

  DDH.sonar = function (nombre) {
    if (!DDH.prefs.sonido) return;
    try { if (efectos[nombre]) efectos[nombre](); } catch (e) {}
  };
  DDH.alternarSonido = function () {
    DDH.prefs.sonido = !DDH.prefs.sonido;
    DDH.guardarPrefs();
    if (DDH.prefs.sonido) { contexto(); DDH.sonar("ayuda"); }
    document.documentElement.classList.toggle("con-sonido", DDH.prefs.sonido);
    DDH.$$("[data-boton-sonido]").forEach(DDH.pintarBotonSonido);
    return DDH.prefs.sonido;
  };
  DDH.pintarBotonSonido = function (b) {
    b.setAttribute("aria-pressed", DDH.prefs.sonido ? "true" : "false");
    var et = b.querySelector(".boton-texto");
    if (et) et.textContent = DDH.prefs.sonido ? "Sonido: sí" : "Sonido: no";
    b.classList.toggle("apagado", !DDH.prefs.sonido);
  };
})();
