/* =========================================================
   Del dicho al hecho · arte/don-peiro.js
   ---------------------------------------------------------
   DON PEIRO — conductor del juego.
   Módulo gráfico independiente: para reemplazar al personaje
   basta con sustituir este archivo manteniendo la misma API:

     var dp = DDH.DonPeiro.crear(contenedor, { pose, tamano });
     dp.pose("celebrando");   // cambia de pose con animación
     dp.hablar(true|false);   // boca y bigote en movimiento
     dp.mirar(x, y);          // dirige las pupilas (-1..1)
     dp.destruir();

   Poses: explicando, pensando, celebrando, sorprendido,
          preocupado, riendose, senalando, aconsejando, saludando
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;

  var T = "#1E140D";          // tinta
  var PIEL = "#F2BE96";
  var PIEL_SOMBRA = "#DE9C76";
  var NARIZ = "#E58B70";
  var CANA = "#F1EEE6";       // bigote y cejas canosas
  var CANA_SOMBRA = "#BDB6A8";
  var MANTA = "#C2552D";
  var MANTA_OSC = "#93391C";
  var CHALECO = "#2F4F7F";
  var PANTALON = "#4A3A2A";
  var PAJA = "#E9C46A";

  /* ---------- Piezas básicas ---------- */

  // Tubo con contorno (mangas y piernas)
  function tubo(puntos, ancho, color) {
    var d = "M" + puntos.map(function (p) { return p[0] + " " + p[1]; }).join(" L");
    return '<path d="' + d + '" fill="none" stroke="' + T + '" stroke-width="' + (ancho + 7) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
           '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  // Mano dibujada en coordenadas locales (dedos hacia -y)
  function mano(tipo) {
    var dedos;
    if (tipo === "abierta") dedos = [[-7, -3, -11, -19], [-2, -6, -3, -23], [3, -6, 4, -22], [8, -3, 12, -17], [-10, 3, -19, -4]];
    else if (tipo === "indice") dedos = [[0, -6, 0, -29], [-10, 2, -15, -6]];
    else dedos = [[-10, 2, -14, -6]]; // puño con pulgar
    var negro = "", piel = "";
    dedos.forEach(function (f) {
      var p = "M" + f[0] + " " + f[1] + " L" + f[2] + " " + f[3];
      negro += '<path d="' + p + '" stroke="' + T + '" stroke-width="11" stroke-linecap="round"/>';
      piel += '<path d="' + p + '" stroke="' + PIEL + '" stroke-width="6" stroke-linecap="round"/>';
    });
    var palma = tipo === "abierta" ? [12, 11] : [13, 12];
    var s = negro +
      '<ellipse cx="0" cy="0" rx="' + (palma[0] + 3) + '" ry="' + (palma[1] + 3) + '" fill="' + T + '"/>' +
      piel +
      '<ellipse cx="0" cy="0" rx="' + palma[0] + '" ry="' + palma[1] + '" fill="' + PIEL + '"/>';
    if (tipo !== "abierta") {
      s += '<path d="M-8 -6 C-4 -9 4 -9 9 -5 M-9 0 C-4 -2 4 -2 10 0" stroke="' + T + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    } else {
      s += '<path d="M-5 4 C-1 7 4 6 7 3" stroke="' + PIEL_SOMBRA + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }
    // puño de la manga
    s += '<rect x="-13" y="7" width="26" height="9" rx="4" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.8"/>';
    return s;
  }

  function brazo(hombro, codo, palma, tipo, extra) {
    var ang = Math.atan2(palma[1] - codo[1], palma[0] - codo[0]) * 180 / Math.PI + 90;
    if (extra && extra.giro) ang += extra.giro;
    return '<g class="dp-brazo">' + tubo([hombro, codo, palma], 19, CHALECO) +
      '<path d="M' + hombro[0] + " " + hombro[1] + " L" + codo[0] + " " + codo[1] + '" stroke="#5B7DB0" stroke-width="4" stroke-linecap="round" opacity=".55" transform="translate(-3 -3)"/>' +
      '<g class="dp-mano' + (extra && extra.clase ? " " + extra.clase : "") + '" transform="translate(' + palma[0] + " " + palma[1] + ") rotate(" + ang.toFixed(1) + ')">' + mano(tipo) + "</g></g>";
  }

  function librito(x, y, giro) {
    return '<g class="dp-libro" transform="translate(' + x + " " + y + ") rotate(" + giro + ')">' +
      '<rect x="-24" y="-17" width="48" height="34" rx="3" fill="' + T + '" transform="translate(3 3)"/>' +
      '<rect x="-24" y="-17" width="48" height="34" rx="3" fill="#2F6690" stroke="' + T + '" stroke-width="3"/>' +
      '<rect x="-20" y="-13" width="40" height="26" rx="2" fill="none" stroke="#F4C430" stroke-width="1.6"/>' +
      '<text x="0" y="4" text-anchor="middle" font-family="Rotulo, Impact, sans-serif" font-size="11" letter-spacing=".5" fill="#F4C430">REFRANERO</text>' +
      "</g>";
  }

  /* ---------- Cara: ojos, cejas, boca ---------- */
  function ojos(tipo) {
    var s = "";
    // anteojos redondos
    var lentes = '<g class="dp-lentes"><circle cx="97" cy="104" r="19" fill="#DDEFF7" fill-opacity=".35" stroke="' + T + '" stroke-width="3.2"/>' +
      '<circle cx="145" cy="104" r="19" fill="#DDEFF7" fill-opacity=".35" stroke="' + T + '" stroke-width="3.2"/>' +
      '<path d="M116 102 C119 98 123 98 126 102" fill="none" stroke="' + T + '" stroke-width="3"/>' +
      '<path d="M84 95 L90 100 M132 95 L138 100" stroke="#FFF" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>';
    if (tipo === "feliz") {
      s = '<path d="M86 108 C90 98 104 98 108 108" fill="none" stroke="' + T + '" stroke-width="4.2" stroke-linecap="round"/>' +
          '<path d="M134 108 C138 98 152 98 156 108" fill="none" stroke="' + T + '" stroke-width="4.2" stroke-linecap="round"/>';
      return '<g class="dp-ojos">' + s + "</g>" + lentes;
    }
    var rx = 12, ry = 14, rp = 5.6;
    if (tipo === "grande") { rx = 15; ry = 17; rp = 4; }
    if (tipo === "entrecerrado") { ry = 13; }
    s += '<ellipse cx="97" cy="104" rx="' + rx + '" ry="' + ry + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="3"/>';
    s += '<ellipse cx="145" cy="104" rx="' + rx + '" ry="' + ry + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="3"/>';
    s += '<g class="dp-pupilas"><circle cx="99" cy="106" r="' + rp + '" fill="' + T + '"/><circle cx="147" cy="106" r="' + rp + '" fill="' + T + '"/>' +
         '<circle cx="101" cy="103.5" r="1.8" fill="#FFF"/><circle cx="149" cy="103.5" r="1.8" fill="#FFF"/></g>';
    // párpados (parpadeo animado por CSS)
    s += '<g class="dp-parpados"><ellipse cx="97" cy="104" rx="' + (rx + 1.6) + '" ry="' + (ry + 1.6) + '" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3"/>' +
         '<ellipse cx="145" cy="104" rx="' + (rx + 1.6) + '" ry="' + (ry + 1.6) + '" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3"/></g>';
    if (tipo === "entrecerrado") {
      s += '<path d="M84 100 C92 94 104 94 110 99 L110 92 L84 92Z" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
           '<path d="M132 99 C138 94 150 94 158 100 L158 92 L132 92Z" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    }
    return '<g class="dp-ojos">' + s + "</g>" + lentes;
  }

  function cejas(tipo) {
    var c = {
      normal:    ["M78 80 C86 72 100 72 110 79", "M132 79 C142 72 156 72 164 80"],
      alta:      ["M78 72 C86 62 100 62 110 70", "M132 70 C142 62 156 62 164 72"],
      preocupada:["M80 76 C90 77 102 72 110 66", "M132 66 C140 72 152 77 162 76"],
      sabia:     ["M78 82 C86 78 100 78 110 82", "M132 74 C142 64 156 64 164 72"],
      pensativa: ["M78 84 C88 80 100 80 110 84", "M132 70 C142 60 156 62 164 70"]
    }[tipo] || null;
    if (!c) c = ["M78 80 C86 72 100 72 110 79", "M132 79 C142 72 156 72 164 80"];
    return '<g class="dp-cejas">' + c.map(function (d) {
      return '<path d="' + d + '" fill="none" stroke="' + T + '" stroke-width="13" stroke-linecap="round"/>' +
             '<path d="' + d + '" fill="none" stroke="' + CANA + '" stroke-width="8" stroke-linecap="round"/>' +
             '<path d="' + d + '" fill="none" stroke="' + CANA_SOMBRA + '" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>';
    }).join("") + "</g>";
  }

  function boca(tipo) {
    var m = {
      sonrisa:   '<path d="M104 160 C112 170 130 170 138 160 C132 166 112 166 104 160Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>',
      abierta:   '<path d="M102 156 C108 182 134 182 140 156 Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M110 172 C116 166 126 166 132 172 C126 177 116 177 110 172Z" fill="#E36B5F"/>',
      risa:      '<path d="M98 154 C104 190 138 190 144 154 Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M108 176 C116 168 128 168 136 176 C128 184 116 184 108 176Z" fill="#E36B5F"/><path d="M104 156 H138 L136 162 H106Z" fill="#FFF8E6"/>',
      o:         '<ellipse cx="121" cy="166" rx="9" ry="12" fill="#7A2A22" stroke="' + T + '" stroke-width="3.4"/>',
      preocupada:'<path d="M104 166 C110 160 114 168 120 162 C126 168 130 160 138 166" fill="none" stroke="' + T + '" stroke-width="3.6" stroke-linecap="round"/>',
      hmm:       '<path d="M110 164 C118 160 128 162 136 160" fill="none" stroke="' + T + '" stroke-width="3.6" stroke-linecap="round"/>',
      habla:     '<path d="M106 158 C110 174 132 174 136 158 Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>'
    };
    return '<g class="dp-boca">' + (m[tipo] || m.sonrisa) + "</g>";
  }

  /* ---------- Definición de poses ---------- */
  var HOMBRO_I = [88, 206], HOMBRO_D = [152, 206];
  var POSES = {
    explicando: {
      ojos: "normal", cejas: "normal", boca: "habla", mirada: [0.2, 0.1], cabeza: -3,
      brazos: function () {
        return brazo(HOMBRO_I, [62, 244], [80, 270], "punio") + librito(86, 262, -8) +
               brazo(HOMBRO_D, [186, 228], [206, 200], "abierta", { clase: "dp-gesto" });
      }
    },
    pensando: {
      ojos: "normal", cejas: "pensativa", boca: "hmm", mirada: [0.6, -0.8], cabeza: 7,
      brazos: function () {
        return brazo(HOMBRO_I, [74, 248], [126, 250], "punio", { giro: 40 });
      },
      frente: function () {
        return brazo(HOMBRO_D, [186, 232], [160, 182], "indice", { giro: -30 });
      },
      extras: '<g class="dp-extra dp-interroga"><text x="196" y="58" font-family="Titular, Arial Black" font-size="40" fill="#F4C430" stroke="' + T + '" stroke-width="3" paint-order="stroke">?</text><text x="214" y="36" font-family="Titular, Arial Black" font-size="26" fill="#7FB3D5" stroke="' + T + '" stroke-width="3" paint-order="stroke">?</text></g>'
    },
    celebrando: {
      ojos: "feliz", cejas: "alta", boca: "abierta", mirada: [0, 0], cabeza: 0, animacion: "salto",
      brazos: function () {
        return brazo(HOMBRO_I, [44, 168], [30, 30], "punio") +
               brazo(HOMBRO_D, [196, 168], [212, 30], "punio");
      },
      extras: '<g class="dp-extra dp-destellos">' +
        '<path d="M6 30 L16 36 M4 52 L18 50 M236 30 L226 36 M238 52 L224 50" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M2 130 L6 140 L16 142 L7 147 L9 158 L2 151 L-6 157 L-3 147 L-11 141 L-1 140Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.5"/>' +
        '<path d="M240 126 L244 136 L254 138 L245 143 L247 154 L240 147 L232 153 L235 143 L227 137 L237 136Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.5"/></g>'
    },
    sorprendido: {
      ojos: "grande", cejas: "alta", boca: "o", mirada: [0, 0], cabeza: 0, sombrero: "salta", animacion: "susto",
      brazos: function () {
        return brazo(HOMBRO_I, [52, 214], [26, 188], "abierta", { giro: -15 }) +
               brazo(HOMBRO_D, [188, 214], [214, 188], "abierta", { giro: 15 });
      },
      extras: '<g class="dp-extra dp-exclama"><text x="200" y="40" font-family="Titular, Arial Black" font-size="46" fill="#C8312B" stroke="' + T + '" stroke-width="3" paint-order="stroke">!</text>' +
        '<path d="M34 30 L42 46 M20 50 L36 56 M206 64 L226 58" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/></g>'
    },
    preocupado: {
      ojos: "normal", cejas: "preocupada", boca: "preocupada", mirada: [-0.4, 0.3], cabeza: -5, animacion: "tiembla",
      brazos: function () {
        return brazo(HOMBRO_I, [82, 250], [112, 232], "abierta", { giro: 30, clase: "dp-retuerce" }) +
               brazo(HOMBRO_D, [158, 250], [130, 232], "abierta", { giro: -30, clase: "dp-retuerce" });
      },
      extras: '<g class="dp-extra"><path class="dp-gota" d="M176 74 C170 86 168 92 172 97 C176 101 183 99 184 93 C185 87 180 80 176 74Z" fill="#7FB3D5" stroke="' + T + '" stroke-width="2.8"/>' +
        '<path d="M60 64 C56 70 56 74 60 78" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    },
    riendose: {
      ojos: "feliz", cejas: "alta", boca: "risa", mirada: [0, 0], cabeza: -8, animacion: "carcajada",
      brazos: function () {
        return brazo(HOMBRO_I, [66, 246], [96, 262], "abierta", { giro: 70 }) +
               brazo(HOMBRO_D, [174, 246], [144, 262], "abierta", { giro: -70 });
      },
      extras: '<g class="dp-extra dp-jaja"><text x="178" y="50" font-family="Titular, Arial Black" font-size="24" fill="#F4C430" stroke="' + T + '" stroke-width="3" paint-order="stroke" transform="rotate(12 190 44)">¡JA!</text>' +
        '<text x="4" y="66" font-family="Titular, Arial Black" font-size="22" fill="#F4C430" stroke="' + T + '" stroke-width="3" paint-order="stroke" transform="rotate(-14 30 60)">¡JA!</text>' +
        '<path d="M76 112 C72 118 72 122 76 124 M166 112 C170 118 170 122 166 124" stroke="#7FB3D5" stroke-width="4" fill="none" stroke-linecap="round"/></g>'
    },
    senalando: {
      ojos: "normal", cejas: "normal", boca: "habla", mirada: [0.9, 0], cabeza: 4,
      brazos: function () {
        return brazo(HOMBRO_I, [58, 236], [78, 262], "punio") +
               brazo(HOMBRO_D, [196, 206], [232, 196], "indice", { clase: "dp-apunta" });
      },
      extras: '<g class="dp-extra"><path d="M262 178 L272 172 M264 196 L276 196 M262 214 L272 220" stroke="' + T + '" stroke-width="3.5" stroke-linecap="round"/></g>'
    },
    aconsejando: {
      ojos: "entrecerrado", cejas: "sabia", boca: "sonrisa", mirada: [0.3, -0.2], cabeza: -4,
      brazos: function () {
        return brazo(HOMBRO_I, [64, 248], [92, 264], "punio") + librito(96, 258, 6) +
               brazo(HOMBRO_D, [190, 196], [190, 146], "indice", { clase: "dp-dedo" });
      },
      extras: '<g class="dp-extra"><path d="M206 118 C214 112 218 104 216 96" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M174 116 C166 110 164 102 166 94" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    },
    saludando: {
      ojos: "normal", cejas: "alta", boca: "abierta", mirada: [0, 0.1], cabeza: 5,
      brazos: function () {
        return brazo(HOMBRO_I, [62, 244], [80, 270], "punio") + librito(86, 262, -8) +
               brazo(HOMBRO_D, [206, 184], [234, 136], "abierta", { clase: "dp-saludo", giro: 12 });
      },
      extras: '<g class="dp-extra"><path d="M256 112 C264 120 264 132 256 140 M264 104 C276 118 276 136 264 148" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    }
  };

  /* ---------- Cuerpo fijo ---------- */
  function cuerpoBase() {
    // Piernas cortas y botas
    var piernas = '<g class="dp-piernas">' +
      tubo([[104, 290], [100, 318]], 22, PANTALON) + tubo([[138, 290], [142, 318]], 22, PANTALON) +
      '<path d="M78 330 C78 316 92 312 104 314 L112 316 L112 332 Z" fill="#5A341C" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M164 330 C164 316 150 312 138 314 L130 316 L130 332 Z" fill="#5A341C" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M76 331 H114 M128 331 H166" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M86 320 C90 317 96 316 100 317" stroke="#8C5A34" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';

    // Manta (chamanto) con franjas, que se balancea
    var manta = '<g class="dp-manta">' +
      '<path d="M120 182 C96 182 78 192 70 212 C62 236 58 264 56 292 C80 300 100 298 120 302 C140 298 160 300 184 292 C182 264 178 236 170 212 C162 192 144 182 120 182Z" fill="' + MANTA + '" stroke="' + T + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M58 278 C80 286 100 284 120 288 C140 284 160 286 182 278 L183 288 C160 296 140 294 120 298 C100 294 80 296 57 288Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.2"/>' +
      '<path d="M60 262 C80 270 100 268 120 272 C140 268 160 270 180 262 L181 270 C160 278 140 276 120 280 C100 276 80 278 59 270Z" fill="#2F6690" stroke="' + T + '" stroke-width="2.2"/>' +
      '<path d="M62 250 C80 256 100 255 120 258 C140 255 160 256 178 250" fill="none" stroke="#4F8A3C" stroke-width="4"/>' +
      '<path d="M62 268 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6" fill="none" stroke="#FFF8E6" stroke-width="1.6" opacity=".9"/>' +
      '<path d="M120 182 C150 186 168 204 176 240 C180 262 182 280 184 292 C170 296 160 297 150 298 C156 260 150 220 130 190Z" fill="url(#pt-tinta)" opacity=".22"/>' +
      '<path d="M84 208 C78 224 74 244 72 262" stroke="#E07A4F" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>' +
      // flecos
      '<path d="M60 292 v8 M68 294 v8 M76 296 v8 M84 297 v8 M92 298 v8 M100 299 v8 M108 300 v8 M116 301 v8 M124 301 v8 M132 300 v8 M140 299 v8 M148 298 v8 M156 297 v8 M164 296 v8 M172 294 v8 M180 292 v8" stroke="' + T + '" stroke-width="2.4" stroke-linecap="round"/>' +
      // cuello de la camisa
      '<path d="M100 184 L120 200 L140 184 L134 178 L106 178Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M120 200 L120 214" stroke="' + T + '" stroke-width="2.5"/>' +
      "</g>";
    return piernas + manta;
  }

  function cabezaBase() {
    return '' +
      // orejas
      '<g class="dp-orejas"><ellipse cx="58" cy="118" rx="14" ry="19" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3.2"/><path d="M58 108 C52 114 54 124 60 128" stroke="' + PIEL_SOMBRA + '" stroke-width="3" fill="none"/>' +
      '<ellipse cx="184" cy="118" rx="14" ry="19" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3.2"/><path d="M184 108 C190 114 188 124 182 128" stroke="' + PIEL_SOMBRA + '" stroke-width="3" fill="none"/></g>' +
      // cabeza grande y redonda
      '<path d="M121 56 C164 56 186 84 186 118 C186 156 160 186 121 186 C82 186 56 156 56 118 C56 84 78 56 121 56Z" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3.6"/>' +
      '<path d="M160 70 C182 88 186 124 172 152 C166 164 156 174 142 180 C162 164 172 136 168 108 C166 92 164 80 160 70Z" fill="' + PIEL_SOMBRA + '" opacity=".75"/>' +
      '<path d="M160 70 C182 88 186 124 172 152 C166 164 156 174 142 180 C162 164 172 136 168 108 C166 92 164 80 160 70Z" fill="url(#pt-fino)" opacity=".18"/>' +
      // patillas canosas
      '<path d="M62 96 C58 112 62 128 70 138 C68 124 70 110 74 98Z" fill="' + CANA + '" stroke="' + T + '" stroke-width="2.6"/>' +
      '<path d="M180 96 C184 112 180 128 172 138 C174 124 172 110 168 98Z" fill="' + CANA + '" stroke="' + T + '" stroke-width="2.6"/>' +
      // mejillas
      '<ellipse cx="80" cy="140" rx="13" ry="9" fill="#E9735F" opacity=".45"/><ellipse cx="162" cy="140" rx="13" ry="9" fill="#E9735F" opacity=".45"/>' +
      // arrugas de sabio
      '<path d="M100 64 C110 60 132 60 142 64 M104 70 C114 67 128 67 138 70" stroke="' + PIEL_SOMBRA + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  }

  function narizYBigote() {
    return '<g class="dp-nariz"><path d="M121 104 C104 106 98 126 106 136 C112 144 132 144 138 136 C146 126 138 106 121 104Z" fill="' + NARIZ + '" stroke="' + T + '" stroke-width="3.4"/>' +
      '<ellipse cx="114" cy="116" rx="5" ry="7" fill="#FFF" opacity=".7"/>' +
      '<path d="M110 136 C114 132 118 134 118 136 M124 136 C124 134 128 132 132 136" stroke="' + T + '" stroke-width="2.2" fill="none"/></g>' +
      '<g class="dp-bigote">' +
      '<path d="M121 138 C112 132 96 132 86 140 C76 146 70 156 62 152 C64 164 80 168 94 162 C106 158 114 152 121 150 C128 152 136 158 148 162 C162 168 178 164 180 152 C172 156 166 146 156 140 C146 132 130 132 121 138Z" fill="' + CANA + '" stroke="' + T + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M96 144 C102 148 108 150 114 148 M90 152 C98 156 106 156 112 154 M128 148 C134 150 140 148 146 144 M130 154 C136 156 144 156 152 152" stroke="' + CANA_SOMBRA + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M62 152 C58 148 58 142 62 140 M180 152 C184 148 184 142 180 140" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      "</g>";
  }

  function chupalla() {
    return '<g class="dp-sombrero">' +
      // ala ancha
      '<ellipse cx="121" cy="70" rx="104" ry="20" fill="' + T + '" transform="translate(3 4)"/>' +
      '<ellipse cx="121" cy="70" rx="104" ry="20" fill="url(#paja)" stroke="' + T + '" stroke-width="3.6"/>' +
      '<ellipse cx="121" cy="70" rx="86" ry="13" fill="none" stroke="#B8862B" stroke-width="1.8" stroke-dasharray="5 4"/>' +
      '<path d="M30 76 C70 90 172 90 212 76" stroke="#B8862B" stroke-width="3" fill="none" opacity=".7"/>' +
      // copa plana
      '<path d="M70 70 C70 54 72 32 78 24 C96 16 146 16 164 24 C170 32 172 54 172 70 C150 78 92 78 70 70Z" fill="url(#paja)" stroke="' + T + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M78 24 C96 30 146 30 164 24" stroke="' + T + '" stroke-width="2.6" fill="none"/>' +
      '<path d="M150 24 C162 36 166 54 166 70 C160 72 154 74 148 74 C152 56 152 40 150 24Z" fill="url(#pt-tinta)" opacity=".2"/>' +
      // cinta tricolor
      '<path d="M71 56 C92 62 150 62 171 56 L172 68 C150 76 92 76 70 68Z" fill="#C8312B" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M71 60 C92 66 150 66 171 60" stroke="#FFF8E6" stroke-width="2.2" fill="none"/>' +
      '<path d="M71 64 C92 70 150 70 171 64" stroke="#2F6690" stroke-width="2.2" fill="none"/>' +
      '<path d="M88 30 C86 40 86 50 87 56" stroke="#FFF3B0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>' +
      "</g>";
  }

  /* ---------- Ensamblaje ---------- */
  var contador = 0;

  function construirSVG(nombrePose) {
    var p = POSES[nombrePose] || POSES.explicando;
    return '<svg class="don-peiro dp-pose-' + nombrePose + (p.animacion ? " dp-anim-" + p.animacion : "") + (p.sombrero ? " dp-sombrero-" + p.sombrero : "") +
      '" viewBox="-20 -10 300 350" role="img" aria-label="Don Peiro, ' + nombrePose + '">' +
      '<ellipse class="dp-sombra-suelo" cx="121" cy="334" rx="70" ry="8" fill="' + T + '" opacity=".25"/>' +
      '<g class="dp-todo" filter="url(#trazo1)">' +
        '<g class="dp-cuerpo">' + cuerpoBase() +
          '<g class="dp-brazos">' + p.brazos() + "</g>" +
          '<g class="dp-cabeza" style="--inclina:' + (p.cabeza || 0) + 'deg">' + cabezaBase() +
            ojos(p.ojos) + cejas(p.cejas) + narizYBigote() + boca(p.boca) + chupalla() +
          "</g>" +
          (p.frente ? '<g class="dp-brazos-frente">' + p.frente() + "</g>" : "") +
        "</g>" +
        (p.extras || "") +
      "</g></svg>";
  }

  function crear(contenedor, op) {
    op = op || {};
    var id = ++contador;
    var envoltorio = DDH.el("div", { class: "dp-marco" + (op.clase ? " " + op.clase : "") });
    if (op.tamano) envoltorio.style.width = op.tamano;
    contenedor.appendChild(envoltorio);

    var estado = { pose: op.pose || "explicando", hablando: false, vivo: true, mirada: null };
    var tMirada = 0, tHervor = 0;

    function pintar() {
      envoltorio.innerHTML = construirSVG(estado.pose);
      var svg = envoltorio.firstChild;
      if (estado.hablando) svg.classList.add("dp-hablando");
      var m = POSES[estado.pose].mirada || [0, 0];
      aplicarMirada(estado.mirada || m);
    }

    function aplicarMirada(v) {
      var g = envoltorio.querySelector(".dp-pupilas");
      if (!g) return;
      var x = Math.max(-1, Math.min(1, v[0])) * 5.5;
      var y = Math.max(-1, Math.min(1, v[1])) * 5;
      g.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    }

    // Ojos que miran alrededor de forma natural
    function sigueVivo() {
      if (estado.vivo && !envoltorio.isConnected && estado.montado) estado.vivo = false;
      if (envoltorio.isConnected) estado.montado = true;
      return estado.vivo;
    }
    function vagarMirada() {
      if (!sigueVivo()) return;
      if (!estado.mirada && !DDH.movimientoReducido()) {
        var base = POSES[estado.pose].mirada || [0, 0];
        var r = Math.random();
        var v = r < 0.45 ? base : [base[0] + (Math.random() - 0.5) * 1.4, base[1] + (Math.random() - 0.5) * 1];
        aplicarMirada(v);
      }
      tMirada = setTimeout(vagarMirada, 1200 + Math.random() * 2200);
    }

    // "Hervor" del trazo: la línea cambia levemente como animación dibujada a mano
    var filtros = ["trazo1", "trazo2", "trazo3"], fi = 0;
    function hervir() {
      if (!sigueVivo()) return;
      if (!DDH.movimientoReducido() && document.visibilityState !== "hidden" && !document.documentElement.classList.contains("liviano")) {
        var g = envoltorio.querySelector(".dp-todo");
        fi = (fi + 1) % 3;
        if (g) g.setAttribute("filter", "url(#" + filtros[fi] + ")");
      }
      tHervor = setTimeout(hervir, 160);
    }

    pintar();
    vagarMirada();
    if (op.hervor !== false) hervir();

    return {
      id: id,
      elemento: envoltorio,
      pose: function (nombre) {
        if (!POSES[nombre]) nombre = "explicando";
        if (nombre === estado.pose) {
          // re-disparar la animación de la pose
          envoltorio.classList.remove("dp-cambio"); void envoltorio.offsetWidth; envoltorio.classList.add("dp-cambio");
          return;
        }
        estado.pose = nombre;
        estado.mirada = null;
        envoltorio.classList.remove("dp-cambio"); void envoltorio.offsetWidth;
        pintar();
        envoltorio.classList.add("dp-cambio");
      },
      poseActual: function () { return estado.pose; },
      hablar: function (si) {
        estado.hablando = !!si;
        var s = envoltorio.querySelector("svg");
        if (s) s.classList.toggle("dp-hablando", estado.hablando);
      },
      mirar: function (x, y) {
        estado.mirada = x === null ? null : [x, y];
        aplicarMirada(estado.mirada || POSES[estado.pose].mirada || [0, 0]);
      },
      destruir: function () {
        estado.vivo = false;
        clearTimeout(tMirada); clearTimeout(tHervor);
        envoltorio.remove();
      }
    };
  }

  DDH.DonPeiro = {
    crear: crear,
    svg: construirSVG,
    poses: Object.keys(POSES),
    nombresPoses: {
      explicando: "Explicando instrucciones",
      pensando: "Pensando",
      celebrando: "Celebrando",
      sorprendido: "Sorprendido",
      preocupado: "Preocupado",
      riendose: "Riéndose",
      senalando: "Señalando",
      aconsejando: "Entregando consejos",
      saludando: "Saludando"
    }
  };
})();
