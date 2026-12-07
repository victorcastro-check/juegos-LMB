/* Entorno mínimo para ejecutar los módulos del juego en Node (sin navegador). */
"use strict";
const vm = require("vm"), fs = require("fs"), path = require("path");
let RAIZ = __dirname;
while (!fs.existsSync(path.join(RAIZ, "banco-refranes.json")) && path.dirname(RAIZ) !== RAIZ) RAIZ = path.dirname(RAIZ);
// módulos fuente: en el paquete final están en desarrollo/js; en la carpeta de trabajo, en js/
const FUENTE = fs.existsSync(path.join(RAIZ, "desarrollo", "js")) ? path.join(RAIZ, "desarrollo") : RAIZ;

module.exports = function crearEntorno(op) {
  op = op || {};
  const almacen = {};
  const w = {
    DDH: {},
    console,
    location: { hash: "", protocol: "http:" },
    navigator: {},
    localStorage: { getItem: (k) => (k in almacen ? almacen[k] : null), setItem: (k, v) => { almacen[k] = String(v); }, removeItem: (k) => { delete almacen[k]; } },
    matchMedia: () => ({ matches: false }),
    crypto: { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 4294967296); return a; } },
    document: { documentElement: { classList: { toggle() {} }, style: { setProperty() {} } }, visibilityState: "visible" },
    addEventListener() {}, screen: { width: 390, height: 844 },
    setTimeout, clearTimeout, Math, Date, JSON
  };
  w.window = w;
  const ctx = vm.createContext(w);
  const cargar = (f) => vm.runInContext(fs.readFileSync(path.join(FUENTE, f), "utf8"), ctx, { filename: f });
  ["js/nucleo.js", "js/banco.js", "js/plan.js", "js/puntaje.js"].forEach(cargar);
  // nombres del elenco (para el sorteo de personajes sin cargar el arte)
  const elenco = { juanita: "La señora Juanita", lucho: "Don Lucho", cote: "La Coté", benja: "El Benja", chela: "La tía Chela", tito: "Don Tito", rosa: "La abuela Rosa", pato: "El Pato", nelson: "Don Nelson", ines: "La profesora Inés", hugo: "El profe Hugo", mari: "La Mari" };
  w.DDH.Personajes = { buscar: (id) => (elenco[id] ? { id, nombre: elenco[id] } : null) };
  const datos = {};
  ["refranes", "situaciones", "desafios", "dialogos"].forEach((n) => { datos[n] = JSON.parse(fs.readFileSync(path.join(RAIZ, "banco-" + n + ".json"), "utf8")); });
  w.DDH.Banco.usar(datos);
  // vistas por tipo para las pruebas
  (op.extra || []).forEach(cargar);
  datos.completar = { completar: datos.desafios.completar }; datos.corregir = { corregir: datos.desafios.corregir }; datos.aplicar = { aplicar: datos.desafios.aplicar }; datos.humor = datos.dialogos;
  return { DDH: w.DDH, datos, almacen, RAIZ, FUENTE, ventana: w };
};
