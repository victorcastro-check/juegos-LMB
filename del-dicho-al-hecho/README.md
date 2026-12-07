# Del dicho al hecho · Las aventuras de Don Peiro

Videojuego educativo de refranes y dichos populares chilenos para 1.° Medio.
Liceo Manuel Bulnes · Departamento de Lengua y Literatura · Profesor Víctor Castro.

Al terminar una partida **evaluada**, el juego envía los resultados a un servidor de Google Apps Script del profesor. El servidor:

1. Revisa los datos.
2. Recalcula la nota con el banco oficial de respuestas.
3. Genera un **informe individual en PDF**.
4. Lo guarda en **Google Drive**.
5. Lo registra en **Google Sheets**.

El juego muestra «Informe enviado correctamente» solo después de **comprobar** con el servidor que la fila y el PDF existen.

---

## 1. Qué hay en esta carpeta

| Archivo o carpeta | Para qué sirve | ¿Se sube a GitHub? |
|---|---|---|
| `index.html` | Página del juego | Sí, obligatorio |
| `styles.css` | Estilos (todos los módulos unidos) | Sí, obligatorio |
| `game.js` | Programa del juego (todos los módulos unidos) | Sí, obligatorio |
| `config.js` | **Dirección del servidor** (la única configuración del juego) | Sí, obligatorio |
| `banco-refranes.json` | 100 refranes | Sí, obligatorio |
| `banco-situaciones.json` | 200 historietas (Etapa 2) | Sí, obligatorio |
| `banco-desafios.json` | 304 desafíos de la Etapa 3 | Sí, obligatorio |
| `banco-dialogos.json` | 60 intervenciones de Don Peiro | Sí, obligatorio |
| `assets/` | Logos, fuentes y copia de respaldo del banco | Sí, obligatorio |
| `backend/Code.gs` | Programa del servidor (se pega en Apps Script) | Opcional (respaldo) |
| `backend/Plantilla.html` | Plantilla institucional del informe PDF | Opcional (respaldo) |
| `backend/appsscript.json` | Zona horaria y permisos del servidor | Opcional (respaldo) |
| `desarrollo/` | Módulos fuente, pruebas automáticas y herramientas | Opcional |
| `README.md` | Este instructivo | Opcional |

**Importante:**

- El servidor lee los bancos y los logos **desde GitHub Pages**, así que los archivos obligatorios tienen que estar publicados antes de usar la evaluación.
- En GitHub no hay datos de estudiantes, notas ni contraseñas. `config.js` solo contiene la dirección pública del servidor.

---

## 2. Cómo funciona

```
Estudiante (celular)                    Servidor del profesor (Apps Script)
────────────────────                    ───────────────────────────────────
Cupón: nombre, curso,
modo y código de sesión  ──consulta──▶  ¿El código está activo? (hoja «Sesiones»)
        │
Juega las 3 etapas (30 desafíos)
        │
Guarda los resultados en el celular
        │
Envía los resultados ────────POST────▶  Valida datos, plan y sesión
        │                               Recalcula notas con el banco oficial
        │                               Crea el PDF en Drive/<curso>/
        │                               Registra la fila en «Evaluaciones»
        │
Verifica la recepción ──consulta──────▶ ¿Existe la fila? ¿Existe el PDF?
        │               ◀──recibo──────  Sí → recibo R-XXXX-XXXX
        ▼
«Informe enviado correctamente»
y borra los nombres del celular
```

### Modo práctica y modo evaluación

En el cupón, el estudiante elige:

- **Evaluación.** Pide el **código de sesión** que da el profesor. Al terminar, se envía el informe.
- **Práctica.** No pide código y **no genera informe ni nota oficial**. Muestra la nota solo como referencia. El servidor rechaza cualquier envío de práctica.

### Códigos de sesión (los administra el profesor)

Se manejan en la hoja **«Sesiones»** de la planilla:

| Código | Curso (opcional) | Activa (SÍ/NO) | Desde (opcional) | Hasta (opcional) | Descripción |
|---|---|---|---|---|---|
| REFRANES-1A | 1° Medio A | SÍ | 10/12/2026 08:00 | 10/12/2026 09:30 | Evaluación 1° A |
| PRUEBA-LMB |  | NO |  |  | Sesión de prueba |

Cómo funciona cada columna:

