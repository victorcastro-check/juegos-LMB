# Crónicas marcianas · Cubo literario en realidad aumentada

**Liceo Manuel Bulnes · Museo literario interactivo**
Ilustración original: Anaís Escalona y Nayareth Morales (1° medio).

Al enfocar la cara del cubo con el celular, el marciano sale del dibujo, mira al visitante, lo saluda y narra una introducción. La nave enciende sus motores y despega, el polvo marciano se mueve y la estrella destella. Después aparecen seis paneles holográficos con los contenidos sobre la obra.

---

## 1. Contenido de la carpeta

```
cubo-cronicas-marcianas/
├── index.html                 ← la experiencia (RA + modalidad sin cámara)
├── qr.html                    ← generador de QR (PNG y SVG)
├── css/estilos.css
├── js/
│   ├── app.js                 ← arranque, cámara, modalidad sin cámara, paneles
│   ├── escena.js              ← animaciones ancladas al cubo
│   ├── contenido.js           ← textos de la narración y de los paneles (editable)
│   ├── narracion.js           ← voz en español latinoamericano
│   └── sonido.js              ← sonidos de ciencia ficción sintetizados
├── assets/
│   ├── targets.mind           ← marcador YA COMPILADO a partir de la fotografía
│   ├── marcador-cubo.jpg      ← la fotografía preparada (recortada) del cubo
│   └── graficos/              ← piezas SVG del marciano, la nave, la llama y el destello
├── libs/                      ← MindAR 1.2.5, Three.js 0.160 y qrcode-generator (copias locales)
├── fonts/                     ← tipografías Bungee y Space Grotesk (licencia OFL)
└── herramientas/compilar-marcador.html  ← para recompilar targets.mind si cambias la foto
```

Todo funciona desde GitHub Pages, sin servicios de pago y sin depender de Claude. Las librerías y tipografías van incluidas, así que no se llama a ningún servidor externo.

## 2. Publicar en GitHub Pages (repositorio `juegos-LMB`)

1. Entra a **github.com/victorcastro-check/juegos-LMB**.
2. Toca **Add file → Upload files**.
3. Arrastra la **carpeta completa** `cubo-cronicas-marcianas` (descomprimida). GitHub conserva las subcarpetas.
   *Desde el celular no se pueden subir carpetas: hazlo desde un computador.*
4. Escribe un mensaje (por ejemplo, «Cubo RA Crónicas marcianas») y toca **Commit changes**.
5. Espera 1 o 2 minutos. La dirección será:

   **https://victorcastro-check.github.io/juegos-LMB/cubo-cronicas-marcianas/**

6. Ábrela en el celular y prueba ambas modalidades.

> Si GitHub Pages aún no estuviera activo: **Settings → Pages → Branch: main / (root) → Save**.

## 3. Generar el código QR

1. Abre **https://victorcastro-check.github.io/juegos-LMB/cubo-cronicas-marcianas/qr.html**
2. Revisa que la dirección sea la definitiva (ya viene escrita).
3. Descarga el **PNG** (1800 × 2400 px, para imprimir) o el **SVG** (vectorial).
4. Imprime el QR y pégalo junto al cubo. Escanéalo una vez para comprobarlo.

## 4. Cómo se usa

1. Escanear el QR → **Dar vida al cubo** → permitir la cámara.
2. Enfocar la cara del marciano a unos **30–60 cm**, de frente y con buena luz (sin reflejos sobre el brillo de la estrella).
3. Subir el volumen. En iPhone, **desactivar el modo silencio** (el interruptor lateral), porque si no la voz no suena.
4. Tocar los paneles holográficos (o los botones inferiores) para leer los contenidos y responder las preguntas.

**Modalidad sin cámara:** botón «Ver sin cámara». Muestra el cubo en 3D con toda la animación, la narración y los paneles. Se gira arrastrando y se acerca pellizcando. Sirve en computador, proyector o celulares sin cámara compatible.

## 5. Compatibilidad

- **Android:** Chrome actualizado.
- **iPhone/iPad:** Safari en iOS 15 o posterior. En iOS, si el QR se abre dentro de otra app (por ejemplo, Instagram), conviene abrirlo en Safari.
- Requiere HTTPS (GitHub Pages lo entrega) y usa la **cámara trasera**.
- La voz usa el sintetizador del propio celular. Se elige automáticamente una voz de español latinoamericano (México, EE. UU., Chile, Argentina, Colombia…). Si el equipo no tiene ninguna, igual se muestran los subtítulos.

## 6. Privacidad

La imagen de la cámara se analiza **solo dentro del navegador del celular**: no se graba, no se guarda y no se envía a ningún servidor. Las respuestas que escriben las y los estudiantes tampoco se envían: quedan en el celular mientras la página esté abierta, y se pueden copiar con el botón «Copiar mis respuestas».

## 7. El marcador (`targets.mind`)

Ya viene compilado con MindAR a partir de la fotografía, recortada al borde de la cara del cubo (`assets/marcador-cubo.jpg`). No tienes que hacer nada.

Si el cubo cambia, se daña o quieres usar otra foto:

1. Toma una foto frontal y nítida de la cara del cubo y recórtala justo al borde.
2. Abre `…/cubo-cronicas-marcianas/herramientas/compilar-marcador.html` (ya publicado) o la herramienta oficial **https://hiukim.github.io/mind-ar-js-doc/tools/compile**.
3. Sube la foto, toca **Compilar** y descarga `targets.mind`.
4. Reemplaza `assets/targets.mind` y `assets/marcador-cubo.jpg` en el repositorio.

Si cambias la foto, las animaciones quedarán ancladas a la nueva imagen. Su posición está pensada para la ilustración actual (ver las coordenadas en `js/escena.js`).

**Plan B:** si el cubo no está disponible, imprime `assets/marcador-cubo.jpg` en tamaño carta: la experiencia también funciona sobre la copia impresa.

## 8. Editar textos

La narración y los paneles están en `js/contenido.js`. Se pueden cambiar los textos con el editor de GitHub (ícono del lápiz) sin tocar el resto del código.

## 9. Solución de problemas

| Problema | Solución |
|---|---|
| No pide la cámara | Abrir con `https://`, en Chrome o Safari, no dentro de otra app. |
| «No se otorgó permiso» | Ajustes del navegador → permisos del sitio → Cámara → Permitir. Luego recargar. |
| No reconoce el cubo | Más luz, de frente, sin sombras ni reflejos. Que se vea la cara completa. |
| No se oye la voz | Subir el volumen y quitar el modo silencio (iPhone). Tocar «Repetir narración». |
| Las animaciones tiemblan | Mantener el celular quieto y a 30–60 cm. |

## Créditos técnicos

MindAR (MIT) · Three.js (MIT) · qrcode-generator (MIT) · tipografías Bungee y Space Grotesk (SIL Open Font License). Gráficos, animaciones y sonidos creados para este proyecto.
