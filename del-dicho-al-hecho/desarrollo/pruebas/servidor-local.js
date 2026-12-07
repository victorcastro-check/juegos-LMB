/* =========================================================
   Servidor local que imita la aplicación web de Apps Script
   (solo para pruebas). Ejecuta backend/Code.gs en el emulador.

   · POST /macros/s/PRUEBA/exec → ejecuta doPost y responde 302 hacia
     /macros/echo?k=… (como Google, que redirige a googleusercontent.com)
   · GET  /macros/s/PRUEBA/exec?…&callback=… → JSONP
   · GET  /__control?modo=normal|perderRespuesta|mentir|caido → cambia el comportamiento
   · GET  /__estado → planilla y archivos (para las pruebas)

   Uso: node pruebas/servidor-local.js [puerto] [carpeta del juego]
   ========================================================= */
"use strict";
const http = require("http"), path = require("path"), url = require("url"), fs = require("fs");
const crearEmulador = require("./emulador-apps-script");
const PUERTO = +(process.argv[2] || 8766);
let RAIZ = path.resolve(process.argv[3] || path.join(__dirname, ".."));
while (!fs.existsSync(path.join(RAIZ, "banco-refranes.json")) && path.dirname(RAIZ) !== RAIZ) RAIZ = path.dirname(RAIZ);
const BACKEND = fs.existsSync(path.join(RAIZ, "backend", "Code.gs")) ? path.join(RAIZ, "backend") : path.join(RAIZ, "desarrollo", "backend");

const emu = crearEmulador({ raiz: RAIZ, backend: BACKEND });
emu.ejecutar("configurar");
let modo = "normal";
const guardadas = {};
const contadores = { post: 0, get: 0 };
const CORS = { "Access-Control-Allow-Origin": "*" };

http.createServer((req, res) => {
  const u = url.parse(req.url, true);
  if (u.pathname === "/__control") { modo = u.query.modo || "normal"; res.writeHead(200, CORS); return res.end(JSON.stringify({ modo })); }
  if (u.pathname === "/__estado") {
    res.writeHead(200, Object.assign({ "Content-Type": "application/json" }, CORS));
    return res.end(JSON.stringify({ contadores, filas: emu.hojaEvaluaciones(), pdfs: emu.pdfs().map((a) => ({ id: a._id, nombre: a._nombre, carpeta: emu.rutaCarpeta(a._padre), privado: a.getSharingAccess() === "PRIVADO", html: u.query.html ? a._html : undefined })) }));
  }
  if (u.pathname === "/macros/echo") {
    const r = guardadas[u.query.k];
    res.writeHead(r ? 200 : 404, Object.assign({ "Content-Type": r ? r.tipo : "text/plain" }, CORS));
    return res.end(r ? r.texto : "no encontrado");
  }
  if (u.pathname !== "/macros/s/PRUEBA/exec") { res.writeHead(404); return res.end(); }
  if (modo === "caido") { res.writeHead(503); return res.end("Servicio no disponible"); }
  if (req.method === "GET") {
    contadores.get++;
    const r = emu.get(u.query);
    res.writeHead(200, { "Content-Type": r.tipo });
    return res.end(r.texto);
  }
  if (req.method === "POST") {
    let cuerpo = "";
    req.on("data", (c) => { cuerpo += c; });
    req.on("end", () => {
      contadores.post++;
      if (modo === "mentir") {   // un «servidor» que dice ok sin guardar nada
        const k = "x" + Date.now(); guardadas[k] = { tipo: "application/json", texto: JSON.stringify({ ok: true, estado: "registrado", recibo: "R-FALS-OOOO", notaOficial: 7 }) };
        res.writeHead(302, Object.assign({ Location: "/macros/echo?k=" + k }, CORS)); return res.end();
      }
      const r = emu.post(cuerpo);
      if (modo === "perderRespuesta") { req.socket.destroy(); return; }   // se procesó, pero la respuesta no llega
      const k = "k" + Date.now() + Math.random().toString(36).slice(2);
      guardadas[k] = r;
      res.writeHead(302, Object.assign({ Location: "/macros/echo?k=" + k }, CORS));
      res.end();
    });
    return;
  }
  res.writeHead(405); res.end();
}).listen(PUERTO, () => console.log("Servidor de evaluaciones de prueba en http://127.0.0.1:" + PUERTO + "/macros/s/PRUEBA/exec"));