- **Código.** Usa letras, números y guiones (de 3 a 20 caracteres). El estudiante puede escribirlo con minúsculas.
- **Curso.** Si lo indicas, el código solo funciona para ese curso.
- **Desde y Hasta.** Se comparan con la hora en que el estudiante **comenzó** la partida. Así, un informe que quedó pendiente por falta de internet se acepta más tarde.
- **Activa.** Cuando todos los informes del curso estén confirmados, cambia a **NO**.
- **PRUEBA-LMB.** La crea la configuración inicial. Desactívala (NO) después de probar.

---

## 3. Puesta en marcha desde un celular Android (14 pasos)

Necesitas Chrome en el celular y una cuenta de Google. Usa una cuenta personal de Gmail: algunas cuentas institucionales no permiten publicar aplicaciones web para «cualquier usuario».

> **Antes de empezar.** Google Apps Script no tiene aplicación para celular. Se usa en Chrome con el **modo de escritorio**: menú ⋮ → marca **«Sitio de escritorio»**. Pon el celular en horizontal si la pantalla se ve pequeña.

### Paso 1 · Crear la carpeta en Google Drive

1. Abre la aplicación **Drive**.
2. Toca **+** → **Carpeta**.
3. Escribe el nombre exacto: **`Del dicho al hecho - Evaluaciones`**.
4. **No la compartas.** Los informes son de estudiantes menores de edad.

### Paso 2 · Crear la planilla de Google Sheets

1. Entra a la carpeta recién creada.
2. Toca **+** → **Hojas de cálculo de Google**.
3. Escribe el nombre exacto: **`Del dicho al hecho - Registro de evaluaciones`**.
4. No escribas nada en ella: el servidor crea los encabezados y las hojas **Evaluaciones**, **Sesiones** y **Bitácora**.

Si prefieres, sáltate los pasos 1 y 2: la configuración del paso 6 crea la carpeta y la planilla si no las encuentra.

### Paso 3 · Entrar a Google Apps Script

1. En Chrome, con «Sitio de escritorio» marcado, abre **script.google.com**.
2. Toca **Nuevo proyecto**.
3. Toca el título «Proyecto sin título» y cámbialo por **`Servidor Del dicho al hecho`**.

### Paso 4 · Pegar el código

1. En el archivo **Código.gs**, borra todo lo que trae.
2. Pega el contenido completo de **`backend/Code.gs`**.
   - Para copiarlo desde el celular, abre el archivo en GitHub (paso 10) o en el ZIP, mantén presionado → **Seleccionar todo** → **Copiar**.
3. Toca **+** (junto a «Archivos») → **HTML**.
4. Nómbralo **`Plantilla`**, sin «.html».
5. Borra su contenido y pega el de **`backend/Plantilla.html`**.
6. *(Recomendado)* Ve a ⚙ **Configuración del proyecto** y marca «Mostrar el archivo de manifiesto "appsscript.json"».
7. Vuelve al editor, abre **appsscript.json** y reemplaza su contenido por el de **`backend/appsscript.json`**. Esto fija la zona horaria de Chile.
8. Toca 💾 **Guardar**.

### Paso 5 · Configurar los identificadores

Al comienzo de **Código.gs** está el bloque `CONFIG`:

```js
URL_JUEGO: 'https://victorcastro-check.github.io/juegos-LMB/del-dicho-al-hecho/',
ID_CARPETA: '',
ID_PLANILLA: '',
```

