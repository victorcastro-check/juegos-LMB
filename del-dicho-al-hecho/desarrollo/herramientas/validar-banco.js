/* Valida el banco de contenidos (banco-*.json) y regenera la copia de respaldo.
   Uso:
     node herramientas/validar-banco.js              → solo revisa
     node herramientas/validar-banco.js --respaldo   → revisa y, si no hay errores,
                                                       regenera assets/banco-respaldo.js
   Ejecútalo cada vez que edites un archivo JSON.                                   */
"use strict";
const fs = require("fs"), path = require("path");
// carpeta del juego: la primera hacia arriba que contenga banco-refranes.json
let RAIZ = __dirname;
while (!fs.existsSync(path.join(RAIZ, "banco-refranes.json")) && path.dirname(RAIZ) !== RAIZ) RAIZ = path.dirname(RAIZ);
const ARCH = ["refranes", "situaciones", "desafios", "dialogos"];
const errores = [];
const err = (m) => errores.push(m);
const d = {};
ARCH.forEach((n) => {
  try { d[n] = JSON.parse(fs.readFileSync(path.join(RAIZ, "banco-" + n + ".json"), "utf8")); }
  catch (e) { err("banco-" + n + ".json no se pudo leer: " + e.message); }
});
if (errores.length) { errores.forEach((e) => console.log("✗ " + e)); process.exit(1); }
// vistas por tipo (mismos nombres que usa el resto del validador)
d.completar = { completar: d.desafios.completar }; d.corregir = { corregir: d.desafios.corregir }; d.aplicar = { aplicar: d.desafios.aplicar }; d.humor = d.dialogos;

const ESC = "almacen caleta campo cancha cerro cocina estacion feria fonda liceo mercado paradero plaza sala taller".split(" ");
const EXPR = "feliz neutro sorprendido preocupado picaro enojado".split(" ");
const BRAZOS = "abajo jarra carga explica saludo alza".split(" ");
const POSES = "explicando pensando celebrando sorprendido preocupado riendose senalando aconsejando saludando".split(" ");
const REPARTO = "juanita lucho cote benja chela tito rosa pato nelson ines hugo mari joven-m joven-f adulto-m adulto-f mayor-m mayor-f profe-m profe-f ?m ?f".split(" ");
const R = {}; d.refranes.refranes.forEach((r) => (R[r.id] = r));
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zñ ]/g, " ").replace(/\s+/g, " ").trim();
function unicos(l, n) { const s = new Set(); l.forEach((x) => { if (s.has(x.id)) err(n + ": id repetido " + x.id); s.add(x.id); }); }
function nivel(x) { if (![1, 2, 3].includes(x.dificultad)) err(x.id + ": dificultad debe ser 1, 2 o 3"); }
function vinetas(id, vs, reparto) {
  vs.forEach((v, i) => {
    const c = id + " viñeta " + (i + 1);
    if (!ESC.includes(v.escenario)) err(c + ": escenario «" + v.escenario + "» no existe");
    (v.personajes || []).forEach((a) => {
      if (!reparto[a.rol]) err(c + ": el rol " + a.rol + " no está en el reparto");
      if (!EXPR.includes(a.expresion)) err(c + ": expresión «" + a.expresion + "»");
      if (!BRAZOS.includes(a.brazos)) err(c + ": brazos «" + a.brazos + "»");
    });
    (v.globos || []).forEach((g) => { if (!reparto[g.rol]) err(c + ": globo de rol " + g.rol + " sin reparto"); });
  });
  Object.values(reparto).forEach((v) => { if (!REPARTO.includes(v)) err(id + ": reparto «" + v + "» no válido"); });
}

