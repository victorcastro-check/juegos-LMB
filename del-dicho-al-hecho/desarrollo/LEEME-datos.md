# Banco de contenidos · cómo editarlo

Todos los contenidos del juego están en la carpeta principal, en cuatro archivos JSON que se pueden abrir con cualquier editor de texto (también desde el navegador del celular, en GitHub).

| Archivo | Contenido | Cantidad |
|---|---|---|
| `banco-refranes.json` | Refranes y dichos (cada uno es también un desafío de interpretación de la Etapa 1) | 100 |
| `banco-situaciones.json` | Historietas de comprensión contextual (Etapa 2) | 200 |
| `banco-desafios.json` | Desafíos de la Etapa 3, en tres listas: `completar` (100), `corregir` (104) y `aplicar` (100) | 304 |
| `banco-dialogos.json` | Intervenciones humorísticas de Don Peiro (`intervenciones`) | 60 |

**Importante:** el servidor de Google lee estos mismos archivos desde GitHub Pages para recalcular las notas. Si editas un desafío, el cambio vale para el juego y para la corrección. No cambies las respuestas de un desafío mientras haya estudiantes con informes pendientes de envío.

Después de editar, valida el banco: `node desarrollo/herramientas/validar-banco.js --respaldo` (regenera también `assets/banco-respaldo.js`, la copia que usa el juego si se abre sin servidor).

Cada archivo empieza con un bloque `campos` que explica qué significa cada dato.

## Campos comunes de cada desafío

- `id`: identificador único. No lo cambies si el desafío ya se usó: el historial de partidas lo usa.
- `habilidad`: `interpretacion`, `contexto`, `completacion`, `correccion` o `aplicacion`.
- `dificultad`: 1 (fácil, ronda 1), 2 (media, ronda 2) o 3 (difícil, ronda 3).
- `respuesta`: respuesta correcta.
- `alternativas`: opciones incorrectas u ofrecidas, según el tipo.
- `explicacion`: explicación pedagógica que se muestra al terminar.
- `pista`: ayuda que no revela la respuesta.
- `recursos`: escenarios, utilería y personajes que usa.

## Personajes al azar

En `reparto`, un rol puede ser un personaje fijo (`benja`, `cote`, `nelson`…) o un tipo que se sortea en cada partida:
`joven-m`, `joven-f`, `adulto-m`, `adulto-f`, `mayor-m`, `mayor-f`, `profe-m`, `profe-f`.
En los textos, `{A}` se reemplaza por el nombre con artículo («el Benja») y `{A:v}` por el nombre para llamarlo («Benja»). En completar y corregir, `{Q}` es quien dice el refrán.

## Después de editar

1. Revisa el banco: `node herramientas/validar-banco.js`
2. Si no hay errores, actualiza la copia de respaldo (la que se usa al abrir el juego sin servidor):
   `node herramientas/validar-banco.js --respaldo`
3. Sube los archivos cambiados a GitHub.

Para que una partida se pueda armar, cada nivel necesita al menos: 6 / 6 / 4 historietas, 4 / 2 / 2 de completar, 2 / 4 / 2 de corregir y 4 / 4 / 4 de aplicar (niveles 1 / 2 / 3). El banco actual tiene mucho más que eso.