- **`URL_JUEGO`** es la dirección donde quedará el juego en GitHub Pages (paso 12), con **/** al final. Si usas otro repositorio u otra carpeta, cámbiala.
- **`ID_CARPETA`** e **`ID_PLANILLA`** son opcionales. Si los dejas vacíos, el servidor busca la carpeta y la planilla por su nombre. Si quieres fijarlos, copia el código largo de la dirección:
  - Carpeta: `drive.google.com/drive/folders/`**`ESTE-ES-EL-ID`**
  - Planilla: `docs.google.com/spreadsheets/d/`**`ESTE-ES-EL-ID`**`/edit`

Guarda de nuevo.

### Paso 6 · Ejecutar «configurar» y autorizar

1. En la barra superior, elige la función **`configurar`** en el menú desplegable.
2. Toca ▶ **Ejecutar**.
3. Google pedirá permisos: **Revisar permisos** → elige tu cuenta.
4. Si aparece «Google no verificó esta app», toca **Configuración avanzada** → **Ir a Servidor Del dicho al hecho (no seguro)**. Es tu propio programa.
5. Toca **Permitir**. Los permisos son:
   - Drive, para guardar los PDF.
   - Sheets, para la planilla.
   - Conexión externa, para leer el banco desde GitHub.
6. En el **Registro de ejecución** debe aparecer:
   - ✓ Carpeta …
   - ✓ Planilla …
   - ✓ Clave secreta de recibos creada.

Si dice «⚠ Aún no se pudo leer el banco», es normal si el juego todavía no está en GitHub. Termina los pasos 10 a 12 y vuelve a ejecutar `configurar`.

### Paso 7 · Implementar como aplicación web

1. Toca **Implementar** → **Nueva implementación**.
2. Toca ⚙ (Seleccionar tipo) → **Aplicación web**.
3. Completa el formulario:
   - **Descripción:** `Del dicho al hecho v1`.
   - **Ejecutar como:** **Yo** (tu cuenta). Así los PDF quedan en tu Drive.
   - **Quién tiene acceso:** **Cualquier usuario**. No elijas «Cualquier usuario con una cuenta de Google». Así los estudiantes pueden enviar sin iniciar sesión.
4. Toca **Implementar**.

### Paso 8 · Copiar la URL /exec

1. Copia la **URL de la aplicación web**. Termina en **`/exec`**, por ejemplo: `https://script.google.com/macros/s/AKfycb…/exec`.
2. *(Comprobación)* Ábrela en otra pestaña. Debe mostrar `{"ok":true,"servicio":"Del dicho al hecho · servidor de evaluaciones",…}`.

### Paso 9 · Poner la URL en el juego

1. Abre **`config.js`** y pega la URL entre las comillas:
   ```js
   urlServidor: "https://script.google.com/macros/s/AKfycb…/exec",
   ```
2. Guarda.

Mientras `urlServidor` esté vacío, el juego funciona, pero la opción «Evaluación» aparece desactivada.

### Paso 10 · Subir los archivos a GitHub

En Chrome, abre **github.com** con «Sitio de escritorio» marcado y entra a tu repositorio **juegos-LMB**.

**Crea la carpeta del juego:**

1. Toca **Add file** → **Create new file**.
2. Escribe `del-dicho-al-hecho/LEEME.txt`. La barra crea la carpeta.
3. Escribe cualquier texto.
4. Toca **Commit changes**.

**Sube los archivos principales:**

1. Entra a la carpeta `del-dicho-al-hecho`.
2. Toca **Add file** → **Upload files**.
3. Elige los 9 archivos de la raíz:
   - `index.html`, `styles.css`, `game.js`, `config.js`
   - los 4 `banco-*.json`
   - `README.md`
4. Toca **Commit changes**.

**Sube las imágenes y las fuentes:**

1. Crea `del-dicho-al-hecho/assets/LEEME.txt` con **Create new file**.
2. Entra a `assets` y sube `logo-lmb.png`, `logo-slep.png` y `banco-respaldo.js`.
3. Crea `del-dicho-al-hecho/assets/fuentes/LEEME.txt`.
4. Entra a `fuentes` y sube los 4 archivos `.woff`.
5. *(Opcional)* Haz lo mismo con `backend/` y `desarrollo/` como respaldo.

Si tienes un computador a mano, es más rápido: en **Upload files** puedes arrastrar la carpeta completa `del-dicho-al-hecho`.

> **Nunca** subas planillas, PDF, listas de estudiantes ni capturas con notas. El repositorio es público.

### Paso 11 · Activar GitHub Pages

Si ya está activo en `juegos-LMB`, no hagas nada. Si no:

1. Entra a **Settings** → **Pages**.
2. En «Source», elige **Deploy from a branch**.
3. Elige la rama **main** y la carpeta **/(root)**.
4. Toca **Save**.

La primera publicación tarda unos minutos.

### Paso 12 · Obtener el enlace del juego

El enlace será:

**`https://victorcastro-check.github.io/juegos-LMB/del-dicho-al-hecho/`**

1. Ábrelo para comprobar que carga la portada.
2. Si en el paso 6 apareció el aviso del banco, vuelve a Apps Script y ejecuta **`configurar`** otra vez.
3. Comparte el enlace por **WhatsApp**: se abre directo en el navegador del celular.

### Paso 13 · Probar una evaluación

1. En la planilla, hoja **Sesiones**, confirma que **PRUEBA-LMB** está **SÍ**.
2. Abre el juego → **Nueva partida**.
3. Llena el cupón con datos de prueba. Por ejemplo: «Prueba», «Profesor», «1° Medio A».
4. Elige **Evaluación** y escribe el código `PRUEBA-LMB`.
5. Juega la partida completa.
6. En la pantalla de resultados, el recuadro «Informe para tu profesor» debe pasar por «Enviando…» y «Comprobando…».
7. Al final debe mostrar **«Informe enviado correctamente»** con un **recibo** (R-XXXX-XXXX).

