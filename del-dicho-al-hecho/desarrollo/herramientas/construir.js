/* =========================================================
   Del dicho al hecho · construir.js
   Une los módulos del juego en tres archivos para GitHub Pages:
     index.html · styles.css · game.js

   Uso dentro del paquete publicado (regenera los archivos de la raíz
   a partir de desarrollo/):
       node desarrollo/herramientas/construir.js
   Uso en la carpeta de trabajo (arma el paquete completo):
       node herramientas/construir.js --paquete <carpeta de destino>
   ========================================================= */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");

let RAIZ = __dirname;
while (!fs.existsSync(path.join(RAIZ, "banco-refranes.json")) && path.dirname(RAIZ) !== RAIZ) RAIZ = path.dirname(RAIZ);
const FUENTE = fs.existsSync(path.join(RAIZ, "desarrollo", "js", "nucleo.js")) ? path.join(RAIZ, "desarrollo") : RAIZ;
const PLANTILLA = path.join(FUENTE, FUENTE === RAIZ ? "index.html" : "index-modular.html");
const iPaq = process.argv.indexOf("--paquete");
const DESTINO = iPaq !== -1 ? path.resolve(process.argv[iPaq + 1]) : RAIZ;

const html = fs.readFileSync(PLANTILLA, "utf8");
const hojas = [...html.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)">/g)].map((m) => m[1]);
const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
if (!hojas.length || !scripts.length) throw new Error("La plantilla no tiene los módulos esperados: " + PLANTILLA);

const cabecera = (t) => "/* Del dicho al hecho · " + t + " · archivo generado con construir.js: edita los módulos en desarrollo/ */\n";
const css = cabecera("styles.css") + hojas.map((f) => "\n/* ===== " + f + " ===== */\n" + fs.readFileSync(path.join(FUENTE, f), "utf8").replace(/url\((["']?)\.\.\/assets\//g, "url($1assets/")).join("\n");
const js = cabecera("game.js") + scripts.map((f) => "\n/* ===== " + f + " ===== */\n" + fs.readFileSync(path.join(FUENTE, f), "utf8").trim() + "\n;").join("\n");
const v = crypto.createHash("sha1").update(css + js).digest("hex").slice(0, 8);

let indice = html;
const primerCss = indice.indexOf('<link rel="stylesheet" href="css/');
indice = indice.replace(/<link rel="stylesheet" href="css\/[^"]+">\n?/g, "");
indice = indice.slice(0, primerCss) + '<link rel="stylesheet" href="styles.css?v=' + v + '">\n' + indice.slice(primerCss);
const primerJs = indice.indexOf('<script src="config.js"></script>');
indice = indice.replace(/<script src="(config\.js|js\/[^"]+)"><\/script>\n?/g, "");
indice = indice.slice(0, primerJs) + '<script src="config.js?v=' + v + '"></script>\n<script src="game.js?v=' + v + '"></script>\n' + indice.slice(primerJs);

fs.mkdirSync(DESTINO, { recursive: true });
fs.writeFileSync(path.join(DESTINO, "index.html"), indice);
fs.writeFileSync(path.join(DESTINO, "styles.css"), css);
fs.writeFileSync(path.join(DESTINO, "game.js"), js);
console.log("✓ index.html, styles.css (" + hojas.length + " hojas) y game.js (" + scripts.length + " módulos) · versión " + v);

/* ---------- Paquete completo para GitHub ---------- */
if (iPaq !== -1) {
  const copiar = (de, a) => {
    const o = path.join(RAIZ, de), d = path.join(DESTINO, a || de);
    if (fs.statSync(o).isDirectory()) { fs.mkdirSync(d, { recursive: true }); fs.readdirSync(o).forEach((x) => copiar(path.join(de, x), path.join(a || de, x))); }
    else { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(o, d); }
  };
  ["config.js", "banco-refranes.json", "banco-situaciones.json", "banco-desafios.json", "banco-dialogos.json", "assets", "backend", "README.md"].forEach((x) => copiar(x));
  copiar("js", "desarrollo/js"); copiar("css", "desarrollo/css"); copiar("pruebas", "desarrollo/pruebas"); copiar("herramientas", "desarrollo/herramientas");
  copiar("index.html", "desarrollo/index-modular.html"); copiar("LEEME-datos.md", "desarrollo/LEEME-datos.md");
  fs.writeFileSync(path.join(DESTINO, ".nojekyll"), "");
  console.log("✓ Paquete completo en " + DESTINO);
}