unicos(d.refranes.refranes, "refranes");
d.refranes.refranes.forEach((r) => { nivel(r); ["texto", "significado", "pista", "explicacion", "grupo", "familia"].forEach((k) => { if (!r[k]) err(r.id + ": falta " + k); }); });
unicos(d.situaciones.situaciones, "situaciones");
d.situaciones.situaciones.forEach((s) => {
  nivel(s);
  if (!R[s.respuesta]) err(s.id + ": respuesta desconocida " + s.respuesta);
  if (s.alternativas.length < 3) err(s.id + ": necesita 3 o más alternativas");
  s.alternativas.forEach((a) => { if (!R[a]) err(s.id + ": alternativa desconocida " + a); if (a === s.respuesta) err(s.id + ": la respuesta está entre las alternativas"); });
  if (s.vinetas.length < 3 || s.vinetas.length > 4) err(s.id + ": 3 o 4 viñetas");
  if (!POSES.includes(s.comentario.pose)) err(s.id + ": pose «" + s.comentario.pose + "»");
  vinetas(s.id, s.vinetas, s.reparto);
});
unicos(d.completar.completar, "completar");
d.completar.completar.forEach((a) => {
  nivel(a); const r = R[a.refran]; if (!r) return err(a.id + ": refrán desconocido");
  if (a.inicio + " " + a.final !== r.texto) err(a.id + ": inicio + final no forman el refrán");
  if (a.segmentos.join(" ") !== r.texto) err(a.id + ": los segmentos no forman el refrán");
  if (a.alternativas.finales.length !== 3 || a.alternativas.palabras.length !== 3) err(a.id + ": 3 finales falsos y 3 palabras distractoras");
  a.huecos.forEach((h) => { if (!r.texto.split(/\s+/).map((w) => w.replace(/[,.;¡!¿?]/g, "")).includes(h)) err(a.id + ": el hueco «" + h + "» no está en el refrán"); });
});
unicos(d.corregir.corregir, "corregir");
d.corregir.corregir.forEach((b) => {
  nivel(b); const r = R[b.refran]; if (!r) return err(b.id + ": refrán desconocido");
  if (!ESC.includes(b.escenario)) err(b.id + ": escenario «" + b.escenario + "»");
  b.aceptadas.forEach((x) => { if (!b.alternativas.includes(x)) err(b.id + ": la aceptada «" + x + "» no está en las alternativas"); });
  const t = b.frase.map((x, i) => (i === b.mal ? b.aceptadas[0] : x)).join(" ");
  if (norm(t) !== norm(r.texto) && !Object.keys(b.variantes).length && b.aceptadas.length < 2) err(b.id + ": la frase corregida («" + t + "») no es el refrán");
});
unicos(d.aplicar.aplicar, "aplicar");
d.aplicar.aplicar.forEach((c) => {
  nivel(c);
  if (c.alternativas.length !== 3) err(c.id + ": 3 consejos");
  if (c.alternativas.filter((o) => o.correcta).length !== 1) err(c.id + ": exactamente un consejo correcto");
  c.alternativas.forEach((o) => { if (!R[o.refran]) err(c.id + ": refrán desconocido " + o.refran); });
  vinetas(c.id, c.problema.concat(...c.alternativas.map((o) => o.vinetas)), c.reparto);
});
unicos(d.humor.intervenciones, "humor");
d.humor.intervenciones.forEach((h) => { if (!POSES.includes(h.pose)) err(h.id + ": pose «" + h.pose + "»"); });

// mínimo por nivel para que cada partida tenga contenido suficiente
const minimos = { situaciones: [6, 6, 4], completar: [4, 2, 2], corregir: [2, 4, 2], aplicar: [4, 4, 4] };
Object.keys(minimos).forEach((k) => [1, 2, 3].forEach((n, i) => { const c = d[k][k].filter((x) => x.dificultad === n).length; if (c < minimos[k][i]) err(k + ": hay " + c + " de nivel " + n + " (mínimo " + minimos[k][i] + ")"); }));

console.log("Refranes " + d.refranes.refranes.length + " · situaciones " + d.situaciones.situaciones.length + " · completar " + d.completar.completar.length +
  " · corregir " + d.corregir.corregir.length + " · aplicar " + d.aplicar.aplicar.length + " · humor " + d.humor.intervenciones.length);
if (errores.length) { errores.slice(0, 100).forEach((e) => console.log("✗ " + e)); console.log(errores.length + " error(es)."); process.exit(1); }
console.log("✓ El banco está correcto.");
if (process.argv.includes("--respaldo")) {
  const r = { refranes: d.refranes, situaciones: d.situaciones, desafios: d.desafios, dialogos: d.dialogos };
  fs.writeFileSync(path.join(RAIZ, "assets/banco-respaldo.js"), "/* Copia de respaldo del banco (banco-*.json) para abrir el juego sin servidor.\n   Se regenera con: node desarrollo/herramientas/validar-banco.js --respaldo */\nwindow.DDH_BANCO_RESPALDO = " + JSON.stringify(r) + ";\n");
  console.log("✓ Copia de respaldo regenerada (assets/banco-respaldo.js).");
}