**Prueba rápida del PDF, sin jugar:** en Apps Script, ejecuta la función **`generarInformeDePrueba`**. Crea un informe marcado «PRUEBA» con datos ficticios.

### Paso 14 · Verificar el PDF y la planilla

- **En Drive:** `Del dicho al hecho - Evaluaciones / 1° Medio A /` debe tener el PDF.
  - El nombre sigue el formato `Nombre Apellido - AAAA-MM-DD HHMM - DDH-….pdf`.
  - Debe ser **privado**, sin compartir.
- **En la hoja Evaluaciones:** debe haber una fila con:
  - fecha, estudiante, curso, n.° de intento;
  - las 5 notas por habilidad, el % de logro y la nota final;
  - tiempo, ID de partida, estado **Generado**, enlace «Abrir PDF» y el mismo **recibo** que mostró el juego.
- **Al terminar las pruebas:**
  - Cambia **PRUEBA-LMB** a **NO**.
  - Crea los códigos reales de tus cursos.
  - Si quieres, borra la fila y el PDF de prueba.

### Si cambias el código del servidor más adelante

1. **Implementar** → **Gestionar implementaciones** → ✏ **Editar**.
2. En **Versión**, elige **Nueva versión** → **Implementar**.

Así la URL /exec sigue siendo la misma y no hay que tocar `config.js`.

---

## 4. La planilla

### Hoja «Evaluaciones»

Tiene una fila por partida evaluada. **Nunca se sobrescribe**: cada intento queda en el historial.

| Columna | Contenido |
|---|---|
| Fecha · Estudiante · Curso · N° de intento | Identificación. El n.° de intento se cuenta por estudiante y curso. |
| Nota interpretación · comprensión contextual · completación · corrección · aplicación | Notas por habilidad, recalculadas por el servidor |
| % de logro general · Nota final | Resultado ponderado (30/30/10/10/20) con 60 % de exigencia |
| Tiempo empleado | Tiempo activo de juego |
| ID de partida | `DDH-AAAAMMDD-HHMM-XXXX` (evita duplicados) |
| Estado del informe | Ver la lista de estados más abajo |
| Enlace al PDF | Enlace privado («Abrir PDF») |
| Recibo · Código de sesión · Observaciones | Control. Las observaciones explican el «revisar». |
| Nota informada por el juego | La que calculó el celular (solo para comparar) |
| *(ocultas)* ID del archivo · Clave del estudiante · Verificador · Inicio de proceso | Uso interno del servidor: no las borres |

**Estados del informe:**

- **Generado:** todo bien.
- **Generado · revisar:** el informe se generó, pero el servidor dejó una observación. Por ejemplo:
  - partida muy rápida;
  - nota distinta de la del celular;
  - una respuesta inválida.
- **Procesando:** el PDF se está generando en ese momento.
- **Error al generar PDF:** el estudiante puede reintentar y se usa la misma fila.

### Otras hojas

- **Sesiones:** los códigos de evaluación (ver sección 2).
- **Bitácora:** registro técnico de cada envío, rechazo o error.

### Informe PDF (A4)

El informe tiene estas secciones:

- Membrete con los logos SLEP Valle Diguillín y Liceo Manuel Bulnes.
- Identificación.
- Resultados académicos: tabla por habilidad y gráfico de barras.
- Análisis pedagógico: fortalezas, habilidades a reforzar, refranes con dificultades y recomendaciones.
  - Se calcula **solo** con las respuestas registradas.
- Logros recreativos (no influyen en la nota).
- Anexo con los 30 desafíos: respuesta 1, respuesta 2, respuesta correcta, intentos y puntaje.

---

## 5. Seguridad y privacidad

### Qué protege la implementación

- **Datos de menores.**
  - Los PDF y la planilla quedan en el Drive del profesor, privados.
  - En GitHub no se publica ningún dato personal ni nota.
  - Los nombres se guardan en el celular solo hasta que el servidor **confirma** el envío. Después se borran.
  - Mientras la pantalla siga abierta, se conservan solo en memoria.
- **Sin credenciales públicas.**
  - La clave secreta de los recibos vive en las *propiedades del script*, nunca en GitHub.
  - La URL /exec no es una contraseña: sin un código de sesión activo, no registra nada.
- **Validaciones del servidor.** El servidor rechaza:
  - partidas de práctica;
  - códigos de sesión inactivos, de otro curso o fuera de horario;
  - identificadores mal formados y nombres con caracteres extraños;
  - cursos inexistentes y fechas futuras;
  - planes de partida que no calzan con el banco: desafíos inexistentes, de otra dificultad, cantidades distintas, alternativas cambiadas o refranes repetidos.
- **Nota recalculada.**
  - El servidor **ignora** la nota que informa el celular y la calcula con las respuestas y el banco oficial.
  - Una respuesta que no es una de las opciones del desafío vale 0 y queda observada.
  - Marcar un desafío como «acertado» sin la respuesta correcta no sirve de nada.
- **Sin duplicados.**
  - El ID de partida es la llave y se protege con un token secreto de cada partida.
  - Reenviar la misma partida devuelve el mismo recibo, sin crear otra fila ni otro PDF.
  - Otro envío con el mismo ID se rechaza.
- **Confirmación verificable.**
  - Después del envío, el juego hace una consulta independiente.
  - Solo con fila + PDF existentes muestra «Informe enviado correctamente» y el recibo.
  - El recibo es una firma HMAC: solo el servidor puede producirlo.
  - La verificación no muestra la nota a quien no tenga el token de esa partida.
- **Sin conexión.**
  - Los resultados quedan guardados en el celular.
  - El juego reintenta solo: cada 20 a 80 segundos mientras la pantalla está abierta, al volver la conexión y desde la portada («Enviar ahora»).
- **Muchos envíos a la vez.**
  - El bloqueo solo cubre la reserva de la fila; los PDF se generan en paralelo.
  - Hay un límite de 120 envíos por minuto.

### Limitaciones que se mantienen (honestamente)

1. **El juego corre en el celular del estudiante.** Las respuestas correctas están en los bancos públicos. Un estudiante con conocimientos técnicos podría fabricar un envío con respuestas correctas sin haber jugado.
   - El servidor garantiza que la nota corresponde a las respuestas enviadas, no que el estudiante haya jugado.
   - Mitigaciones: el código de sesión durante la clase, la observación «Tiempo activo muy breve» y tu supervisión en la sala.
2. **El nombre lo escribe el estudiante.** Con el enlace y un código activo, alguien podría enviar con el nombre de otro.
   - Usa códigos por curso con horario «Desde/Hasta».
   - Desactívalos al terminar.
   - Revisa la planilla, que muestra los intentos de cada estudiante.
3. **El plan de la partida lo arma el celular.** El servidor comprueba que sea válido y de la dificultad correcta, pero no que haya sido sorteado al azar.
4. **El banco se lee desde GitHub Pages.** Quien controle el repositorio controla las respuestas oficiales. Protege tu cuenta de GitHub con verificación en dos pasos.
5. **Los datos guardados en el celular** quedan en el navegador hasta que se confirma el envío. Esto incluye los resultados pendientes y el nombre usado en partidas de práctica.
   - Si un estudiante juega en **modo incógnito** y cierra la pestaña antes de la confirmación, el pendiente se pierde. Pide que no usen incógnito durante la evaluación.
   - En equipos compartidos, el nombre de una partida de práctica queda guardado en ese navegador.
6. **Límites de Google.** Las cuentas gratuitas tienen cuotas diarias (llamadas a servicios externos, ejecuciones simultáneas, creación de archivos). Para el uso de un liceo sobran.
   - Con un curso completo terminando a la vez, algunos informes pueden demorar uno o dos minutos. El juego los reintenta solo.
7. **El PDF lo dibuja el conversor de Google**, que puede diferir levemente de la vista previa probada aquí.

---

## 6. Pruebas automáticas (para quien mantenga el juego)

Se ejecutan en un computador con Node.js, desde esta carpeta:

```bash
node desarrollo/herramientas/validar-banco.js       # revisa los 4 bancos
node desarrollo/pruebas/pruebas.js                  # 37 pruebas del juego
node desarrollo/pruebas/pruebas-servidor.js         # 44 pruebas del servidor (emulador de Apps Script)

# En el navegador (requiere Playwright y Chrome):
python3 -m http.server 8765 &                       # sirve el juego
node desarrollo/pruebas/servidor-local.js 8766 &    # imita la aplicación web de Apps Script
node desarrollo/pruebas/navegador.js                # partida evaluada completa, envío y verificación
node desarrollo/pruebas/navegador-envio.js          # celular táctil: sin conexión, reintentos, duplicados, práctica
```

### Si editas los módulos o los bancos

- **Módulos** (en `desarrollo/js` y `desarrollo/css`): regenera `index.html`, `styles.css` y `game.js` con `node desarrollo/herramientas/construir.js`.
- **Bancos:** valida con `node desarrollo/herramientas/validar-banco.js --respaldo`. Lee también `desarrollo/LEEME-datos.md`.
